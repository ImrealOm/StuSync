-- ============================================================================
-- StuSync Migration 009: Grant Execute on RLS Helper Functions in `private`
-- Postgres evaluates RLS policies using the invoking role (`anon` / `authenticated`).
-- Without USAGE on schema `private` and EXECUTE on the read-only RLS predicates,
-- PostgREST queries on communities, resources, resource_files, community_resources,
-- material_requests, request_responses, bookmarks, upvotes, reports, and
-- academic_entity_requests fail with 42501 permission denied.
-- ============================================================================

grant usage on schema private to anon, authenticated;

grant execute on function
  private.is_moderator_or_admin(),
  private.is_community_member(uuid),
  private.can_access_community(uuid),
  private.can_access_resource(uuid)
to anon, authenticated;
