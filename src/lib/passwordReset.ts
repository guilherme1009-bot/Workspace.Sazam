import { supabase } from "@/lib/supabase";

export async function requestPasswordReset(email: string): Promise<boolean> {
  const { error } = await supabase.rpc("request_password_reset", { p_email: email });
  if (error) {
    console.error("Password reset request failed:", error.message);
    return false;
  }
  return true;
}

export async function setNewPassword(password: string): Promise<boolean> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("Password update failed:", error.message);
    return false;
  }
  return true;
}
