-- ============================================================================
-- StuSync Migration 006: Row Level Security Policies, Helpers & RPCs
-- ============================================================================

create or replace function private.is_moderator_or_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('moderator', 'admin')
  );
$$;

create or replace function private.is_community_member(target_community_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.community_members cm
    where cm.community_id = target_community_id
      and cm.user_id = (select auth.uid())
  );
$$;

create or replace function private.can_access_community(target_community_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.communities c
    where c.id = target_community_id
      and (
        c.visibility = 'public'
        or (c.visibility = 'campus' and (select auth.uid()) is not null)
        or (
          c.visibility = 'members_only'
          and exists (
            select 1
            from public.community_members cm
            where cm.community_id = c.id
              and cm.user_id = (select auth.uid())
          )
        )
        or exists (
          select 1
          from public.profiles p
          where p.id = (select auth.uid())
            and p.role in ('moderator', 'admin')
        )
      )
  );
$$;

create or replace function private.can_access_resource(target_resource_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.resources r
    where r.id = target_resource_id
      and (
        r.visibility = 'public'
        or r.uploader_id = (select auth.uid())
        or (
          r.visibility = 'community'
          and exists (
            select 1
            from public.community_resources cr
            where cr.resource_id = r.id
              and private.can_access_community(cr.community_id)
          )
        )
        or exists (
          select 1
          from public.profiles p
          where p.id = (select auth.uid())
            and p.role in ('moderator', 'admin')
        )
      )
  );
$$;

revoke all on function private.is_moderator_or_admin() from public, anon, authenticated;
revoke all on function private.is_community_member(uuid) from public, anon, authenticated;
revoke all on function private.can_access_community(uuid) from public, anon, authenticated;
revoke all on function private.can_access_resource(uuid) from public, anon, authenticated;

alter table public.colleges enable row level security;
alter table public.courses enable row level security;
alter table public.branches enable row level security;
alter table public.semesters enable row level security;
alter table public.subjects enable row level security;
alter table public.curriculum_subjects enable row level security;
alter table public.units enable row level security;
alter table public.profiles enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.resource_categories enable row level security;
alter table public.resources enable row level security;
alter table public.resource_files enable row level security;
alter table public.community_resources enable row level security;
alter table public.material_requests enable row level security;
alter table public.request_responses enable row level security;
alter table public.bookmarks enable row level security;
alter table public.resource_upvotes enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.academic_entity_requests enable row level security;

drop policy if exists "Public read colleges" on public.colleges;
create policy "Public read colleges" on public.colleges
  for select to anon, authenticated using (true);
drop policy if exists "Moderators manage colleges" on public.colleges;
create policy "Moderators manage colleges" on public.colleges
  for all to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

drop policy if exists "Public read degree_courses" on public.courses;
drop policy if exists "Public read courses" on public.courses;
create policy "Public read courses" on public.courses
  for select to anon, authenticated using (true);
drop policy if exists "Moderators manage courses" on public.courses;
create policy "Moderators manage courses" on public.courses
  for all to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

drop policy if exists "Public read branches" on public.branches;
create policy "Public read branches" on public.branches
  for select to anon, authenticated using (true);
drop policy if exists "Moderators manage branches" on public.branches;
create policy "Moderators manage branches" on public.branches
  for all to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

drop policy if exists "Public read semesters" on public.semesters;
create policy "Public read semesters" on public.semesters
  for select to anon, authenticated using (true);
drop policy if exists "Moderators manage semesters" on public.semesters;
create policy "Moderators manage semesters" on public.semesters
  for all to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

drop policy if exists "Public read subjects" on public.subjects;
create policy "Public read subjects" on public.subjects
  for select to anon, authenticated using (true);
drop policy if exists "Moderators manage subjects" on public.subjects;
create policy "Moderators manage subjects" on public.subjects
  for all to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

