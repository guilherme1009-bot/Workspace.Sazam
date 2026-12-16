/*
# Create spreadsheets table for Planilhas Sazam

1. Purpose
   Native spreadsheet module ("Planilhas Sazam") replacing the previous Google
   Sheets integration. Each user owns their spreadsheets and can only access
   their own. Cell data is stored as a JSONB matrix.

2. New Tables
   - `spreadsheets`
     - `id`            (uuid, primary key)
     - `user_id`       (uuid, not null, defaults to auth.uid(), owner)
     - `name`          (text, not null, display name)
     - `data`          (jsonb, 2D array of cell values; rows of columns)
     - `created_at`    (timestamptz, default now())
     - `updated_at`    (timestamptz, default now(), auto-updated on row change)

3. Security (RLS)
   - Enable RLS on `spreadsheets`.
   - 4 owner-scoped policies (select/insert/update/delete), TO authenticated.
   - user_id defaults to auth.uid() so inserts that omit it still satisfy
     the WITH CHECK policy.

4. Indexes
   - `spreadsheets_user_id_idx` on `user_id`.

5. Notes
   - `data` stores a 2D JSON array (array of rows, each an array of cell
     string/number values). Designed to support future additions (formulas,
     charts, styling) without schema changes.
*/

CREATE TABLE IF NOT EXISTS spreadsheets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  data jsonb NOT NULL DEFAULT '[[]]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE spreadsheets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_spreadsheets" ON spreadsheets;
CREATE POLICY "select_own_spreadsheets" ON spreadsheets FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_spreadsheets" ON spreadsheets;
CREATE POLICY "insert_own_spreadsheets" ON spreadsheets FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_spreadsheets" ON spreadsheets;
CREATE POLICY "update_own_spreadsheets" ON spreadsheets FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_spreadsheets" ON spreadsheets;
CREATE POLICY "delete_own_spreadsheets" ON spreadsheets FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS spreadsheets_user_id_idx ON spreadsheets(user_id);

CREATE OR REPLACE FUNCTION set_spreadsheet_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS spreadsheets_updated_at ON spreadsheets;
CREATE TRIGGER spreadsheets_updated_at
  BEFORE UPDATE ON spreadsheets
  FOR EACH ROW
  EXECUTE FUNCTION set_spreadsheet_updated_at();
