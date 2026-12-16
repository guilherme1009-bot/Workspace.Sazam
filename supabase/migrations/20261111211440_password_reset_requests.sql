/*
# Password reset requests approved by an administrator

1. Plain-English summary
- A visitor who forgot their password can ask for a reset. The request is stored only if the e-mail belongs to an account.
- Each account can have one pending request at a time.
- An administrator sees pending requests and either approves (the user then receives the reset e-mail) or denies them.

2. New table
- password_reset_requests: one row per request, with status pending, approved or denied.
- RLS is enabled with no policies and no grants, so only the functions below can touch it.

3. New functions
- request_password_reset(p_email): callable by anonymous visitors; always returns nothing, so it does not reveal which e-mails exist.
- admin_list_password_requests(): pending requests for administrators.
- admin_deny_password_request(p_request): denies a pending request and logs it. Approval runs through the admin-users function, which sends the e-mail.
*/

CREATE TABLE IF NOT EXISTS public.password_reset_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS password_reset_one_pending_per_user
  ON public.password_reset_requests (user_id) WHERE status = 'pending';

ALTER TABLE public.password_reset_requests ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.request_password_reset(p_email text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_user uuid;
BEGIN
  IF length(v_email) < 3 OR length(v_email) > 254 OR position('@' IN v_email) = 0 THEN
    RETURN;
  END IF;

  SELECT u.id INTO v_user FROM auth.users u WHERE lower(u.email) = v_email LIMIT 1;
  IF v_user IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.password_reset_requests (user_id, email)
  VALUES (v_user, v_email)
  ON CONFLICT DO NOTHING;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.request_password_reset(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_password_reset(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_password_requests()
RETURNS TABLE (
  id uuid,
  user_id uuid,
  email text,
  full_name text,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin();

  RETURN QUERY
  SELECT r.id, r.user_id, r.email::text, coalesce(p.full_name, '')::text, r.created_at
  FROM public.password_reset_requests r
  LEFT JOIN public.profiles p ON p.id = r.user_id
  WHERE r.status = 'pending'
  ORDER BY r.created_at ASC
  LIMIT 200;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_list_password_requests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_password_requests() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_deny_password_request(p_request uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin uuid := public.require_admin();
  v_user uuid;
BEGIN
  UPDATE public.password_reset_requests
  SET status = 'denied', resolved_at = now(), resolved_by = v_admin
  WHERE id = p_request AND status = 'pending'
  RETURNING user_id INTO v_user;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not pending';
  END IF;

  PERFORM public.log_admin_action('password_reset_denied', v_user, jsonb_build_object('request_id', p_request));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_deny_password_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_deny_password_request(uuid) TO authenticated;
