import { supabase } from "@/lib/supabase";

export interface AdminStatus {
  is_admin: boolean;
  must_change_password: boolean;
}

export interface AdminStats {
  total_users: number;
  active_users_30d: number;
  new_users_7d: number;
  blocked_users: number;
  active_sessions: number;
  files_count: number;
  storage_bytes: number;
  recent_logins: { email: string; last_sign_in_at: string }[];
  recent_admin_actions: { action: string; created_at: string; admin_email: string | null }[];
}

export interface AdminUser {
  user_id: string;
  email: string;
  full_name: string;
  created_at: string;
  last_sign_in_at: string | null;
  is_blocked: boolean;
  is_admin_user: boolean;
}

export interface AdminActivityFeed {
  admin_actions: { action: string; created_at: string; admin_email: string | null; target_email: string | null }[];
  auth_events: { action: string; created_at: string }[];
}

async function callAdminRpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args ?? {});
  if (error) {
    console.error(`Admin request ${fn} failed:`, error.message);
    throw new Error("admin-request-failed");
  }
  return data as T;
}

export function getAdminStatus() {
  return callAdminRpc<AdminStatus>("admin_get_my_status");
}

export function getDashboardStats() {
  return callAdminRpc<AdminStats>("admin_dashboard_stats");
}

export function listAdminUsers(search: string) {
  return callAdminRpc<AdminUser[]>("admin_list_users", { p_search: search });
}

export function setUserBlocked(userId: string, blocked: boolean) {
  return callAdminRpc<null>("admin_set_user_blocked", { p_user: userId, p_blocked: blocked });
}

export function revokeUserSessions(userId: string) {
  return callAdminRpc<null>("admin_revoke_user_sessions", { p_user: userId });
}

export function completeAdminPasswordChange() {
  return callAdminRpc<null>("admin_complete_password_change");
}

export function getActivityFeed() {
  return callAdminRpc<AdminActivityFeed>("admin_activity_feed");
}

export interface AdminFile {
  id: string;
  name: string;
  type: string;
  size: number;
  folder: string;
  created_at: string;
  owner_id: string | null;
  owner_email: string | null;
}

export function listAdminFiles(search: string) {
  return callAdminRpc<AdminFile[]>("admin_list_files", { p_search: search });
}

export function updateUserName(userId: string, fullName: string) {
  return callAdminRpc<null>("admin_update_user_name", { p_user: userId, p_full_name: fullName });
}

export function deleteAdminFile(fileId: string, reason: string) {
  return callAdminRpc<null>("admin_delete_file", { p_file: fileId, p_reason: reason });
}

export interface PasswordRequest {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  created_at: string;
}

export function listPasswordRequests() {
  return callAdminRpc<PasswordRequest[]>("admin_list_password_requests");
}

export function denyPasswordRequest(requestId: string) {
  return callAdminRpc<null>("admin_deny_password_request", { p_request: requestId });
}

async function invokeAdminUsers(body: Record<string, unknown>): Promise<void> {
  const { data, error } = await supabase.functions.invoke<{ ok?: boolean; error?: string }>("admin-users", { body });
  if (error || !data?.ok) {
    console.error("Admin users function failed:", error?.message ?? data?.error);
    throw new Error("admin-request-failed");
  }
}

export function createAdminUser(email: string) {
  return invokeAdminUsers({ action: "create_user", email });
}

export function sendUserPasswordReset(userId: string) {
  return invokeAdminUsers({ action: "reset_password", user_id: userId });
}

export function deleteAdminUser(userId: string, confirmEmail: string) {
  return invokeAdminUsers({ action: "delete_user", user_id: userId, confirm_email: confirmEmail });
}

export function approvePasswordRequest(requestId: string) {
  return invokeAdminUsers({ action: "approve_password_reset", request_id: requestId });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(1)} ${units[unit]}`;
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return "Nunca";
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