drop policy if exists "Public read curriculum_subjects" on public.curriculum_subjects;
create policy "Public read curriculum_subjects" on public.curriculum_subjects
  for select to anon, authenticated using (true);
drop policy if exists "Moderators manage curriculum_subjects" on public.curriculum_subjects;
create policy "Moderators manage curriculum_subjects" on public.curriculum_subjects
  for all to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

drop policy if exists "Public read units" on public.units;
create policy "Public read units" on public.units
  for select to anon, authenticated using (true);
drop policy if exists "Moderators manage units" on public.units;
create policy "Moderators manage units" on public.units
  for all to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

drop policy if exists "Public read resource_categories" on public.resource_categories;
create policy "Public read resource_categories" on public.resource_categories
  for select to anon, authenticated using (true);
drop policy if exists "Moderators manage resource_categories" on public.resource_categories;
create policy "Moderators manage resource_categories" on public.resource_categories
  for all to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

drop policy if exists "Public read profiles" on public.profiles;
create policy "Public read profiles" on public.profiles
  for select to anon, authenticated using (true);

drop policy if exists "Students insert own profile" on public.profiles;
create policy "Students insert own profile" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id and role = 'student');

drop policy if exists "Students update own profile" on public.profiles;
create policy "Students update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
  );

drop policy if exists "Users read visible communities" on public.communities;
create policy "Users read visible communities" on public.communities
  for select to anon, authenticated
  using (
    visibility = 'public'
    or (visibility = 'campus' and (select auth.uid()) is not null)
    or (select private.is_community_member(id))
    or (select private.is_moderator_or_admin())
  );

drop policy if exists "Moderators manage communities" on public.communities;
create policy "Moderators manage communities" on public.communities
  for all to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

drop policy if exists "Members read community memberships" on public.community_members;
create policy "Members read community memberships" on public.community_members
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.can_access_community(community_id))
  );

drop policy if exists "Students join accessible communities" on public.community_members;
create policy "Students join accessible communities" on public.community_members
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and member_role = 'member'
    and exists (
      select 1 from public.communities c
      where c.id = community_id and c.visibility in ('public', 'campus')
    )
  );

drop policy if exists "Students leave own memberships" on public.community_members;
create policy "Students leave own memberships" on public.community_members
  for delete to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_moderator_or_admin())
  );

drop policy if exists "Users read permitted resources" on public.resources;
create policy "Users read permitted resources" on public.resources
  for select to anon, authenticated
  using ((select private.can_access_resource(id)));

drop policy if exists "Students insert own resources" on public.resources;
create policy "Students insert own resources" on public.resources
  for insert to authenticated
  with check ((select auth.uid()) = uploader_id);

drop policy if exists "Students update own resources" on public.resources;
create policy "Students update own resources" on public.resources
  for update to authenticated
  using ((select auth.uid()) = uploader_id)
  with check ((select auth.uid()) = uploader_id);

drop policy if exists "Students delete own resources" on public.resources;
create policy "Students delete own resources" on public.resources
  for delete to authenticated
  using (
    (select auth.uid()) = uploader_id
    or (select private.is_moderator_or_admin())
  );

drop policy if exists "Users read permitted resource files" on public.resource_files;
create policy "Users read permitted resource files" on public.resource_files
  for select to anon, authenticated
  using ((select private.can_access_resource(resource_id)));

drop policy if exists "Students insert own resource files" on public.resource_files;
create policy "Students insert own resource files" on public.resource_files
  for insert to authenticated
  with check (
    (select auth.uid()) = uploader_id
    and exists (
      select 1 from public.resources r
      where r.id = resource_id and r.uploader_id = (select auth.uid())
    )
  );

drop policy if exists "Students delete own resource files" on public.resource_files;
create policy "Students delete own resource files" on public.resource_files
  for delete to authenticated
  using (
    (select auth.uid()) = uploader_id
    or (select private.is_moderator_or_admin())
  );

