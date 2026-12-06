-- Migration 013: Harden Storage bucket privacy, profile column privacy,
-- counter/workflow integrity triggers, input length constraints, and RPC privileges.

-- ============================================================================
-- 1. Storage Privacy & Enumeration Protection
-- ============================================================================
UPDATE storage.buckets
SET public = false,
    file_size_limit = 26214400,
    allowed_mime_types = ARRAY[
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'image/png',
      'image/jpeg'
    ]
WHERE id = 'study-materials';

DROP POLICY IF EXISTS "Public read study-materials objects" ON storage.objects;
DROP POLICY IF EXISTS "Users read permitted study-materials objects" ON storage.objects;
CREATE POLICY "Users read permitted study-materials objects"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (
  bucket_id = 'study-materials'
  AND NOT storage.allow_only_operation('object.list')
  AND (
    split_part(name, '/', 1) = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1
      FROM public.resource_files rf
      WHERE rf.storage_bucket = 'study-materials'
        AND rf.file_path = name
        AND private.can_access_resource(rf.resource_id)
    )
  )
);

DROP POLICY IF EXISTS "Authenticated upload study-materials objects" ON storage.objects;
CREATE POLICY "Authenticated upload study-materials objects"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'study-materials'
  AND name NOT LIKE '%..%'
  AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
);

-- ============================================================================
-- 2. Profile Privacy Scoping (Least-Privilege Anon Read)
-- ============================================================================
DROP POLICY IF EXISTS "Public read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users read permitted profiles" ON public.profiles;
CREATE POLICY "Users read permitted profiles"
ON public.profiles
FOR SELECT
TO anon, authenticated
USING (
  (SELECT auth.uid()) = id
  OR (SELECT auth.uid()) IS NOT NULL
  OR EXISTS (
    SELECT 1
    FROM public.resources r
    WHERE r.uploader_id = profiles.id
      AND r.visibility = 'public'
  )
);

REVOKE SELECT ON public.profiles FROM anon;
GRANT SELECT (id, full_name, avatar_url) ON public.profiles TO anon;
GRANT SELECT ON public.profiles TO authenticated;

-- ============================================================================
-- 3. Resource & Request Response Integrity Guards
-- ============================================================================
CREATE OR REPLACE FUNCTION private.guard_resource_protected_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  jwt_role text := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  );
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role')
     AND (jwt_role IS NULL OR jwt_role = '' OR jwt_role = 'service_role') THEN
    RETURN new;
  END IF;

  -- Internal SECURITY DEFINER functions/triggers run with current_user = postgres/supabase_admin
  IF current_user IN ('postgres', 'supabase_admin') THEN
    RETURN new;
  END IF;

  IF jwt_role = 'service_role' THEN
    RETURN new;
  END IF;

  IF new.uploader_id IS DISTINCT FROM old.uploader_id THEN
    RAISE EXCEPTION 'Cannot reassign resource ownership.' USING ERRCODE = '42501';
  END IF;

  IF new.download_count IS DISTINCT FROM old.download_count
     OR new.upvote_count IS DISTINCT FROM old.upvote_count THEN
    RAISE EXCEPTION 'Resource engagement counters can only be updated by the server.'
      USING ERRCODE = '42501';
  END IF;

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS resources_guard_protected_fields ON public.resources;
CREATE TRIGGER resources_guard_protected_fields
BEFORE UPDATE ON public.resources
FOR EACH ROW
EXECUTE FUNCTION private.guard_resource_protected_fields();

CREATE OR REPLACE FUNCTION private.guard_request_response_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  caller_id uuid := (SELECT auth.uid());
  is_req_owner boolean;
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN new;
  END IF;

  IF new.request_id IS DISTINCT FROM old.request_id
     OR new.responder_id IS DISTINCT FROM old.responder_id THEN
    RAISE EXCEPTION 'Cannot reassign request response ownership.' USING ERRCODE = '42501';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.material_requests mr
    WHERE mr.id = old.request_id
      AND mr.requester_id = caller_id
  )
  INTO is_req_owner;

  IF NOT is_req_owner AND NOT private.is_moderator_or_admin() THEN
    IF new.status IS DISTINCT FROM old.status
       OR new.resource_id IS DISTINCT FROM old.resource_id THEN
      RAISE EXCEPTION 'Only the request author or a moderator can change response status.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS request_responses_guard_update ON public.request_responses;
CREATE TRIGGER request_responses_guard_update
BEFORE UPDATE ON public.request_responses
FOR EACH ROW
EXECUTE FUNCTION private.guard_request_response_update();

