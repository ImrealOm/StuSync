-- ============================================================================
-- StuSync Migration 008: Cleanup Duplicate Indexes & Split Moderator Policies
-- Avoids multiple permissive SELECT policies alongside public read policies.
-- ============================================================================

drop index if exists public.idx_study_materials_created_at;
drop index if exists public.idx_study_materials_uploader_id;
drop index if exists public.idx_material_bookmarks_user_id;
drop index if exists public.idx_material_votes_user_id;
drop index if exists public.idx_material_reports_material_id;
drop index if exists public.idx_material_reports_reporter_id;

drop policy if exists "Moderators manage colleges" on public.colleges;
create policy "Moderators insert colleges" on public.colleges
  for insert to authenticated with check ((select private.is_moderator_or_admin()));
create policy "Moderators update colleges" on public.colleges
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));
create policy "Moderators delete colleges" on public.colleges
  for delete to authenticated using ((select private.is_moderator_or_admin()));

drop policy if exists "Moderators manage courses" on public.courses;
create policy "Moderators insert courses" on public.courses
  for insert to authenticated with check ((select private.is_moderator_or_admin()));
create policy "Moderators update courses" on public.courses
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));
create policy "Moderators delete courses" on public.courses
  for delete to authenticated using ((select private.is_moderator_or_admin()));

drop policy if exists "Moderators manage branches" on public.branches;
create policy "Moderators insert branches" on public.branches
  for insert to authenticated with check ((select private.is_moderator_or_admin()));
create policy "Moderators update branches" on public.branches
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));
create policy "Moderators delete branches" on public.branches
  for delete to authenticated using ((select private.is_moderator_or_admin()));

drop policy if exists "Moderators manage semesters" on public.semesters;
create policy "Moderators insert semesters" on public.semesters
  for insert to authenticated with check ((select private.is_moderator_or_admin()));
create policy "Moderators update semesters" on public.semesters
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));
create policy "Moderators delete semesters" on public.semesters
  for delete to authenticated using ((select private.is_moderator_or_admin()));

drop policy if exists "Moderators manage subjects" on public.subjects;
create policy "Moderators insert subjects" on public.subjects
  for insert to authenticated with check ((select private.is_moderator_or_admin()));
create policy "Moderators update subjects" on public.subjects
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));
create policy "Moderators delete subjects" on public.subjects
  for delete to authenticated using ((select private.is_moderator_or_admin()));

drop policy if exists "Moderators manage curriculum_subjects" on public.curriculum_subjects;
create policy "Moderators insert curriculum_subjects" on public.curriculum_subjects
  for insert to authenticated with check ((select private.is_moderator_or_admin()));
create policy "Moderators update curriculum_subjects" on public.curriculum_subjects
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));
create policy "Moderators delete curriculum_subjects" on public.curriculum_subjects
  for delete to authenticated using ((select private.is_moderator_or_admin()));

drop policy if exists "Moderators manage units" on public.units;
create policy "Moderators insert units" on public.units
  for insert to authenticated with check ((select private.is_moderator_or_admin()));
create policy "Moderators update units" on public.units
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));
create policy "Moderators delete units" on public.units
  for delete to authenticated using ((select private.is_moderator_or_admin()));

drop policy if exists "Moderators manage resource_categories" on public.resource_categories;
create policy "Moderators insert resource_categories" on public.resource_categories
  for insert to authenticated with check ((select private.is_moderator_or_admin()));
create policy "Moderators update resource_categories" on public.resource_categories
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));
create policy "Moderators delete resource_categories" on public.resource_categories
  for delete to authenticated using ((select private.is_moderator_or_admin()));

drop policy if exists "Moderators manage communities" on public.communities;
create policy "Moderators insert communities" on public.communities
  for insert to authenticated with check ((select private.is_moderator_or_admin()));
create policy "Moderators update communities" on public.communities
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));
create policy "Moderators delete communities" on public.communities
  for delete to authenticated using ((select private.is_moderator_or_admin()));
