/*
# Improve handle_new_user to populate profile from Google OAuth metadata

1. Changes
- Recreate `handle_new_user()` so it reads `full_name` and `avatar_url`
  from the new user's `raw_user_meta_data`, which Supabase Auth populates
  automatically when a user signs in via Google OAuth
  (`full_name`, `avatar_url`, `name`, `picture`).
- Falls back to `email` as the display name when no name metadata exists
  (e.g. email/password signups).
- Also captures `avatar_url` into the profile so the avatar shows in-app.
- Search path is locked to `public` (unchanged from before) for security.

2. Why
- Google OAuth sign-ins deliver the user's name and profile picture in
  `raw_user_meta_data`. The previous version only read `full_name`, leaving
  the avatar empty and falling back to an empty string for Google users who
  did not set a `full_name` (Google sends `name` instead).
*/

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO profiles (id, full_name, avatar_url, preferences)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name',
      split_part(NEW.email, '@', 1),
      ''
    ),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', ''),
    '{}'::jsonb
  )
  ON CONFLICT (id) DO UPDATE
  SET
    full_name = EXCLUDED.full_name,
    avatar_url = EXCLUDED.avatar_url;

  INSERT INTO settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;