DROP POLICY IF EXISTS "Responders or requesters update request_responses" ON public.request_responses;
CREATE POLICY "Responders or requesters update request_responses"
ON public.request_responses
FOR UPDATE
TO authenticated
USING (
  (SELECT auth.uid()) = responder_id
  OR EXISTS (
    SELECT 1
    FROM public.material_requests mr
    WHERE mr.id = request_responses.request_id
      AND mr.requester_id = (SELECT auth.uid())
  )
  OR (SELECT private.is_moderator_or_admin())
)
WITH CHECK (
  (
    (SELECT auth.uid()) = responder_id
    AND status = 'submitted'
  )
  OR EXISTS (
    SELECT 1
    FROM public.material_requests mr
    WHERE mr.id = request_responses.request_id
      AND mr.requester_id = (SELECT auth.uid())
  )
  OR (SELECT private.is_moderator_or_admin())
);

DROP POLICY IF EXISTS "Students update own requests" ON public.material_requests;
CREATE POLICY "Students update own requests"
ON public.material_requests
FOR UPDATE
TO authenticated
USING (
  (SELECT auth.uid()) = requester_id
  OR (SELECT private.is_moderator_or_admin())
)
WITH CHECK (
  (SELECT auth.uid()) = requester_id
  OR (SELECT private.is_moderator_or_admin())
);

DROP POLICY IF EXISTS "Students insert own resource files" ON public.resource_files;
CREATE POLICY "Students insert own resource files"
ON public.resource_files
FOR INSERT
TO authenticated
WITH CHECK (
  (SELECT auth.uid()) = uploader_id
  AND storage_bucket = 'study-materials'
  AND file_path LIKE (SELECT auth.uid())::text || '/%'
  AND file_path NOT LIKE '%..%'
  AND EXISTS (
    SELECT 1
    FROM public.resources r
    WHERE r.id = resource_files.resource_id
      AND r.uploader_id = (SELECT auth.uid())
  )
);

-- ============================================================================
-- 4. RPC Hardening &Least-Privilege Execution
-- ============================================================================
CREATE OR REPLACE FUNCTION private.notify_on_request_accepted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  req_owner uuid;
  req_title text;
BEGIN
  IF old.status IS DISTINCT FROM 'accepted' AND new.status = 'accepted' THEN
    SELECT mr.requester_id, mr.title
    INTO req_owner, req_title
    FROM public.material_requests mr
    WHERE mr.id = new.request_id;

    IF req_owner IS NOT NULL AND new.responder_id <> req_owner THEN
      INSERT INTO public.notifications (user_id, actor_id, type, title, body, link_path)
      VALUES (
        new.responder_id,
        req_owner,
        'request_fulfilled',
        'Your contribution fulfilled a peer request',
        coalesce(req_title, 'A material request') || ' was marked fulfilled.',
        '/dashboard/requests'
      );
    END IF;
  END IF;

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS request_responses_notify_accepted ON public.request_responses;
CREATE TRIGGER request_responses_notify_accepted
AFTER UPDATE ON public.request_responses
FOR EACH ROW
EXECUTE FUNCTION private.notify_on_request_accepted();

