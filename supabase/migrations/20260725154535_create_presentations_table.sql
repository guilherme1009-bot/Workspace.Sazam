/*
# Create presentations table for Sazam Slides

1. Purpose
   New "Sazam Slides" module — a native presentation editor inside the
   Workspace. Each user owns their presentations and can only access their
   own. The whole presentation (theme, template, slides array) is stored as
   a single JSONB document, mirroring the spreadsheets module design.

2. New Tables
   - `presentations`
     - `id`            (uuid, primary key)
     - `user_id`       (uuid, not null, defaults to auth.uid(), owner)
     - `name`          (text, not null, display name of the presentation)
     - `data`          (jsonb, full presentation document: theme id,
                        template id, and an ordered slides array where each
                        slide has id, layout, title, body, and optional image)
     - `created_at`    (timestamptz, default now())
     - `updated_at`    (timestamptz, default now(), auto-updated via trigger)

3. Security (RLS)
   - Enable RLS on `presentations`.
   - 4 owner-scoped policies (select/insert/update/delete), TO authenticated.
   - user_id defaults to auth.uid() so inserts that omit it still satisfy
     the WITH CHECK policy.

4. Indexes
   - `presentations_user_id_idx` on `user_id`.

5. Notes
   - `data` stores: { theme, template, slides: [{ id, layout, title,
     body, image }] }. Storing the full document as one JSONB value keeps
     slide reordering, theme changes, and AI regeneration as a single row
     update, and supports future fields (transitions, notes) without schema
     changes.
*/

CREATE TABLE IF NOT EXISTS presentations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE presentations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_presentations" ON presentations;
CREATE POLICY "select_own_presentations" ON presentations FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_presentations" ON presentations;
CREATE POLICY "insert_own_presentations" ON presentations FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_presentations" ON presentations;
CREATE POLICY "update_own_presentations" ON presentations FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_presentations" ON presentations;
CREATE POLICY "delete_own_presentations" ON presentations FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS presentations_user_id_idx ON presentations(user_id);

CREATE OR REPLACE FUNCTION set_presentation_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS presentations_updated_at ON presentations;
CREATE TRIGGER presentations_updated_at
  BEFORE UPDATE ON presentations
  FOR EACH ROW
  EXECUTE FUNCTION set_presentation_updated_at();