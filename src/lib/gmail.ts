const GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1";

export const GMAIL_SCOPES = "https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/gmail.send";

export interface GmailMessage {
  id: string;
  threadId: string;
  from: string;
  fromEmail: string;
  subject: string;
  preview: string;
  body: string;
  htmlBody: string;
  date: string;
  snippet: string;
  unread: boolean;
  starred: boolean;
  important: boolean;
  hasAttachment: boolean;
  attachments: GmailAttachment[];
}

export interface GmailAttachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
}

interface RawMessageHeader {
  name: string;
  value: string;
}

interface RawMessagePart {
  partId: string;
  mimeType: string;
  filename: string;
  headers: RawMessageHeader[];
  body: { attachmentId?: string; size: number; data?: string };
  parts?: RawMessagePart[];
}

interface RawGmailMessage {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string;
  payload: {
    headers: RawMessageHeader[];
    mimeType: string;
    body?: { data?: string; size: number };
    parts?: RawMessagePart[];
  };
  internalDate: string;
}

interface RawMessageList {
  messages: { id: string; threadId: string }[] | null;
  nextPageToken?: string;
}

function getHeader(headers: RawMessageHeader[], name: string): string {
  const found = headers.find((h) => h.name.toLowerCase() === name.toLowerCase());
  return found?.value || "";
}

function extractEmail(address: string): string {
  const match = address.match(/<([^>]+)>/);
  return match ? match[1] : address.trim();
}

function extractName(address: string): string {
  const match = address.match(/^"?([^"<]+)"?\s*</);
  return match ? match[1].trim() : extractEmail(address).split("@")[0];
}

function decodeBase64Url(data: string): string {
  const base64 = data.replace(/-/g, "+").replace(/_/g, "/");
  const decoded = atob(base64);
  try {
    return new TextDecoder("utf-8").decode(Uint8Array.from(decoded, (c) => c.charCodeAt(0)));
  } catch {
    return decoded;
  }
}

function findBodyParts(parts: RawMessagePart[]): { text: string; html: string } {
  let text = "";
  let html = "";
  for (const part of parts) {
    if (part.mimeType === "text/plain" && part.body.data) {
      text = decodeBase64Url(part.body.data);
    } else if (part.mimeType === "text/html" && part.body.data) {
      html = decodeBase64Url(part.body.data);
    } else if (part.parts && part.parts.length > 0) {
      const nested = findBodyParts(part.parts);
      if (!text) text = nested.text;
      if (!html) html = nested.html;
    }
  }
  return { text, html };
}

function collectAttachments(parts: RawMessagePart[]): GmailAttachment[] {
  const attachments: GmailAttachment[] = [];
  for (const part of parts) {
    if (part.filename && part.body.attachmentId) {
      attachments.push({
        id: part.body.attachmentId,
        filename: part.filename,
        mimeType: part.mimeType,
        size: part.body.size,
      });
    }
    if (part.parts && part.parts.length > 0) {
      attachments.push(...collectAttachments(part.parts));
    }
  }
  return attachments;
}

function formatDate(internalDate: string): string {
  const date = new Date(parseInt(internalDate, 10));
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffH = diffMs / 3_600_000;
  const diffD = diffMs / 86_400_000;
  if (diffH < 1) return "Agora";
  if (diffH < 24) return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
  if (diffD < 2) return "Ontem";
  if (diffD < 7) return `${Math.floor(diffD)} dias`;
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

async function gmailFetch(url: string, accessToken: string, options: RequestInit = {}): Promise<Response> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const message = (err as { error?: { message?: string } }).error?.message || `Erro ${res.status}`;
    throw new Error(message);
  }
  return res;
}

