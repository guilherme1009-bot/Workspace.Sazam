/*
# Gmail access requests (temporary controlled access during testing)

1. Plain-English summary
- During the Sazam Workspace testing phase, connecting Gmail is controlled: a signed-in user can
  request access, and an administrator either authorizes or refuses the request from the admin panel.
- Authorizing here does NOT add the user to Google Cloud test users; the admin still does that
  manually in Google Cloud Console. This table only tracks the workspace-side approval.
- Each user can have at most one PENDING request. After a decision (authorized/denied) the user can
  ask again later; the history is preserved.

2. New table
- `gmail_access_requests`
  - `id` (uuid, primary key)
  - `user_id` (uuid, NOT NULL, references auth.users, ON DELETE CASCADE) - requesting user
  - `email` (text, NOT NULL) - authenticated account e-mail at request time
  - `status` (text, NOT NULL, 'pending' | 'authorized' | 'denied', default 'pending')
  - `created_at` (timestamptz, NOT NULL, default now())
  - `resolved_at` (timestamptz, NULL) - when the admin decided
  - `resolved_by` (uuid, NULL, references auth.users, ON DELETE SET NULL) - admin who decided
- Partial unique index `gmail_access_one_pending_per_user` on (user_id) WHERE status = 'pending'
  to enforce one pending request per user at the database level.

3. Security (RLS, grants, functions)
- RLS ENABLED on `gmail_access_requests` with NO policies and NO grants to anon/authenticated:
  the table itself is unreachable through the Data API. All access goes through SECURITY DEFINER
  functions that enforce authorization server-side:
  - `gmail_request_access()`: callable by any authenticated user. Inserts a pending request for
    their own account (user_id = auth.uid(), email taken from their auth user, NOT from input).
    Raises an error if there is already a pending request.
  - `gmail_my_access_request()`: returns the user's most recent request (status + date), or no rows.
  - `gmail_cancel_my_request()`: lets the user withdraw their own pending request.
  - `admin_list_gmail_requests(p_status)`: admin only. Lists requests filtered by status
    ('all', 'pending', 'authorized', 'denied') with the requester's name and e-mail.
  - `admin_set_gmail_request_status(p_request, p_status)`: admin only. Marks a pending request as
    'authorized' or 'denied' and logs the action via `log_admin_action`. Passing 'pending' raises
    an error.
- Every admin function calls `public.require_admin()`; every user function checks auth.uid().
- EXECUTE revoked from PUBLIC/anon on all functions, granted only to the intended role.
- If `log_admin_action` or `require_admin` do not exist yet (unexpected), function creation would
  fail loudly rather than silently weaken security.

4. Important notes
- Do NOT add policies or grants to the table directly; the functions are the only entry points.
- Status values are constrained by CHECK for defense in depth.
*/

CREATE TABLE IF NOT EXISTS public.gmail_access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'authorized', 'denied')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS gmail_access_one_pending_per_user
  ON public.gmail_access_requests (user_id) WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS gmail_access_status_created_idx
  ON public.gmail_access_requests (status, created_at DESC);

ALTER TABLE public.gmail_access_requests ENABLE ROW LEVEL SECURITY;

-- User-side: create a request for their own authenticated account.
CREATE OR REPLACE FUNCTION public.gmail_request_access()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_email text;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT lower(u.email) INTO v_email FROM auth.users u WHERE u.id = v_user;
  IF v_email IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO public.gmail_access_requests (user_id, email)
  VALUES (v_user, v_email);
END;
$$;

-- User-side: read their own latest request status.
CREATE OR REPLACE FUNCTION public.gmail_my_access_request()
RETURNS TABLE (
  id uuid,
  status text,
  created_at timestamptz,
  resolved_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.id, r.status::text, r.created_at, r.resolved_at
  FROM public.gmail_access_requests r
  WHERE r.user_id = auth.uid()
  ORDER BY r.created_at DESC
  LIMIT 1;
$$;

-- User-side: withdraw their own pending request.
CREATE OR REPLACE FUNCTION public.gmail_cancel_my_request()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM public.gmail_access_requests
  WHERE user_id = auth.uid() AND status = 'pending';
END;
$$;

-- Admin: list requests by status ('all' | 'pending' | 'authorized' | 'denied').
CREATE OR REPLACE FUNCTION public.admin_list_gmail_requests(p_status text DEFAULT 'all')
RETURNS TABLE (
  id uuid,
  user_id uuid,
  full_name text,
  email text,
  status text,
  created_at timestamptz,
  resolved_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin();

  RETURN QUERY
  SELECT r.id, r.user_id, coalesce(p.full_name, '')::text, r.email::text, r.status::text, r.created_at, r.resolved_at
  FROM public.gmail_access_requests r
  LEFT JOIN public.profiles p ON p.id = r.user_id
  WHERE
    CASE p_status
      WHEN 'pending' THEN r.status = 'pending'
      WHEN 'authorized' THEN r.status = 'authorized'
      WHEN 'denied' THEN r.status = 'denied'
      ELSE true
    END
  ORDER BY
    (CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END),
    r.created_at DESC
  LIMIT 500;
END;
$$;

-- Admin: decide a pending request ('authorized' | 'denied').
CREATE OR REPLACE FUNCTION public.admin_set_gmail_request_status(p_request uuid, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin uuid := public.require_admin();
  v_user uuid;
BEGIN
  IF p_status NOT IN ('authorized', 'denied') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  UPDATE public.gmail_access_requests
  SET status = p_status, resolved_at = now(), resolved_by = v_admin
  WHERE id = p_request AND status = 'pending'
  RETURNING user_id INTO v_user;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not pending';
  END IF;

  PERFORM public.log_admin_action(
    CASE WHEN p_status = 'authorized' THEN 'gmail_access_authorized' ELSE 'gmail_access_denied' END,
    v_user,
    jsonb_build_object('request_id', p_request)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.gmail_request_access() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gmail_request_access() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.gmail_my_access_request() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gmail_my_access_request() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.gmail_cancel_my_request() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gmail_cancel_my_request() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.admin_list_gmail_requests(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_gmail_requests(text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.admin_set_gmail_request_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_gmail_request_status(uuid, text) TO authenticated;
