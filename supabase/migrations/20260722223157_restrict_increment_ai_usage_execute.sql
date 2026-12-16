/*
# Restrict increment_ai_usage to service role only

## Purpose
The `increment_ai_usage` SECURITY DEFINER function was callable by `anon` and
`authenticated` roles via the PostgREST API (`/rest/v1/rpc/increment_ai_usage`).
This allowed any user (or unauthenticated caller) to manipulate AI usage counters
for arbitrary user IDs. The function is only intended to be called by the edge
function using the service role key, which bypasses these grants.

## Changes
- Revoke EXECUTE on `increment_ai_usage` from `PUBLIC`, `anon`, and `authenticated`.
- No grants are added — the service role inherently bypasses these restrictions.

## Security
- After this migration, only the service role (and superusers) can execute the
  function. Frontend/anon-key clients can no longer call it.
*/

REVOKE EXECUTE ON FUNCTION increment_ai_usage(uuid, date) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION increment_ai_usage(uuid, date) FROM anon;
REVOKE EXECUTE ON FUNCTION increment_ai_usage(uuid, date) FROM authenticated;
