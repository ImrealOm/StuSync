-- ============================================================================
-- StuSync Migration 011: Break RLS Recursion Between resources & community_resources
-- Moves cross-table checks into SECURITY DEFINER helpers in `private` schema.
-- ============================================================================

create or replace function private.resource_is_shared_in_accessible_community(target_resource_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.community_resources cr
    where cr.resource_id = target_resource_id
      and private.can_access_community(cr.community_id)
  );
$$;

create or replace function private.can_share_resource_to_community(target_resource_id uuid)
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
        r.uploader_id = (select auth.uid())
        or r.visibility = 'public'
      )
  );
$$;

create or replace function private.is_resource_uploader(target_resource_id uuid)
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
      and r.uploader_id = (select auth.uid())
  );
$$;

grant execute on function
  private.resource_is_shared_in_accessible_community(uuid),
  private.can_share_resource_to_community(uuid),
  private.is_resource_uploader(uuid)
to anon, authenticated;

drop policy if exists "Users read permitted resources" on public.resources;
create policy "Users read permitted resources" on public.resources
  for select to anon, authenticated
  using (
    visibility = 'public'
    or uploader_id = (select auth.uid())
    or (
      visibility = 'community'
      and (select private.resource_is_shared_in_accessible_community(resources.id))
    )
    or (select private.is_moderator_or_admin())
  );

drop policy if exists "Students share resources to accessible communities" on public.community_resources;
create policy "Students share resources to accessible communities" on public.community_resources
  for insert to authenticated
  with check (
    (select auth.uid()) = shared_by
    and (select private.can_access_community(community_id))
    and (select private.can_share_resource_to_community(resource_id))
  );

drop policy if exists "Students remove own community shares" on public.community_resources;
create policy "Students remove own community shares" on public.community_resources
  for delete to authenticated
  using (
    (select auth.uid()) = shared_by
    or (select private.is_resource_uploader(resource_id))
    or (select private.is_moderator_or_admin())
  );
