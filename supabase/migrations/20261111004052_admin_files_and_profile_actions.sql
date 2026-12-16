/*
# Admin file management and profile editing

1. Plain-English summary
- Administrators can list files as metadata only: name, type, size, folder, upload date and owner. The private file link is never returned.
- Administrators can update a user's display name, which is the only profile field edited from the admin panel.
- Administrators can remove a file record, but only with a written reason of at least 10 characters. Every removal is logged.

2. New functions
- admin_list_files(p_search text): file metadata for administrators, limit 200.
- admin_update_user_name(p_user uuid, p_full_name text): updates the profile name and logs the action.
- admin_delete_file(p_file uuid, p_reason text): removes the file record and logs the reason.

3. Security
- Every function calls require_admin() first, using the signed-in session.
- EXECUTE is revoked from PUBLIC and anon; only authenticated can call them.
- No new tables and no changes to existing data.

4. Notes
- The file record stores no link, so the list cannot be used to open private content.
- Deleting a file record does not change the owner's other data.
*/

CREATE OR REPLACE FUNCTION public.admin_list_files(p_search text)
RETURNS TABLE (
  id uuid,
  name text,
  type text,
  size bigint,
  folder text,
  created_at timestamptz,
  owner_id uuid,
  owner_email text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin();

  RETURN QUERY
  SELECT
    f.id,
    f.name::text,
    f.type::text,
    f.size,
    f.folder::text,
    f.created_at,
    f.user_id,
    u.email::text
  FROM public.files f
  LEFT JOIN auth.users u ON u.id = f.user_id
  WHERE p_search IS NULL
    OR p_search = ''
    OR f.name ILIKE '%' || p_search || '%'
    OR u.email ILIKE '%' || p_search || '%'
  ORDER BY f.created_at DESC
  LIMIT 200;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_list_files(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_files(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_update_user_name(p_user uuid, p_full_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin uuid := public.require_admin();
  v_name text := btrim(coalesce(p_full_name, ''));
BEGIN
  IF length(v_name) > 120 THEN
    RAISE EXCEPTION 'Name too long';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user) THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  INSERT INTO public.profiles (id, full_name)
  VALUES (p_user, v_name)
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, updated_at = now();

  PERFORM public.log_admin_action('user_name_updated', p_user, jsonb_build_object('full_name', v_name));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_update_user_name(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_user_name(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_file(p_file uuid, p_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin uuid := public.require_admin();
  v_owner uuid;
  v_reason text := btrim(coalesce(p_reason, ''));
BEGIN
  IF length(v_reason) < 10 OR length(v_reason) > 300 THEN
    RAISE EXCEPTION 'Reason must have between 10 and 300 characters';
  END IF;

  SELECT f.user_id INTO v_owner FROM public.files f WHERE f.id = p_file;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'File not found';
  END IF;

  DELETE FROM public.files WHERE id = p_file;

  PERFORM public.log_admin_action(
    'file_record_deleted',
    v_owner,
    jsonb_build_object('file_id', p_file, 'reason', v_reason)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_delete_file(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_file(uuid, text) TO authenticated;
