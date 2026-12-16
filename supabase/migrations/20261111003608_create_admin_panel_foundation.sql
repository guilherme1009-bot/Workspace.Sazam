/*
# Admin panel foundation (ADM)

1. Plain-English summary
- Adds a separate list of administrator accounts. Being an admin is decided only by this list on the server, never by a field a user can edit.
- Adds an audit log that records every administrative action (who, when, what).
- Adds protected server functions for the admin dashboard, user list, blocking/unblocking, and session revocation. Each one checks the caller is an admin before doing anything.
- Adds a flag that forces the first admin to change the initial password.

2. New tables
- admin_users: one row per administrator (user_id, must_change_password, created_at).
- admin_audit_log: one row per administrative action (admin_id, action, target_user_id, details, created_at). Contains no IP addresses.

3. Security
- Both tables have row level security enabled and every privilege is revoked from anon and authenticated.
- Administrators can read only their own admin_users row, so the app can check their role.
- No client can insert, update or delete admin rows or audit rows. Only the functions below write them.
- Every admin function calls require_admin() first, which uses auth.uid() (the signed-in session), never a value sent by the browser.
- EXECUTE is revoked from PUBLIC and anon on every function; only authenticated can call the admin ones.

4. Notes
- No accounts or passwords are stored in this migration. The first admin account is provisioned separately on the server.
- Blocking uses the built-in ban field on the auth user, so a blocked user cannot sign in or refresh their session.
*/

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  must_change_password boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_users FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_users TO authenticated;

DROP POLICY IF EXISTS "select_own_admin_row" ON public.admin_users;
CREATE POLICY "select_own_admin_row" ON public.admin_users FOR SELECT
TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_user_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_log_created_at_idx ON public.admin_audit_log (created_at DESC);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_audit_log FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.require_admin()
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = v_uid) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  RETURN v_uid;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.require_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.require_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid());
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.log_admin_action(p_action text, p_target uuid, p_details jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.admin_audit_log (admin_id, action, target_user_id, details)
  VALUES (auth.uid(), p_action, p_target, coalesce(p_details, '{}'::jsonb));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.log_admin_action(text, uuid, jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_complete_password_change()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin uuid := public.require_admin();
BEGIN
  UPDATE public.admin_users SET must_change_password = false WHERE user_id = v_admin;
  PERFORM public.log_admin_action('admin_password_changed', v_admin, '{}'::jsonb);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_complete_password_change() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_complete_password_change() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_get_my_status()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.admin_users%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM public.admin_users WHERE user_id = auth.uid();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('is_admin', false, 'must_change_password', false);
  END IF;
  RETURN jsonb_build_object('is_admin', true, 'must_change_password', v_row.must_change_password);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_get_my_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_my_status() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin();

  RETURN jsonb_build_object(
    'total_users', (SELECT count(*) FROM auth.users),
    'active_users_30d', (SELECT count(*) FROM auth.users WHERE last_sign_in_at > now() - interval '30 days'),
    'new_users_7d', (SELECT count(*) FROM auth.users WHERE created_at > now() - interval '7 days'),
    'blocked_users', (SELECT count(*) FROM auth.users WHERE banned_until > now()),
    'active_sessions', (SELECT count(*) FROM auth.sessions WHERE not_after IS NULL OR not_after > now()),
    'files_count', (SELECT count(*) FROM public.files),
    'storage_bytes', (SELECT coalesce(sum(size), 0) FROM public.files),
    'recent_logins', (
      SELECT coalesce(jsonb_agg(r), '[]'::jsonb) FROM (
        SELECT u.email, u.last_sign_in_at
        FROM auth.users u
        WHERE u.last_sign_in_at IS NOT NULL
        ORDER BY u.last_sign_in_at DESC
        LIMIT 8
      ) r
    ),
    'recent_admin_actions', (
      SELECT coalesce(jsonb_agg(r), '[]'::jsonb) FROM (
        SELECT l.action, l.created_at, a.email AS admin_email
        FROM public.admin_audit_log l
        LEFT JOIN auth.users a ON a.id = l.admin_id
        ORDER BY l.created_at DESC
        LIMIT 8
      ) r
    )
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_dashboard_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_users(p_search text)
RETURNS TABLE (
  user_id uuid,
  email text,
  full_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  is_blocked boolean,
  is_admin_user boolean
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
    u.id,
    u.email::text,
    coalesce(p.full_name, '')::text,
    u.created_at,
    u.last_sign_in_at,
    (u.banned_until IS NOT NULL AND u.banned_until > now()),
    EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = u.id)
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.id = u.id
  WHERE p_search IS NULL
    OR p_search = ''
    OR u.email ILIKE '%' || p_search || '%'
    OR p.full_name ILIKE '%' || p_search || '%'
  ORDER BY u.created_at DESC
  LIMIT 200;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_list_users(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_user_blocked(p_user uuid, p_blocked boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin uuid := public.require_admin();
BEGIN
  IF p_user = v_admin THEN
    RAISE EXCEPTION 'Cannot block own account';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user) THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  IF p_blocked AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = p_user) THEN
    RAISE EXCEPTION 'Administrators cannot be blocked';
  END IF;

  UPDATE auth.users
  SET banned_until = CASE WHEN p_blocked THEN 'infinity'::timestamptz ELSE NULL END
  WHERE id = p_user;

  PERFORM public.log_admin_action(
    CASE WHEN p_blocked THEN 'user_blocked' ELSE 'user_unblocked' END,
    p_user,
    '{}'::jsonb
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_set_user_blocked(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_user_blocked(uuid, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_revoke_user_sessions(p_user uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin uuid := public.require_admin();
BEGIN
  IF p_user = v_admin THEN
    RAISE EXCEPTION 'Cannot revoke own sessions here';
  END IF;

  DELETE FROM auth.sessions WHERE user_id = p_user;
  PERFORM public.log_admin_action('user_sessions_revoked', p_user, '{}'::jsonb);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_revoke_user_sessions(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_revoke_user_sessions(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_activity_feed()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin();

  RETURN jsonb_build_object(
    'admin_actions', (
      SELECT coalesce(jsonb_agg(r), '[]'::jsonb) FROM (
        SELECT l.action, l.created_at, a.email AS admin_email, t.email AS target_email
        FROM public.admin_audit_log l
        LEFT JOIN auth.users a ON a.id = l.admin_id
        LEFT JOIN auth.users t ON t.id = l.target_user_id
        ORDER BY l.created_at DESC
        LIMIT 100
      ) r
    ),
    'auth_events', (
      SELECT coalesce(jsonb_agg(r), '[]'::jsonb) FROM (
        SELECT e.payload->>'action' AS action, e.created_at
        FROM auth.audit_log_entries e
        WHERE e.payload->>'action' IN ('login', 'logout', 'user_signedup', 'user_modified', 'user_recovery_requested', 'token_refreshed', 'login_failure', 'user_updated_password')
        ORDER BY e.created_at DESC
        LIMIT 100
      ) r
    )
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_activity_feed() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_activity_feed() TO authenticated;
