-- ============================================================================
-- StuSync Migration 005: Communities, Resources, Requests, Engagement & Moderation
-- ============================================================================

drop policy if exists "Public read study_materials" on public.study_materials;
drop policy if exists "Students insert own materials" on public.study_materials;
drop policy if exists "Students update own materials" on public.study_materials;
drop policy if exists "Students delete own materials" on public.study_materials;

drop policy if exists "Students manage own bookmarks" on public.material_bookmarks;
drop policy if exists "Students manage own votes" on public.material_votes;
drop policy if exists "Students create reports" on public.material_reports;
drop policy if exists "Students read own reports" on public.material_reports;

drop policy if exists "Public read material_requests" on public.material_requests;
drop policy if exists "Students insert own requests" on public.material_requests;
drop policy if exists "Students update own requests" on public.material_requests;
drop policy if exists "Students delete own requests" on public.material_requests;

drop trigger if exists material_votes_sync_count on public.material_votes;
drop function if exists public.fulfill_material_request(uuid, uuid);
drop function if exists public.increment_material_download(uuid);

-- ----------------------------------------------------------------------------
-- 9. Communities & 10. Community Members
-- ----------------------------------------------------------------------------
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id) on delete cascade,
  course_id uuid references public.courses (id) on delete cascade,
  branch_id uuid references public.branches (id) on delete cascade,
  semester_id uuid references public.semesters (id) on delete cascade,
  name text not null,
  slug text not null unique,
  description text,
  visibility text not null default 'public' check (visibility in ('public', 'campus', 'members_only')),
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_communities_college_id on public.communities (college_id);
create index if not exists idx_communities_course_id on public.communities (course_id);
create index if not exists idx_communities_branch_id on public.communities (branch_id);
create index if not exists idx_communities_semester_id on public.communities (semester_id);
create index if not exists idx_communities_created_by on public.communities (created_by);

drop trigger if exists communities_set_updated_at on public.communities;
create trigger communities_set_updated_at
  before update on public.communities
  for each row execute function public.set_updated_at();

create table if not exists public.community_members (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  member_role text not null default 'member' check (member_role in ('member', 'moderator')),
  joined_at timestamptz not null default now(),
  unique (community_id, user_id)
);

create index if not exists idx_community_members_user_id
  on public.community_members (user_id);

create index if not exists idx_community_members_community_id
  on public.community_members (community_id);

-- ----------------------------------------------------------------------------
-- 11. Resource Categories
-- ----------------------------------------------------------------------------
create table if not exists public.resource_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text,
  display_order integer not null default 1 check (display_order >= 0),
  created_at timestamptz not null default now()
);

insert into public.resource_categories (slug, name, description, display_order)
values
  ('notes', 'Notes', 'Unit-wise lecture notes and handwritten summaries', 1),
  ('pyqs', 'PYQs', 'Previous year semester and mid-term question papers', 2),
  ('assignments', 'Assignments', 'Assignment sheets and worked peer reference solutions', 3),
  ('practicals', 'Practicals', 'Laboratory manuals, observation templates, and write-ups', 4),
  ('question-banks', 'Question Banks', 'Unit-wise practice question sets and mark banks', 5),
  ('formula-sheets', 'Formula Sheets', 'Concise formula compilations and quick cheat sheets', 6),
  ('viva-questions', 'Viva Questions', 'Oral exam prompts and lab viva preparation Q&As', 7),
  ('revision-material', 'Revision Material', 'Last-minute exam cramming notes and summary decks', 8),
  ('other', 'Other', 'Additional curated study references and campus guides', 9)
on conflict (slug) do update
  set name = excluded.name,
      description = excluded.description,
      display_order = excluded.display_order;

-- ----------------------------------------------------------------------------
-- 12. Resources & 13. Resource Files & 14. Community Resources
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'study_materials'
  ) and not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'resources'
  ) then
    alter table public.study_materials rename to resources;
  end if;
