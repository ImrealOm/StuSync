-- ============================================================================
-- StuSync Migration 010: Fix Resources SELECT RLS for INSERT...RETURNING & Harden Role Guard
-- ============================================================================

-- 1. Evaluate row columns directly on `public.resources` SELECT policy so
-- `INSERT INTO public.resources ... RETURNING *` (used by supabase-js `.insert().select()`)
-- succeeds for public, community, and private uploads by the owner without querying
-- `public.resources` before the row is visible in the statement snapshot.
drop policy if exists "Users read permitted resources" on public.resources;
create policy "Users read permitted resources" on public.resources
  for select to anon, authenticated
  using (
    visibility = 'public'
    or uploader_id = (select auth.uid())
    or (
      visibility = 'community'
      and exists (
        select 1
        from public.community_resources cr
        where cr.resource_id = resources.id
          and (select private.can_access_community(cr.community_id))
      )
    )
    or (select private.is_moderator_or_admin())
  );

-- 2. Harden `guard_profile_role_change` to inspect both `request.jwt.claim.role`
-- and `request.jwt.claims` JSON (PostgREST v12+), plus `current_user`.
create or replace function private.guard_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  jwt_role text := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  );
begin
  -- Allow superuser / service_role / direct postgres SQL admin sessions
  if current_user in ('postgres', 'supabase_admin', 'service_role')
     and (jwt_role is null or jwt_role = '' or jwt_role = 'service_role') then
    return new;
  end if;

  if jwt_role = 'service_role' then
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
