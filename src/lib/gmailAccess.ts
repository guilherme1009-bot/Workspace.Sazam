import { supabase } from "@/lib/supabase";

export type GmailAccessStatus = "none" | "pending" | "authorized" | "denied";

export interface GmailAccessRequest {
  id: string;
  status: "pending" | "authorized" | "denied";
  created_at: string;
  resolved_at: string | null;
}

export async function getMyGmailAccess(): Promise<GmailAccessRequest | null> {
  const { data, error } = await supabase.rpc("gmail_my_access_request");
  if (error) {
    console.error("gmail_my_access_request failed:", error.message);
    throw new Error("gmail-access-request-failed");
  }
  return (data as GmailAccessRequest[])[0] ?? null;
}

export async function requestGmailAccess(): Promise<void> {
  const { error } = await supabase.rpc("gmail_request_access");
  if (error) {
    console.error("gmail_request_access failed:", error.message);
    if (error.message.includes("already") || error.code === "23505" || error.code === "23P01") {
      throw new Error("duplicate");
    }
    throw new Error("gmail-access-request-failed");
  }
}

export async function cancelMyGmailRequest(): Promise<void> {
  const { error } = await supabase.rpc("gmail_cancel_my_request");
  if (error) {
    console.error("gmail_cancel_my_request failed:", error.message);
    throw new Error("gmail-access-request-failed");
  }
}

export interface AdminGmailRequest {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  status: "pending" | "authorized" | "denied";
  created_at: string;
  resolved_at: string | null;
}

export function listAdminGmailRequests(status: "all" | "pending" | "authorized" | "denied") {
  const call = async (): Promise<AdminGmailRequest[]> => {
    const { data, error } = await supabase.rpc("admin_list_gmail_requests", { p_status: status });
    if (error) {
      console.error("admin_list_gmail_requests failed:", error.message);
      throw new Error("admin-request-failed");
    }
    return data as AdminGmailRequest[];
  };
  return call;
}

export async function setGmailRequestStatus(requestId: string, status: "authorized" | "denied") {
  const { error } = await supabase.rpc("admin_set_gmail_request_status", {
    p_request: requestId,
    p_status: status,
  });
  if (error) {
    console.error("admin_set_gmail_request_status failed:", error.message);
    throw new Error("admin-request-failed");
  }
}