function parseMessage(raw: RawGmailMessage): GmailMessage {
  const headers = raw.payload.headers;
  const fromHeader = getHeader(headers, "From");
  const subject = getHeader(headers, "Subject");
  const dateHeader = getHeader(headers, "Date");

  let textBody = "";
  let htmlBody = "";

  if (raw.payload.mimeType === "text/plain" && raw.payload.body?.data) {
    textBody = decodeBase64Url(raw.payload.body.data);
  } else if (raw.payload.mimeType === "text/html" && raw.payload.body?.data) {
    htmlBody = decodeBase64Url(raw.payload.body.data);
  } else if (raw.payload.parts) {
    const bodies = findBodyParts(raw.payload.parts);
    textBody = bodies.text;
    htmlBody = bodies.html;
  }

  let attachments: GmailAttachment[] = [];
  if (raw.payload.parts) {
    attachments = collectAttachments(raw.payload.parts);
  }

  return {
    id: raw.id,
    threadId: raw.threadId,
    from: extractName(fromHeader),
    fromEmail: extractEmail(fromHeader),
    subject: subject || "(Sem assunto)",
    preview: raw.snippet,
    body: textBody || htmlBody.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
    htmlBody,
    date: formatDate(raw.internalDate) || dateHeader,
    snippet: raw.snippet,
    unread: raw.labelIds?.includes("UNREAD") ?? false,
    starred: raw.labelIds?.includes("STARRED") ?? false,
    important: raw.labelIds?.includes("IMPORTANT") ?? false,
    hasAttachment: attachments.length > 0,
    attachments,
  };
}

export async function listMessages(
  accessToken: string,
  label: string = "INBOX",
  maxResults: number = 20,
  pageToken?: string
): Promise<{ messages: GmailMessage[]; nextPageToken: string | null }> {
  const params = new URLSearchParams({
    labelIds: label,
    maxResults: maxResults.toString(),
  });
  if (pageToken) params.set("pageToken", pageToken);

  const listRes = await gmailFetch(`${GMAIL_API_BASE}/users/me/messages?${params}`, accessToken);
  const listData = (await listRes.json()) as RawMessageList;
  if (!listData.messages) return { messages: [], nextPageToken: null };

  const messages = await Promise.all(
    listData.messages.map(async (msg) => {
      const res = await gmailFetch(
        `${GMAIL_API_BASE}/users/me/messages/${msg.id}?format=full`,
        accessToken
      );
      return parseMessage((await res.json()) as RawGmailMessage);
    })
  );

  return { messages, nextPageToken: listData.nextPageToken ?? null };
}

export async function sendMessage(
  accessToken: string,
  to: string,
  subject: string,
  body: string
): Promise<void> {
  const email = [
    `To: ${to}`,
    `Subject: ${subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "MIME-Version: 1.0",
    "",
    body,
  ].join("\r\n");

  const encoded = btoa(unescape(encodeURIComponent(email)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  await gmailFetch(`${GMAIL_API_BASE}/users/me/messages/send`, accessToken, {
    method: "POST",
    body: JSON.stringify({ raw: encoded }),
  });
}

export async function markAsRead(accessToken: string, messageId: string): Promise<void> {
  await gmailFetch(`${GMAIL_API_BASE}/users/me/messages/${messageId}/modify`, accessToken, {
    method: "POST",
    body: JSON.stringify({ removeLabelIds: ["UNREAD"] }),
  });
}

export async function toggleStar(accessToken: string, messageId: string, starred: boolean): Promise<void> {
  const labelIds = starred ? ["STARRED"] : [];
  const removeLabelIds = starred ? [] : ["STARRED"];
  await gmailFetch(`${GMAIL_API_BASE}/users/me/messages/${messageId}/modify`, accessToken, {
    method: "POST",
    body: JSON.stringify({ addLabelIds: labelIds, removeLabelIds }),
  });
}

export async function trashMessage(accessToken: string, messageId: string): Promise<void> {
  await gmailFetch(`${GMAIL_API_BASE}/users/me/messages/${messageId}/trash`, accessToken, {
    method: "POST",
  });
}

export async function archiveMessage(accessToken: string, messageId: string): Promise<void> {
  await gmailFetch(`${GMAIL_API_BASE}/users/me/messages/${messageId}/modify`, accessToken, {
    method: "POST",
    body: JSON.stringify({ removeLabelIds: ["INBOX"] }),
  });
}

export async function getUserProfile(accessToken: string): Promise<{ emailAddress: string }> {
  const res = await gmailFetch(`${GMAIL_API_BASE}/users/me/profile`, accessToken);
  return await res.json();
}