drop policy if exists "Users read community resources" on public.community_resources;
create policy "Users read community resources" on public.community_resources
  for select to anon, authenticated
  using (
    (select private.can_access_community(community_id))
    and (select private.can_access_resource(resource_id))
  );

drop policy if exists "Students share resources to accessible communities" on public.community_resources;
create policy "Students share resources to accessible communities" on public.community_resources
  for insert to authenticated
  with check (
    (select auth.uid()) = shared_by
    and (select private.can_access_community(community_id))
    and exists (
      select 1 from public.resources r
      where r.id = resource_id
        and (r.uploader_id = (select auth.uid()) or r.visibility = 'public')
    )
  );

drop policy if exists "Students remove own community shares" on public.community_resources;
create policy "Students remove own community shares" on public.community_resources
  for delete to authenticated
  using (
    (select auth.uid()) = shared_by
    or exists (
      select 1 from public.resources r
      where r.id = resource_id and r.uploader_id = (select auth.uid())
    )
    or (select private.is_moderator_or_admin())
  );

drop policy if exists "Users read accessible material_requests" on public.material_requests;
create policy "Users read accessible material_requests" on public.material_requests
  for select to anon, authenticated
  using (community_id is null or (select private.can_access_community(community_id)));

drop policy if exists "Students insert own requests" on public.material_requests;
create policy "Students insert own requests" on public.material_requests
  for insert to authenticated
  with check (
    (select auth.uid()) = requester_id
    and (community_id is null or (select private.can_access_community(community_id)))
  );

drop policy if exists "Students update own requests" on public.material_requests;
create policy "Students update own requests" on public.material_requests
  for update to authenticated
  using ((select auth.uid()) = requester_id)
  with check ((select auth.uid()) = requester_id);

drop policy if exists "Students delete own requests" on public.material_requests;
create policy "Students delete own requests" on public.material_requests
  for delete to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select private.is_moderator_or_admin())
  );

drop policy if exists "Users read request_responses" on public.request_responses;
create policy "Users read request_responses" on public.request_responses
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.material_requests mr
      where mr.id = request_id
        and (mr.community_id is null or (select private.can_access_community(mr.community_id)))
    )
  );

drop policy if exists "Students submit request_responses" on public.request_responses;
create policy "Students submit request_responses" on public.request_responses
  for insert to authenticated
  with check (
    (select auth.uid()) = responder_id
    and status = 'submitted'
    and (resource_id is null or (select private.can_access_resource(resource_id)))
  );

drop policy if exists "Responders or requesters update request_responses" on public.request_responses;
create policy "Responders or requesters update request_responses" on public.request_responses
  for update to authenticated
  using (
    (select auth.uid()) = responder_id
    or exists (
      select 1 from public.material_requests mr
      where mr.id = request_id and mr.requester_id = (select auth.uid())
    )
  )
  with check (
    (select auth.uid()) = responder_id
    or exists (
      select 1 from public.material_requests mr
      where mr.id = request_id and mr.requester_id = (select auth.uid())
    )
  );

drop policy if exists "Responders delete own request_responses" on public.request_responses;
create policy "Responders delete own request_responses" on public.request_responses
  for delete to authenticated
  using ((select auth.uid()) = responder_id);

drop policy if exists "Students manage own bookmarks" on public.bookmarks;
create policy "Students manage own bookmarks" on public.bookmarks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (select private.can_access_resource(resource_id))
  );

drop policy if exists "Students manage own upvotes" on public.resource_upvotes;
create policy "Students manage own upvotes" on public.resource_upvotes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (select private.can_access_resource(resource_id))
  );

drop policy if exists "Students read own notifications" on public.notifications;
create policy "Students read own notifications" on public.notifications
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students update own notifications" on public.notifications;
create policy "Students update own notifications" on public.notifications
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students delete own notifications" on public.notifications;
create policy "Students delete own notifications" on public.notifications
  for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students create reports" on public.reports;
