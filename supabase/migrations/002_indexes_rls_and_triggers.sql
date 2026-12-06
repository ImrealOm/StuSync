-- ============================================================================
-- StuSync Migration 002: Foreign Key Indexes, Optimized RLS, Auth & Vote Triggers
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Missing Foreign Key & RLS Lookup Indexes
-- ----------------------------------------------------------------------------
create index if not exists idx_profiles_college_id
  on public.profiles (college_id);

create index if not exists idx_profiles_degree_course_id
  on public.profiles (degree_course_id);

create index if not exists idx_profiles_branch_id
  on public.profiles (branch_id);

create index if not exists idx_study_materials_uploader_id
  on public.study_materials (uploader_id);

create index if not exists idx_material_requests_subject_id
  on public.material_requests (subject_id);

create index if not exists idx_material_requests_unit_id
  on public.material_requests (unit_id);

create index if not exists idx_material_requests_requester_id
  on public.material_requests (requester_id);

create index if not exists idx_material_requests_fulfilled_material_id
  on public.material_requests (fulfilled_material_id);

create index if not exists idx_material_requests_status_created_at
  on public.material_requests (status, created_at desc);

create index if not exists idx_material_bookmarks_user_id
  on public.material_bookmarks (user_id);

create index if not exists idx_material_votes_user_id
  on public.material_votes (user_id);

create index if not exists idx_material_reports_material_id
  on public.material_reports (material_id);

create index if not exists idx_material_reports_reporter_id
  on public.material_reports (reporter_id);

-- ----------------------------------------------------------------------------
-- 2. Harden Functions with Explicit Search Path
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.increment_material_download(target_material_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if target_material_id is null then
    return;
  end if;

  update public.study_materials
  set download_count = download_count + 1
  where id = target_material_id;
end;
$$;

revoke all on function public.increment_material_download(uuid) from public;
grant execute on function public.increment_material_download(uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Automatic Profile Creation on Auth Sign-Up
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  derived_name text;
begin
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Student'
  );

  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    derived_name,
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 4. Atomic Upvote Counter Trigger on material_votes
-- ----------------------------------------------------------------------------
create or replace function public.sync_material_upvote_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.study_materials
    set upvote_count = upvote_count + 1
    where id = new.material_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.study_materials
    set upvote_count = greatest(0, upvote_count - 1)
    where id = old.material_id;
    return old;
  end if;
  return null;
end;
$$;

revoke execute on function public.sync_material_upvote_count() from public, anon, authenticated;

drop trigger if exists material_votes_sync_count on public.material_votes;
create trigger material_votes_sync_count
  after insert or delete on public.material_votes
  for each row execute function public.sync_material_upvote_count();

-- ----------------------------------------------------------------------------
-- 5. Safe Community Helper RPCs (Duplicate-Safe Unit Creation & Request Fulfill)
-- ----------------------------------------------------------------------------
create or replace function public.ensure_unit(
  target_subject_id uuid,
  target_unit_number integer,
  target_title text,
  target_description text default null
)
returns public.units
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := (select auth.uid());
  cleaned_title text := trim(coalesce(target_title, ''));
  cleaned_description text := nullif(trim(coalesce(target_description, '')), '');
  result_unit public.units;
begin
  if caller_id is null then
    raise exception 'Authentication required to add a unit.' using errcode = '42501';
  end if;

  if target_unit_number is null or target_unit_number < 0 or target_unit_number > 100 then
    raise exception 'Unit number must be between 0 and 100.' using errcode = '22023';
  end if;

  if char_length(cleaned_title) < 2 then
    raise exception 'Unit title must be at least 2 characters.' using errcode = '22023';
  end if;

  insert into public.units (subject_id, unit_number, title, description)
  values (target_subject_id, target_unit_number, cleaned_title, cleaned_description)
  on conflict (subject_id, unit_number) do nothing;

  select *
  into result_unit
  from public.units
  where subject_id = target_subject_id
    and unit_number = target_unit_number;

  return result_unit;
end;
$$;

revoke all on function public.ensure_unit(uuid, integer, text, text) from public, anon;
grant execute on function public.ensure_unit(uuid, integer, text, text) to authenticated;

create or replace function public.fulfill_material_request(
  target_request_id uuid,
  target_material_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := (select auth.uid());
begin
  if caller_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.study_materials
    where id = target_material_id
      and uploader_id = caller_id
  ) then
    raise exception 'You can only fulfill a request with your own uploaded material.' using errcode = '42501';
  end if;

  update public.material_requests
  set status = 'fulfilled',
      fulfilled_material_id = target_material_id
  where id = target_request_id
    and status = 'open';
end;
$$;

revoke all on function public.fulfill_material_request(uuid, uuid) from public, anon;
grant execute on function public.fulfill_material_request(uuid, uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 6. Optimize RLS Policies with (select auth.uid())
-- ----------------------------------------------------------------------------
drop policy if exists "Students insert own profile" on public.profiles;
create policy "Students insert own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "Students update own profile" on public.profiles;
create policy "Students update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "Students insert own materials" on public.study_materials;
create policy "Students insert own materials" on public.study_materials
  for insert to authenticated with check ((select auth.uid()) = uploader_id);

drop policy if exists "Students update own materials" on public.study_materials;
create policy "Students update own materials" on public.study_materials
  for update to authenticated using ((select auth.uid()) = uploader_id) with check ((select auth.uid()) = uploader_id);

drop policy if exists "Students delete own materials" on public.study_materials;
create policy "Students delete own materials" on public.study_materials
  for delete to authenticated using ((select auth.uid()) = uploader_id);

drop policy if exists "Students insert own requests" on public.material_requests;
create policy "Students insert own requests" on public.material_requests
  for insert to authenticated with check ((select auth.uid()) = requester_id);

drop policy if exists "Students update own requests" on public.material_requests;
create policy "Students update own requests" on public.material_requests
  for update to authenticated using ((select auth.uid()) = requester_id) with check ((select auth.uid()) = requester_id);

drop policy if exists "Students delete own requests" on public.material_requests;
create policy "Students delete own requests" on public.material_requests
  for delete to authenticated using ((select auth.uid()) = requester_id);

drop policy if exists "Students manage own bookmarks" on public.material_bookmarks;
create policy "Students manage own bookmarks" on public.material_bookmarks
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Students manage own votes" on public.material_votes;
create policy "Students manage own votes" on public.material_votes
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Students create reports" on public.material_reports;
create policy "Students create reports" on public.material_reports
  for insert to authenticated with check ((select auth.uid()) = reporter_id);

drop policy if exists "Students read own reports" on public.material_reports;
create policy "Students read own reports" on public.material_reports
  for select to authenticated using ((select auth.uid()) = reporter_id);

drop policy if exists "Authenticated upload study-materials objects" on storage.objects;
create policy "Authenticated upload study-materials objects"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'study-materials' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists "Owners delete study-materials objects" on storage.objects;
create policy "Owners delete study-materials objects"
  on storage.objects for delete to authenticated
  using (bucket_id = 'study-materials' and (select auth.uid())::text = (storage.foldername(name))[1]);
