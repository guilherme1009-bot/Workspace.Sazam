/*
# Fix security issues on database functions

## Changes
1. `update_modified_column()` — search_path was role-mutable (no `SET search_path`).
   Recreated with a locked `SET search_path = public` so a hostile role cannot
   hijack schema resolution by prepending a malicious schema to search_path.
2. `handle_new_user()` — SECURITY DEFINER trigger function was executable by
   `anon`, `authenticated`, and `PUBLIC` via the REST RPC endpoint
   (/rest/v1/rpc/handle_new_user). A trigger function should never be callable
   by clients; it only needs to run when the database fires the trigger.
   Revoked EXECUTE from `anon`, `authenticated`, and `PUBLIC`. The trigger
   itself continues to work because trigger invocation is internal to the
   database and does not depend on per-role EXECUTE grants.

## Security
- No data is modified or deleted.
- No tables, columns, or policies are changed.
- Only function definitions and EXECUTE grants are affected.
*/

-- ============================================================
-- 1. Lock search_path on update_modified_column
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_modified_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================
-- 2. Revoke EXECUTE on handle_new_user from client roles
--    (it is a trigger function, not a client-callable RPC)
-- ============================================================
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;