create policy "Students create reports" on public.reports
  for insert to authenticated
  with check ((select auth.uid()) = reporter_id and status = 'pending');

drop policy if exists "Students or moderators read reports" on public.reports;
create policy "Students or moderators read reports" on public.reports
  for select to authenticated
  using (
    (select auth.uid()) = reporter_id
    or (select private.is_moderator_or_admin())
  );

drop policy if exists "Moderators review reports" on public.reports;
create policy "Moderators review reports" on public.reports
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

drop policy if exists "Students or moderators read entity requests" on public.academic_entity_requests;
create policy "Students or moderators read entity requests" on public.academic_entity_requests
  for select to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select private.is_moderator_or_admin())
  );

drop policy if exists "Students submit pending entity requests" on public.academic_entity_requests;
create policy "Students submit pending entity requests" on public.academic_entity_requests
  for insert to authenticated
  with check (
    (select auth.uid()) = requester_id
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
  );

drop policy if exists "Only moderators update entity requests" on public.academic_entity_requests;
create policy "Only moderators update entity requests" on public.academic_entity_requests
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

drop policy if exists "Students withdraw pending entity requests" on public.academic_entity_requests;
create policy "Students withdraw pending entity requests" on public.academic_entity_requests
  for delete to authenticated
  using ((select auth.uid()) = requester_id and status = 'pending');

