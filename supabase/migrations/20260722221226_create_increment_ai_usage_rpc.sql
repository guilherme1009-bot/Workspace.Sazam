/*
# Create increment_ai_usage RPC function

## Purpose
The ai-chat edge function uses an upsert to track per-user daily AI usage.
When the row already exists (user has already used the AI today), the upsert
needs to increment the count rather than reset it. This RPC function atomically
increments the request_count for a given user and date, or creates the row if
it doesn't exist yet.

1. New Functions
- `increment_ai_usage(p_user_id uuid, p_date date)`
  - If a row exists for (p_user_id, p_date), increments request_count by 1
    and updates updated_at.
  - If no row exists, inserts a new row with request_count = 1.
  - Returns the new request_count.

2. Security
- This function is called with the service role key from the edge function,
  which bypasses RLS. No RLS policy is needed on the function itself.
- SECURITY DEFINER is used so the function runs with the owner's privileges
  (the migration role), allowing it to modify ai_usage regardless of RLS.

3. Notes
- The function is idempotent and safe to call concurrently.
- Uses INSERT ... ON CONFLICT for atomic upsert.
*/

CREATE OR REPLACE FUNCTION increment_ai_usage(p_user_id uuid, p_date date)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  INSERT INTO ai_usage (user_id, request_date, request_count, model_used, updated_at)
  VALUES (p_user_id, p_date, 1, NULL, now())
  ON CONFLICT (user_id, request_date)
  DO UPDATE
    SET request_count = ai_usage.request_count + 1,
        updated_at = now()
  RETURNING request_count INTO v_count;

  RETURN v_count;
END;
$$;
