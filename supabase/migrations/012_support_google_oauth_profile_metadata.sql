-- Migration 012: Support Google OAuth user metadata claims in handle_new_user()
-- Extracts Google OIDC `name`, `given_name`/`family_name`, and `picture` claims
-- whenever `full_name` or `avatar_url` are not directly populated.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  derived_name text;
  derived_avatar text;
BEGIN
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(
      trim(
        concat_ws(
          ' ',
          nullif(trim(new.raw_user_meta_data ->> 'given_name'), ''),
          nullif(trim(new.raw_user_meta_data ->> 'family_name'), '')
        )
      ),
      ''
    ),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Student'
  );

  derived_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), '')
  );

  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    new.id,
    derived_name,
    derived_avatar
  )
  ON CONFLICT (id) DO UPDATE
    SET avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url);

  RETURN new;
END;
$$;
