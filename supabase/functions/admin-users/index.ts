import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function randomPassword(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const { data: adminId, error: adminError } = await callerClient.rpc("require_admin");
    if (adminError || !adminId) return json({ error: "forbidden" }, 403);

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const anon = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });

    const audit = async (action: string, targetId: string | null, details: Record<string, unknown> = {}) => {
      const { error } = await admin.from("admin_audit_log").insert({
        admin_id: adminId,
        action,
        target_user_id: targetId,
        details,
      });
      if (error) throw error;
    };

    const body = await req.json().catch(() => null);
    const action = body?.action;

    if (action === "create_user") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: "invalid_email" }, 400);

      const { data, error } = await admin.auth.admin.createUser({
        email,
        password: randomPassword(),
        email_confirm: true,
      });
      if (error || !data.user) return json({ error: "create_failed" }, 409);

      await anon.auth.resetPasswordForEmail(email);
      await audit("user_created", data.user.id);
      return json({ ok: true, user_id: data.user.id });
    }

    if (action === "reset_password") {
      const userId = typeof body.user_id === "string" ? body.user_id : "";
      const { data, error } = await admin.auth.admin.getUserById(userId);
      if (error || !data.user?.email) return json({ error: "user_not_found" }, 404);

      await anon.auth.resetPasswordForEmail(data.user.email);
      await audit("password_reset_requested", userId);
      return json({ ok: true });
    }

    if (action === "approve_password_reset") {
      const requestId = typeof body.request_id === "string" ? body.request_id : "";
      const { data: row, error: rowError } = await admin
        .from("password_reset_requests")
        .select("user_id, email, status")
        .eq("id", requestId)
        .maybeSingle();
      if (rowError || !row || row.status !== "pending") return json({ error: "request_not_pending" }, 404);

      const { error: mailError } = await anon.auth.resetPasswordForEmail(row.email);
      if (mailError) return json({ error: "email_failed" }, 500);

      const { error: updateError } = await admin
        .from("password_reset_requests")
        .update({ status: "approved", resolved_at: new Date().toISOString(), resolved_by: adminId })
        .eq("id", requestId);
      if (updateError) throw updateError;

      await audit("password_reset_approved", row.user_id, { request_id: requestId });
      return json({ ok: true });
    }

    if (action === "delete_user") {
      const userId = typeof body.user_id === "string" ? body.user_id : "";
      const confirmEmail = typeof body.confirm_email === "string" ? body.confirm_email.trim().toLowerCase() : "";

      if (userId === adminId) return json({ error: "self_delete" }, 400);

      const { data, error } = await admin.auth.admin.getUserById(userId);
      if (error || !data.user?.email) return json({ error: "user_not_found" }, 404);
      if (data.user.email.toLowerCase() !== confirmEmail) return json({ error: "confirmation_mismatch" }, 400);

      const { data: isAdminRow } = await admin.from("admin_users").select("user_id").eq("user_id", userId).maybeSingle();
      if (isAdminRow) return json({ error: "admin_account" }, 400);

      const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
      if (deleteError) return json({ error: "delete_failed" }, 500);

      await audit("user_deleted", userId);
      return json({ ok: true });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (cause) {
    console.error("admin-users failed", cause);
    return json({ error: "internal" }, 500);
  }
});