end $$;

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  curriculum_subject_id uuid references public.curriculum_subjects (id) on delete restrict,
  unit_id uuid references public.units (id) on delete set null,
  category_id uuid references public.resource_categories (id) on delete restrict,
  uploader_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  academic_year text,
  visibility text not null default 'public' check (visibility in ('public', 'community', 'private')),
  download_count integer not null default 0 check (download_count >= 0),
  upvote_count integer not null default 0 check (upvote_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.resources
  add column if not exists curriculum_subject_id uuid references public.curriculum_subjects (id) on delete restrict,
  add column if not exists category_id uuid references public.resource_categories (id) on delete restrict,
  add column if not exists visibility text not null default 'public',
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'resources_visibility_check'
      and conrelid = 'public.resources'::regclass
  ) then
    alter table public.resources
      add constraint resources_visibility_check
      check (visibility in ('public', 'community', 'private'));
  end if;

  alter table public.resources alter column unit_id drop not null;

  if exists (
    select 1 from pg_constraint
    where conname = 'study_materials_unit_id_fkey'
      and conrelid = 'public.resources'::regclass
  ) then
    alter table public.resources drop constraint study_materials_unit_id_fkey;
    alter table public.resources
      add constraint resources_unit_id_fkey
      foreign key (unit_id) references public.units (id) on delete set null;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'study_materials_uploader_id_fkey'
      and conrelid = 'public.resources'::regclass
  ) then
    alter table public.resources rename constraint study_materials_uploader_id_fkey to resources_uploader_id_fkey;
  end if;
end $$;

create table if not exists public.resource_files (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources (id) on delete cascade,
  uploader_id uuid not null references public.profiles (id) on delete cascade,
  storage_bucket text not null default 'study-materials',
  file_path text not null unique,
  file_name text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0),
  mime_type text not null,
  is_primary boolean not null default true,
  created_at timestamptz not null default now()
);

do $$
declare
  default_cat_id uuid;
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'resources' and column_name = 'file_path'
  ) then
    insert into public.resource_files (
      resource_id, uploader_id, file_path, file_name, file_size_bytes, mime_type
    )
    select id, uploader_id, file_path, file_name, file_size_bytes, mime_type
    from public.resources
    where file_path is not null
    on conflict (file_path) do nothing;

    select id into default_cat_id from public.resource_categories where slug = 'other' limit 1;

    update public.resources r
    set category_id = coalesce(
      (
        select rc.id
        from public.resource_categories rc
        where rc.slug = case r.category::text
          when 'pyq' then 'pyqs'
          when 'assignment' then 'assignments'
          when 'lab_manual' then 'practicals'
          when 'reference' then 'other'
          else r.category::text
        end
        limit 1
      ),
      default_cat_id
    )
    where r.category_id is null;

    update public.resources r
    set curriculum_subject_id = (
      select cs.id
      from public.units u
      join public.curriculum_subjects cs on cs.subject_id = u.subject_id
      where u.id = r.unit_id
      limit 1
    )
    where r.curriculum_subject_id is null and r.unit_id is not null;

    alter table public.resources
      drop column if exists category,
      drop column if exists file_path,
      drop column if exists file_name,
      drop column if exists file_size_bytes,
      drop column if exists mime_type;
  end if;
end $$;

alter table public.resources
  alter column curriculum_subject_id set not null,
  alter column category_id set not null;

create index if not exists idx_resources_curriculum_category
  on public.resources (curriculum_subject_id, category_id);
create index if not exists idx_resources_unit_id
  on public.resources (unit_id);
create index if not exists idx_resources_uploader_id
  on public.resources (uploader_id);
create index if not exists idx_resources_category_id
  on public.resources (category_id);
create index if not exists idx_resources_created_at
  on public.resources (created_at desc);

create index if not exists idx_resource_files_resource_id
  on public.resource_files (resource_id);
create index if not exists idx_resource_files_uploader_id
  on public.resource_files (uploader_id);