CREATE OR REPLACE FUNCTION public.accept_request_response(target_response_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  caller_id uuid := (SELECT auth.uid());
  resp_record record;
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT rr.id, rr.request_id, rr.responder_id, rr.resource_id, mr.requester_id
  INTO resp_record
  FROM public.request_responses rr
  JOIN public.material_requests mr ON mr.id = rr.request_id
  WHERE rr.id = target_response_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request response not found.' USING ERRCODE = 'P0002';
  END IF;

  IF resp_record.requester_id <> caller_id AND NOT private.is_moderator_or_admin() THEN
    RAISE EXCEPTION 'Only the request author can accept a response.' USING ERRCODE = '42501';
  END IF;

  UPDATE public.request_responses
  SET status = 'accepted'
  WHERE id = target_response_id;

  UPDATE public.material_requests
  SET status = 'fulfilled',
      fulfilled_resource_id = coalesce(resp_record.resource_id, fulfilled_resource_id)
  WHERE id = resp_record.request_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.review_academic_entity_request(
  target_request_id uuid,
  decision text,
  notes text DEFAULT NULL::text
)
RETURNS public.academic_entity_requests
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  caller_id uuid := (SELECT auth.uid());
  updated_row public.academic_entity_requests;
BEGIN
  IF caller_id IS NULL OR NOT private.is_moderator_or_admin() THEN
    RAISE EXCEPTION 'Only authorized moderators can review academic entity requests.'
      USING ERRCODE = '42501';
  END IF;

  IF decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be approved or rejected.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.academic_entity_requests
  SET status = decision,
      reviewed_by = caller_id,
      review_notes = nullif(trim(coalesce(notes, '')), ''),
      reviewed_at = now()
  WHERE id = target_request_id
    AND status = 'pending'
  RETURNING * INTO updated_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending academic entity request not found.' USING ERRCODE = 'P0002';
  END IF;

  RETURN updated_row;
END;
$$;

-- Restrict download-count SECURITY DEFINER RPC to authenticated sessions only
REVOKE ALL ON FUNCTION public.increment_resource_download(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_resource_download(uuid) TO authenticated;

-- ============================================================================
-- 5. Input Validation Constraints & Report Spam Prevention
-- ============================================================================
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_full_name_length_check,
  ADD CONSTRAINT profiles_full_name_length_check
    CHECK (char_length(trim(full_name)) BETWEEN 1 AND 120),
  DROP CONSTRAINT IF EXISTS profiles_bio_length_check,
  ADD CONSTRAINT profiles_bio_length_check
    CHECK (bio IS NULL OR char_length(bio) <= 500),
  DROP CONSTRAINT IF EXISTS profiles_avatar_url_https_check,
  ADD CONSTRAINT profiles_avatar_url_https_check
    CHECK (avatar_url IS NULL OR avatar_url ~* '^https://');

ALTER TABLE public.resources
  DROP CONSTRAINT IF EXISTS resources_title_length_check,
  ADD CONSTRAINT resources_title_length_check
    CHECK (char_length(trim(title)) BETWEEN 3 AND 200),
  DROP CONSTRAINT IF EXISTS resources_description_length_check,
  ADD CONSTRAINT resources_description_length_check
    CHECK (description IS NULL OR char_length(description) <= 4000),
  DROP CONSTRAINT IF EXISTS resources_academic_year_length_check,
  ADD CONSTRAINT resources_academic_year_length_check
    CHECK (academic_year IS NULL OR char_length(academic_year) <= 32);

ALTER TABLE public.resource_files
  DROP CONSTRAINT IF EXISTS resource_files_bucket_check,
  ADD CONSTRAINT resource_files_bucket_check
    CHECK (storage_bucket = 'study-materials'),
  DROP CONSTRAINT IF EXISTS resource_files_size_cap_check,
  ADD CONSTRAINT resource_files_size_cap_check
    CHECK (file_size_bytes BETWEEN 1 AND 26214400),
  DROP CONSTRAINT IF EXISTS resource_files_mime_type_check,
  ADD CONSTRAINT resource_files_mime_type_check
    CHECK (
      mime_type = ANY (
        ARRAY[
          'application/pdf',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'image/png',
          'image/jpeg'
        ]
      )
    ),
  DROP CONSTRAINT IF EXISTS resource_files_path_traversal_check,
  ADD CONSTRAINT resource_files_path_traversal_check
    CHECK (file_path NOT LIKE '%..%');

ALTER TABLE public.material_requests
  DROP CONSTRAINT IF EXISTS material_requests_title_length_check,
  ADD CONSTRAINT material_requests_title_length_check
    CHECK (char_length(trim(title)) BETWEEN 3 AND 200),
  DROP CONSTRAINT IF EXISTS material_requests_details_length_check,
  ADD CONSTRAINT material_requests_details_length_check
    CHECK (details IS NULL OR char_length(details) <= 2000);

ALTER TABLE public.request_responses
  DROP CONSTRAINT IF EXISTS request_responses_message_length_check,
  ADD CONSTRAINT request_responses_message_length_check
    CHECK (message IS NULL OR char_length(message) <= 2000);

ALTER TABLE public.reports
  DROP CONSTRAINT IF EXISTS reports_reason_length_check,
  ADD CONSTRAINT reports_reason_length_check
    CHECK (char_length(trim(reason)) BETWEEN 4 AND 300),
  DROP CONSTRAINT IF EXISTS reports_details_length_check,
  ADD CONSTRAINT reports_details_length_check
    CHECK (details IS NULL OR char_length(details) <= 2000);

CREATE UNIQUE INDEX IF NOT EXISTS reports_pending_resource_reporter_uidx
  ON public.reports (resource_id, reporter_id)
  WHERE status = 'pending'::public.report_status;

ALTER TABLE public.academic_entity_requests
  DROP CONSTRAINT IF EXISTS academic_entity_requests_reason_length_check,
  ADD CONSTRAINT academic_entity_requests_reason_length_check
    CHECK (reason IS NULL OR char_length(reason) <= 1000),
  DROP CONSTRAINT IF EXISTS academic_entity_requests_payload_size_check,
  ADD CONSTRAINT academic_entity_requests_payload_size_check
    CHECK (pg_column_size(proposed_data) <= 4096);

ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_safe_link_path_check,
  ADD CONSTRAINT notifications_safe_link_path_check
    CHECK (link_path IS NULL OR (link_path LIKE '/%' AND link_path NOT LIKE '//%'));
