-- ============================================================================
-- StuSync Initial PostgreSQL Schema, RLS Policies, and Storage Setup
-- Free-tier compatible Supabase migration.
-- Run inside: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'material_category') then
    create type public.material_category as enum (
      'notes',
      'pyq',
      'assignment',
      'lab_manual',
      'reference'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'request_status') then
    create type public.request_status as enum ('open', 'fulfilled', 'closed');
  end if;

  if not exists (select 1 from pg_type where typname = 'report_status') then
    create type public.report_status as enum ('pending', 'reviewed', 'resolved');
  end if;
end
$$;

-- ----------------------------------------------------------------------------
-- 7-Level Academic Hierarchy Tables
-- College -> Degree Course -> Branch -> Semester -> Subject -> Unit -> Material
-- ----------------------------------------------------------------------------
create table if not exists public.colleges (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_code text not null unique,
  city text,
  state text,
  created_at timestamptz not null default now()
);

create table if not exists public.degree_courses (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id) on delete cascade,
  name text not null,
  short_code text not null,
  duration_semesters integer not null default 8 check (duration_semesters between 1 and 16),
  created_at timestamptz not null default now(),
  unique (college_id, short_code)
);

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  degree_course_id uuid not null references public.degree_courses (id) on delete cascade,
  name text not null,
  short_code text not null,
  created_at timestamptz not null default now(),
  unique (degree_course_id, short_code)
);

create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete cascade,
  semester_number integer not null check (semester_number between 1 and 16),
  label text not null,
  created_at timestamptz not null default now(),
  unique (branch_id, semester_number)
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  semester_id uuid not null references public.semesters (id) on delete cascade,
  code text not null,
  name text not null,
  credits integer check (credits is null or credits between 0 and 12),
  created_at timestamptz not null default now(),
  unique (semester_id, code)
);

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  unit_number integer not null check (unit_number >= 0),
  title text not null,
  description text,
  created_at timestamptz not null default now(),
  unique (subject_id, unit_number)
);

-- ----------------------------------------------------------------------------
-- Student Contributor Profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  college_id uuid references public.colleges (id) on delete set null,
  degree_course_id uuid references public.degree_courses (id) on delete set null,
  branch_id uuid references public.branches (id) on delete set null,
  current_semester integer check (current_semester is null or current_semester between 1 and 16),
  graduation_year integer check (graduation_year is null or graduation_year between 2000 and 2100),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Study Materials & Community Workflows
-- ----------------------------------------------------------------------------
create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units (id) on delete cascade,
  uploader_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  category public.material_category not null,
  file_path text not null,
  file_name text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0),
  mime_type text not null,
  academic_year text,
  download_count integer not null default 0 check (download_count >= 0),
  upvote_count integer not null default 0 check (upvote_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_study_materials_unit_category
  on public.study_materials (unit_id, category);

create index if not exists idx_study_materials_created_at
  on public.study_materials (created_at desc);

create table if not exists public.material_requests (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  unit_id uuid references public.units (id) on delete set null,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  details text,
  category public.material_category not null,
  status public.request_status not null default 'open',
  fulfilled_material_id uuid references public.study_materials (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.material_bookmarks (
  material_id uuid not null references public.study_materials (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (material_id, user_id)
);

create table if not exists public.material_votes (
  material_id uuid not null references public.study_materials (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (material_id, user_id)
);

create table if not exists public.material_reports (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.study_materials (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null,
  status public.report_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Helpers & Triggers
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.increment_material_download(target_material_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.study_materials
  set download_count = download_count + 1
  where id = target_material_id;
end;
$$;

grant execute on function public.increment_material_download(uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) Policies
-- ----------------------------------------------------------------------------
alter table public.colleges enable row level security;
alter table public.degree_courses enable row level security;
alter table public.branches enable row level security;
alter table public.semesters enable row level security;
alter table public.subjects enable row level security;
alter table public.units enable row level security;
alter table public.profiles enable row level security;
alter table public.study_materials enable row level security;
alter table public.material_requests enable row level security;
alter table public.material_bookmarks enable row level security;
alter table public.material_votes enable row level security;
alter table public.material_reports enable row level security;

-- Public read access for academic hierarchy & shared materials
create policy "Public read colleges" on public.colleges
  for select to anon, authenticated using (true);

create policy "Public read degree_courses" on public.degree_courses
  for select to anon, authenticated using (true);

create policy "Public read branches" on public.branches
  for select to anon, authenticated using (true);

create policy "Public read semesters" on public.semesters
  for select to anon, authenticated using (true);

create policy "Public read subjects" on public.subjects
  for select to anon, authenticated using (true);

create policy "Public read units" on public.units
  for select to anon, authenticated using (true);

create policy "Public read profiles" on public.profiles
  for select to anon, authenticated using (true);

create policy "Public read study_materials" on public.study_materials
  for select to anon, authenticated using (true);

create policy "Public read material_requests" on public.material_requests
  for select to anon, authenticated using (true);

-- Authenticated student write policies
create policy "Students insert own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

create policy "Students update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy "Students insert own materials" on public.study_materials
  for insert to authenticated with check (auth.uid() = uploader_id);

create policy "Students update own materials" on public.study_materials
  for update to authenticated using (auth.uid() = uploader_id) with check (auth.uid() = uploader_id);

create policy "Students delete own materials" on public.study_materials
  for delete to authenticated using (auth.uid() = uploader_id);

create policy "Students insert own requests" on public.material_requests
  for insert to authenticated with check (auth.uid() = requester_id);

create policy "Students update own requests" on public.material_requests
  for update to authenticated using (auth.uid() = requester_id) with check (auth.uid() = requester_id);

create policy "Students manage own bookmarks" on public.material_bookmarks
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Students manage own votes" on public.material_votes
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Students create reports" on public.material_reports
  for insert to authenticated with check (auth.uid() = reporter_id);

-- ----------------------------------------------------------------------------
-- Storage Bucket for Study Materials (Free Tier)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'study-materials',
  'study-materials',
  true,
  26214400, -- 25 MB limit
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/png',
    'image/jpeg'
  ]
)
on conflict (id) do nothing;

create policy "Public read study-materials objects"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'study-materials');

create policy "Authenticated upload study-materials objects"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'study-materials' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Owners delete study-materials objects"
  on storage.objects for delete to authenticated
  using (bucket_id = 'study-materials' and auth.uid()::text = (storage.foldername(name))[1]);