drop trigger if exists resources_set_updated_at on public.resources;
create trigger resources_set_updated_at
  before update on public.resources
  for each row execute function public.set_updated_at();

create table if not exists public.community_resources (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  resource_id uuid not null references public.resources (id) on delete cascade,
  shared_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (community_id, resource_id)
);

create index if not exists idx_community_resources_community_id
  on public.community_resources (community_id);
create index if not exists idx_community_resources_resource_id
  on public.community_resources (resource_id);
create index if not exists idx_community_resources_shared_by
  on public.community_resources (shared_by);

-- ----------------------------------------------------------------------------
-- 15. Material Requests & 16. Request Responses
-- ----------------------------------------------------------------------------
alter table public.material_requests
  add column if not exists curriculum_subject_id uuid references public.curriculum_subjects (id) on delete set null,
  add column if not exists community_id uuid references public.communities (id) on delete set null,
  add column if not exists category_id uuid references public.resource_categories (id) on delete restrict,
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'material_requests' and column_name = 'fulfilled_material_id'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'material_requests' and column_name = 'fulfilled_resource_id'
  ) then
    alter table public.material_requests rename column fulfilled_material_id to fulfilled_resource_id;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'material_requests' and column_name = 'category'
  ) then
    update public.material_requests mr
    set category_id = (
      select rc.id
      from public.resource_categories rc
      where rc.slug = case mr.category::text
        when 'pyq' then 'pyqs'
        when 'assignment' then 'assignments'
        when 'lab_manual' then 'practicals'
        when 'reference' then 'other'
        else mr.category::text
      end
      limit 1
    )
    where mr.category_id is null;

    alter table public.material_requests drop column if exists category;
  end if;

  alter table public.material_requests alter column subject_id drop not null;
end $$;

alter table public.material_requests
  alter column category_id set not null;

create index if not exists idx_material_requests_curriculum_subject_id
  on public.material_requests (curriculum_subject_id);
create index if not exists idx_material_requests_community_id
  on public.material_requests (community_id);
create index if not exists idx_material_requests_category_id
  on public.material_requests (category_id);

drop trigger if exists material_requests_set_updated_at on public.material_requests;
create trigger material_requests_set_updated_at
  before update on public.material_requests
  for each row execute function public.set_updated_at();

create table if not exists public.request_responses (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.material_requests (id) on delete cascade,
  responder_id uuid not null references public.profiles (id) on delete cascade,
  resource_id uuid references public.resources (id) on delete set null,
  message text,
  status text not null default 'submitted' check (status in ('submitted', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_request_responses_unique_resource
  on public.request_responses (request_id, responder_id, resource_id)
  where resource_id is not null;

create index if not exists idx_request_responses_request_id
  on public.request_responses (request_id);
create index if not exists idx_request_responses_responder_id
  on public.request_responses (responder_id);
create index if not exists idx_request_responses_resource_id
  on public.request_responses (resource_id);

drop trigger if exists request_responses_set_updated_at on public.request_responses;
create trigger request_responses_set_updated_at
  before update on public.request_responses
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 17. Bookmarks & 18. Resource Upvotes
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'material_bookmarks'
  ) and not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'bookmarks'
  ) then
    alter table public.material_bookmarks rename to bookmarks;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'bookmarks' and column_name = 'material_id'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'bookmarks' and column_name = 'resource_id'
  ) then
    alter table public.bookmarks rename column material_id to resource_id;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'material_bookmarks_pkey'
      and conrelid = 'public.bookmarks'::regclass
  ) then
    alter table public.bookmarks drop constraint material_bookmarks_pkey;
  end if;
end $$;

alter table public.bookmarks
  add column if not exists id uuid not null default gen_random_uuid();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where contype = 'p' and conrelid = 'public.bookmarks'::regclass
  ) then
    alter table public.bookmarks add constraint bookmarks_pkey primary key (id);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'bookmarks_resource_user_key'
      and conrelid = 'public.bookmarks'::regclass
  ) then
    alter table public.bookmarks add constraint bookmarks_resource_user_key unique (resource_id, user_id);
  end if;