-- ----------------------------------------------------------------------------
-- RPCs & Notification Triggers
-- ----------------------------------------------------------------------------
create or replace function public.increment_resource_download(target_resource_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if target_resource_id is null then
    return;
  end if;

  if not private.can_access_resource(target_resource_id) then
    raise exception 'Access denied for this resource.' using errcode = '42501';
  end if;

  update public.resources
  set download_count = download_count + 1
  where id = target_resource_id;
end;
$$;

revoke all on function public.increment_resource_download(uuid) from public;
grant execute on function public.increment_resource_download(uuid) to anon, authenticated;

create or replace function private.notify_on_request_response()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  req_owner uuid;
  req_title text;
begin
  select requester_id, title
  into req_owner, req_title
  from public.material_requests
  where id = new.request_id;

  if req_owner is not null and req_owner <> new.responder_id then
    insert into public.notifications (user_id, actor_id, type, title, body, link_path)
    values (
      req_owner,
      new.responder_id,
      'request_response',
      'New response to your material request',
      coalesce(req_title, 'Material request') || ' received a student contribution.',
      '/dashboard/requests'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists request_responses_notify on public.request_responses;
create trigger request_responses_notify
  after insert on public.request_responses
  for each row execute function private.notify_on_request_response();

create or replace function private.notify_on_entity_request_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'pending' and new.status in ('approved', 'rejected') then
    insert into public.notifications (user_id, actor_id, type, title, body, link_path)
    values (
      new.requester_id,
      new.reviewed_by,
      case when new.status = 'approved' then 'entity_approved' else 'entity_rejected' end,
      case
        when new.status = 'approved' then 'Academic hierarchy proposal approved'
        else 'Academic hierarchy proposal rejected'
      end,
      coalesce(new.review_notes, 'Your request for ' || new.entity_type || ' was ' || new.status || '.'),
      '/dashboard/explore'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists academic_entity_requests_notify on public.academic_entity_requests;
create trigger academic_entity_requests_notify
  after update on public.academic_entity_requests
  for each row execute function private.notify_on_entity_request_review();

create or replace function public.accept_request_response(target_response_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := (select auth.uid());
  resp_record record;
begin
  if caller_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select rr.id, rr.request_id, rr.responder_id, rr.resource_id, mr.requester_id, mr.title
  into resp_record
  from public.request_responses rr
  join public.material_requests mr on mr.id = rr.request_id
  where rr.id = target_response_id;

  if not found then
    raise exception 'Request response not found.' using errcode = 'P0002';
  end if;

  if resp_record.requester_id <> caller_id and not private.is_moderator_or_admin() then
    raise exception 'Only the request author can accept a response.' using errcode = '42501';
  end if;

  update public.request_responses
  set status = 'accepted'
  where id = target_response_id;

  update public.material_requests
  set status = 'fulfilled',
      fulfilled_resource_id = coalesce(resp_record.resource_id, fulfilled_resource_id)
  where id = resp_record.request_id;

  if resp_record.responder_id <> caller_id then
    insert into public.notifications (user_id, actor_id, type, title, body, link_path)
    values (
      resp_record.responder_id,
      caller_id,
      'request_fulfilled',
      'Your contribution fulfilled a peer request',
      coalesce(resp_record.title, 'A material request') || ' was marked fulfilled.',
      '/dashboard/requests'
    );
  end if;
end;
$$;

revoke all on function public.accept_request_response(uuid) from public, anon;
grant execute on function public.accept_request_response(uuid) to authenticated;

create or replace function public.review_academic_entity_request(
  target_request_id uuid,
  decision text,
  notes text default null
)
returns public.academic_entity_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := (select auth.uid());
  updated_row public.academic_entity_requests;
begin
  if caller_id is null or not private.is_moderator_or_admin() then
    raise exception 'Only authorized moderators can review academic entity requests.' using errcode = '42501';
  end if;

  if decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected.' using errcode = '22023';
  end if;

  update public.academic_entity_requests
  set status = decision,
      reviewed_by = caller_id,
      review_notes = nullif(trim(coalesce(notes, '')), ''),
      reviewed_at = now()
  where id = target_request_id
    and status = 'pending'
  returning * into updated_row;

  if not found then
    raise exception 'Pending academic entity request not found.' using errcode = 'P0002';
  end if;

  return updated_row;
end;
$$;

revoke all on function public.review_academic_entity_request(uuid, text, text) from public, anon;
grant execute on function public.review_academic_entity_request(uuid, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- Least-Privilege API Grants
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

revoke truncate on
  public.colleges,
  public.courses,
  public.branches,
  public.semesters,
  public.subjects,
  public.curriculum_subjects,
  public.units,
  public.profiles,
  public.communities,
  public.community_members,
  public.resource_categories,
  public.resources,
  public.resource_files,
  public.community_resources,
  public.material_requests,
  public.request_responses,
  public.bookmarks,
  public.resource_upvotes,
  public.notifications,
  public.reports,
  public.academic_entity_requests
from public, anon, authenticated;

grant select on
  public.colleges,
  public.courses,
  public.branches,
  public.semesters,
  public.subjects,
  public.curriculum_subjects,
  public.units,
  public.resource_categories
to anon, authenticated;

grant insert, update, delete on
  public.colleges,
  public.courses,
  public.branches,
  public.semesters,
  public.subjects,
  public.curriculum_subjects,
  public.units,
  public.resource_categories
to authenticated;

grant select on public.profiles to anon;
grant select, insert, update on public.profiles to authenticated;

grant select on public.communities, public.community_resources to anon;
grant select, insert, update, delete on public.communities, public.community_resources to authenticated;
grant select, insert, delete on public.community_members to authenticated;

grant select on public.resources, public.resource_files to anon;
grant select, insert, update, delete on public.resources to authenticated;
grant select, insert, delete on public.resource_files to authenticated;

grant select on public.material_requests, public.request_responses to anon;
grant select, insert, update, delete on public.material_requests, public.request_responses to authenticated;

grant select, insert, delete on public.bookmarks, public.resource_upvotes to authenticated;
grant select, update, delete on public.notifications to authenticated;
grant select, insert, update on public.reports to authenticated;
grant select, insert, update, delete on public.academic_entity_requests to authenticated;

drop function if exists public.ensure_unit(uuid, integer, text, text);
