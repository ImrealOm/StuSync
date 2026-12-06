-- ============================================================================
-- StuSync Migration 004: Normalized Academic Hierarchy & Profile Guardrails
-- College -> Course -> Branch -> Semester -> Curriculum Subject -> Unit
-- ============================================================================

create extension if not exists "pgcrypto";

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 1. Colleges
-- ----------------------------------------------------------------------------
alter table if exists public.colleges
  add column if not exists slug text,
  add column if not exists website text,
  add column if not exists is_demo boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

update public.colleges
set slug = lower(regexp_replace(short_code, '[^a-zA-Z0-9]+', '-', 'g'))
where slug is null;

alter table public.colleges
  alter column slug set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'colleges_slug_key'
      and conrelid = 'public.colleges'::regclass
  ) then
    alter table public.colleges add constraint colleges_slug_key unique (slug);
  end if;
end $$;

drop trigger if exists colleges_set_updated_at on public.colleges;
create trigger colleges_set_updated_at
  before update on public.colleges
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Courses (renamed from degree_courses if present)
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'degree_courses'
  ) and not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'courses'
  ) then
    alter table public.degree_courses rename to courses;
  end if;
end $$;

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id) on delete cascade,
  name text not null,
  short_code text not null,
  duration_semesters integer not null default 8 check (duration_semesters between 1 and 16),
  created_at timestamptz not null default now(),
  unique (college_id, short_code)
);

alter table public.courses
  add column if not exists degree_level text not null default 'undergraduate',
  add column if not exists is_demo boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'courses_degree_level_check'
      and conrelid = 'public.courses'::regclass
  ) then
    alter table public.courses
      add constraint courses_degree_level_check
      check (degree_level in ('undergraduate', 'postgraduate', 'diploma', 'doctorate'));
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'degree_courses_college_id_fkey'
      and conrelid = 'public.courses'::regclass
  ) then
    alter table public.courses rename constraint degree_courses_college_id_fkey to courses_college_id_fkey;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'degree_courses_college_id_short_code_key'
      and conrelid = 'public.courses'::regclass
  ) then
    alter table public.courses rename constraint degree_courses_college_id_short_code_key to courses_college_id_short_code_key;
  end if;
end $$;

create index if not exists idx_courses_college_id
  on public.courses (college_id);

drop trigger if exists courses_set_updated_at on public.courses;
create trigger courses_set_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Branches
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'branches' and column_name = 'degree_course_id'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'branches' and column_name = 'course_id'
  ) then
    alter table public.branches rename column degree_course_id to course_id;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'branches_degree_course_id_fkey'
      and conrelid = 'public.branches'::regclass
  ) then
    alter table public.branches rename constraint branches_degree_course_id_fkey to branches_course_id_fkey;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'branches_degree_course_id_short_code_key'
      and conrelid = 'public.branches'::regclass
  ) then
    alter table public.branches rename constraint branches_degree_course_id_short_code_key to branches_course_id_short_code_key;
  end if;
end $$;

alter table public.branches
  add column if not exists description text,
  add column if not exists is_demo boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_branches_course_id
  on public.branches (course_id);

drop trigger if exists branches_set_updated_at on public.branches;
create trigger branches_set_updated_at
  before update on public.branches
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Semesters (validated against configurable course duration)
-- ----------------------------------------------------------------------------
alter table public.semesters
  add column if not exists is_demo boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_semesters_branch_id
  on public.semesters (branch_id);

drop trigger if exists semesters_set_updated_at on public.semesters;
create trigger semesters_set_updated_at
  before update on public.semesters
  for each row execute function public.set_updated_at();

create or replace function private.validate_semester_within_course_duration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_semesters integer;
begin
  select c.duration_semesters
  into max_semesters
  from public.branches b
  join public.courses c on c.id = b.course_id
  where b.id = new.branch_id;

  if max_semesters is not null and new.semester_number > max_semesters then
    raise exception 'Semester % exceeds configured course duration (% semesters).',
      new.semester_number, max_semesters
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists semesters_validate_duration on public.semesters;
create trigger semesters_validate_duration
  before insert or update on public.semesters
  for each row execute function private.validate_semester_within_course_duration();

-- ----------------------------------------------------------------------------
-- 5. Subjects & Curriculum Subjects (Many-to-Many Branch/Semester Mapping)
-- ----------------------------------------------------------------------------
create table if not exists public.curriculum_subjects (
  id uuid primary key default gen_random_uuid(),
  semester_id uuid not null references public.semesters (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  credits integer check (credits is null or credits between 0 and 12),
  is_elective boolean not null default false,
  display_order integer not null default 1 check (display_order >= 0),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (semester_id, subject_id)
);

create index if not exists idx_curriculum_subjects_semester_id
  on public.curriculum_subjects (semester_id);

create index if not exists idx_curriculum_subjects_subject_id
  on public.curriculum_subjects (subject_id);

drop trigger if exists curriculum_subjects_set_updated_at on public.curriculum_subjects;
create trigger curriculum_subjects_set_updated_at
  before update on public.curriculum_subjects
  for each row execute function public.set_updated_at();

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'subjects' and column_name = 'semester_id'
  ) then
    insert into public.curriculum_subjects (semester_id, subject_id, credits, is_demo)
    select semester_id, id, credits, true
    from public.subjects
    where semester_id is not null
    on conflict (semester_id, subject_id) do nothing;

    alter table public.subjects drop constraint if exists subjects_semester_id_code_key;
    alter table public.subjects drop constraint if exists subjects_semester_id_fkey;
    alter table public.subjects drop column if exists semester_id;
  end if;
end $$;

alter table public.subjects
  add column if not exists description text,
  add column if not exists is_demo boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'subjects_code_key'
      and conrelid = 'public.subjects'::regclass
  ) then
    alter table public.subjects add constraint subjects_code_key unique (code);
  end if;
end $$;

drop trigger if exists subjects_set_updated_at on public.subjects;
create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Units
-- ----------------------------------------------------------------------------
alter table public.units
  add column if not exists is_demo boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_units_subject_id
  on public.units (subject_id);

drop trigger if exists units_set_updated_at on public.units;
create trigger units_set_updated_at
  before update on public.units
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Profiles (aligned to courses + role privilege guard)
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'degree_course_id'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'course_id'
  ) then
    alter table public.profiles rename column degree_course_id to course_id;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'profiles_degree_course_id_fkey'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles rename constraint profiles_degree_course_id_fkey to profiles_course_id_fkey;
  end if;
end $$;

alter table public.profiles
  add column if not exists semester_id uuid references public.semesters (id) on delete set null,
  add column if not exists role text not null default 'student',
  add column if not exists bio text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_role_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_role_check
      check (role in ('student', 'moderator', 'admin'));
  end if;
end $$;

create index if not exists idx_profiles_semester_id
  on public.profiles (semester_id);

create or replace function private.guard_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  jwt_role text := current_setting('request.jwt.claim.role', true);
begin
  if jwt_role is null or jwt_role = '' or jwt_role = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role is distinct from 'student' then
      raise exception 'Students cannot assign themselves elevated privileges.' using errcode = '42501';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.role is distinct from old.role then
      raise exception 'Students cannot modify their account role.' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role
  before insert or update on public.profiles
  for each row execute function private.guard_profile_role_change();
