/*
# Fix mutable search_path on set_presentation_updated_at

1. Purpose
   The trigger function `public.set_presentation_updated_at` (created in the
   Sazam Slides migration) was created without a fixed `search_path`, which
   Supabase flags as a security risk (search_path injection). This migration
   recreates the function with an explicit, immutable `search_path` so it
   always resolves in the same schema regardless of the caller's environment.

2. Changes
   - `DROP FUNCTION ... CASCADE` removes the function and its dependent trigger.
   - Recreate the function with `SET search_path = pg_catalog, public` and
     `SECURITY INVOKER` (default), so it runs with the caller's privileges and
     a locked-down search path.
   - Recreate the `presentations_updated_at` trigger on `presentations`.

3. Security
   - No RLS or policy changes.
   - No data changes; the trigger only sets `updated_at := now()` on UPDATE.
*/

DROP FUNCTION IF EXISTS public.set_presentation_updated_at() CASCADE;

CREATE FUNCTION public.set_presentation_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS presentations_updated_at ON public.presentations;
CREATE TRIGGER presentations_updated_at
  BEFORE UPDATE ON public.presentations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_presentation_updated_at();