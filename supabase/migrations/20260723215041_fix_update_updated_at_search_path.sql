/*
# Fix mutable search_path on update_updated_at function

1. Security Changes
- Recreate `public.update_updated_at()` with an explicit, immutable `search_path`
  (`SET search_path = pg_catalog, public`) so it is no longer flagged as
  "role mutable search path" by Supabase security lints.
- The function body is unchanged: it sets `NEW.updated_at = now()` and returns `NEW`.
- The existing trigger `trg_documents_updated_at` on `documents` keeps working
  because `CREATE OR REPLACE FUNCTION` preserves the function's OID and
  therefore all dependent triggers.

2. Why
- Supabase (and pgSecMgr) lints flag functions whose `search_path` can be
  changed at runtime by the caller as a search-path injection risk. Pinning the
  `search_path` at function-creation time closes that vector.
*/

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
