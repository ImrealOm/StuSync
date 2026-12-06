-- ============================================================================
-- StuSync Migration 003: Explicit Least-Privilege Data API Grants
-- Ensures `anon` and `authenticated` roles have exact required SQL privileges
-- alongside Row Level Security policies.
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- Revoke unnecessary broad privileges like TRUNCATE from API roles
revoke truncate on
  public.colleges,
  public.degree_courses,
  public.branches,
  public.semesters,
  public.subjects,
  public.units,
  public.profiles,
  public.study_materials,
  public.material_requests,
  public.material_bookmarks,
  public.material_votes,
  public.material_reports
from public, anon, authenticated;

-- Academic hierarchy: public read-only via Data API (unit creation goes via ensure_unit RPC)
grant select on
  public.colleges,
  public.degree_courses,
  public.branches,
  public.semesters,
  public.subjects,
  public.units
to anon, authenticated;

-- Profiles: public read; authenticated students create/update their own profile
grant select on public.profiles to anon;
grant select, insert, update on public.profiles to authenticated;

-- Study materials: public read; authenticated students manage their own uploads
grant select on public.study_materials to anon;
grant select, insert, update, delete on public.study_materials to authenticated;

-- Material requests: public read; authenticated students manage their own requests
grant select on public.material_requests to anon;
grant select, insert, update, delete on public.material_requests to authenticated;

-- Bookmarks, votes, and reports: authenticated users only (enforced by RLS)
grant select, insert, delete on public.material_bookmarks to authenticated;
grant select, insert, delete on public.material_votes to authenticated;
grant select, insert on public.material_reports to authenticated;