end $$;

create index if not exists idx_bookmarks_user_id on public.bookmarks (user_id);

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'material_votes'
  ) and not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'resource_upvotes'
  ) then
    alter table public.material_votes rename to resource_upvotes;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'resource_upvotes' and column_name = 'material_id'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'resource_upvotes' and column_name = 'resource_id'
  ) then
    alter table public.resource_upvotes rename column material_id to resource_id;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'material_votes_pkey'
      and conrelid = 'public.resource_upvotes'::regclass
  ) then
    alter table public.resource_upvotes drop constraint material_votes_pkey;
  end if;
end $$;

alter table public.resource_upvotes
  add column if not exists id uuid not null default gen_random_uuid();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where contype = 'p' and conrelid = 'public.resource_upvotes'::regclass
  ) then
    alter table public.resource_upvotes add constraint resource_upvotes_pkey primary key (id);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'resource_upvotes_resource_user_key'
      and conrelid = 'public.resource_upvotes'::regclass
  ) then
    alter table public.resource_upvotes add constraint resource_upvotes_resource_user_key unique (resource_id, user_id);
  end if;
end $$;

create index if not exists idx_resource_upvotes_user_id on public.resource_upvotes (user_id);

create or replace function public.sync_material_upvote_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.resources
    set upvote_count = upvote_count + 1
    where id = new.resource_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.resources
    set upvote_count = greatest(0, upvote_count - 1)
    where id = old.resource_id;
    return old;
  end if;
  return null;
end;
$$;

revoke execute on function public.sync_material_upvote_count() from public, anon, authenticated;

drop trigger if exists resource_upvotes_sync_count on public.resource_upvotes;
create trigger resource_upvotes_sync_count
  after insert or delete on public.resource_upvotes
  for each row execute function public.sync_material_upvote_count();

-- ----------------------------------------------------------------------------
-- 19. Notifications, 20. Reports & 21. Academic Entity Requests
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  type text not null check (type in (
    'request_response',
    'request_fulfilled',
    'entity_approved',
    'entity_rejected',
    'community_update',
    'system'
  )),
  title text not null,
  body text,
  link_path text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_read_created
  on public.notifications (user_id, is_read, created_at desc);

create index if not exists idx_notifications_actor_id
  on public.notifications (actor_id);

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'material_reports'
  ) and not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'reports'
  ) then
    alter table public.material_reports rename to reports;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'reports' and column_name = 'material_id'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'reports' and column_name = 'resource_id'
  ) then
    alter table public.reports rename column material_id to resource_id;
  end if;
end $$;

alter table public.reports
  add column if not exists details text,
  add column if not exists reviewed_by uuid references public.profiles (id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_reports_resource_id on public.reports (resource_id);
create index if not exists idx_reports_reporter_id on public.reports (reporter_id);
create index if not exists idx_reports_reviewed_by on public.reports (reviewed_by);

drop trigger if exists reports_set_updated_at on public.reports;
create trigger reports_set_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

create table if not exists public.academic_entity_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  entity_type text not null check (entity_type in (
    'college',
    'course',
    'branch',
    'semester',
    'subject',
    'curriculum_subject',
    'unit'
  )),
  parent_id uuid,
  proposed_data jsonb not null,
  reason text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  review_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_academic_entity_requests_requester_id
  on public.academic_entity_requests (requester_id);
create index if not exists idx_academic_entity_requests_status
  on public.academic_entity_requests (status, created_at desc);
create index if not exists idx_academic_entity_requests_reviewed_by
  on public.academic_entity_requests (reviewed_by);

drop trigger if exists academic_entity_requests_set_updated_at on public.academic_entity_requests;
create trigger academic_entity_requests_set_updated_at
  before update on public.academic_entity_requests
  for each row execute function public.set_updated_at();
