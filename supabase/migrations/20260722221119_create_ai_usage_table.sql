/*
# Create ai_usage table for per-user rate limiting

## Purpose
Sazam Workspace uses the Google Gemini API on the Free Tier, which has strict
quota limits. To prevent a single user from exhausting the shared free quota,
the edge function tracks each authenticated user's AI requests per day in this
table and enforces a per-user daily limit before calling the Gemini API.

1. New Tables
- `ai_usage`
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users, the user who made the request)
  - `request_date` (date, the calendar day of the request — used for daily reset)
  - `request_count` (integer, number of requests made that day by that user)
  - `model_used` (text, which Gemini model handled the request)
  - `created_at` (timestamptz, row creation time)
  - `updated_at` (timestamptz, last update time)

2. Security
- Enable RLS on `ai_usage`.
- Users can only read their own usage records.
- Inserts are done via the service role key from the edge function (bypasses RLS),
  but we still add an authenticated SELECT policy so users can view their own
  remaining quota in the frontend if desired.

3. Notes
- The edge function uses the service role key to insert/update usage, which
  bypasses RLS. The SELECT policy is for frontend display purposes.
- `user_id` defaults to `auth.uid()` so frontend inserts (if ever needed) work.
- A unique constraint on (user_id, request_date) ensures one row per user per day.
*/

CREATE TABLE IF NOT EXISTS ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  request_date date NOT NULL DEFAULT CURRENT_DATE,
  request_count integer NOT NULL DEFAULT 0,
  model_used text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- One row per user per day
CREATE UNIQUE INDEX IF NOT EXISTS ai_usage_user_date_unique
  ON ai_usage (user_id, request_date);

ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_ai_usage" ON ai_usage;
CREATE POLICY "select_own_ai_usage"
  ON ai_usage FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
