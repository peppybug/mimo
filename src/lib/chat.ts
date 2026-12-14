/**
 * Browser side of MIMO Chat. Conversations and messages are read straight from Supabase (row-level security
 * limits them to the signed-in user); replies come from the `chat` Edge Function, which holds the model keys.
 */
import { supabase } from "@/lib/supabase";

const FUNCTIONS_URL = process.env.NEXT_PUBLIC_FUNCTIONS_URL || `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1`;

export type Conversation = { id: string; title: string | null; updated_at: string; created_at: string };
export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  status: "complete" | "error" | "stopped";
  error_code: string | null;
  model: string | null;
  attachment_ids: string[];
  /** What MIMO did while answering (tool use), one entry per model call. Empty for plain answers. */
  steps: Step[];
  created_at: string;
};
export type Step = {
  model: string | null;
  text: string;
  results: { callId: string; name: string; label: string; isError?: boolean }[];
};
/** A tool use as shown in the conversation. */
export type ToolUse = { id: string; name: string; label: string; status: "running" | "done" | "failed" };
export const toolUses = (steps: Step[] | null | undefined): ToolUse[] =>
  (steps ?? []).flatMap((s) => s.results.map((r) => ({ id: r.callId, name: r.name, label: r.label, status: r.isError ? ("failed" as const) : ("done" as const) })));
export type Attachment = { id: string; name: string; mime_type: string; size_bytes: number; storage_path: string };

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ACCEPT =
  "image/png,image/jpeg,image/webp,image/gif,application/pdf,.txt,.md,.csv,.json,.html,.css,.js,.ts,.tsx,.jsx,.py,.xml,.yaml,.yml,.sql";

export async function listConversations(): Promise<Conversation[]> {
  const { data, error } = await supabase().from("conversations").select("id, title, updated_at, created_at").order("updated_at", { ascending: false }).limit(200);
  if (error) throw error;
  return data;
}

export async function loadMessages(conversationId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase()
    .from("messages")
    .select("id, role, text, status, error_code, model, attachment_ids, steps, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at");
  if (error) throw error;
  return data as ChatMessage[];
}

export async function loadAttachments(ids: string[]): Promise<Attachment[]> {
  if (!ids.length) return [];
  const { data, error } = await supabase().from("attachments").select("id, name, mime_type, size_bytes, storage_path").in("id", ids);
  if (error) throw error;
  return data;
}

/** Short-lived links for showing image thumbnails. */
export async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data } = await supabase().storage.from("attachments").createSignedUrls(paths, 3600);
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path!, d.signedUrl as string]));
}

export async function renameConversation(id: string, title: string) {
  const { error } = await supabase().from("conversations").update({ title: title.trim().slice(0, 120) }).eq("id", id);
  if (error) throw error;
}

/** Deletes the conversation, its messages, and the files attached in it. */
export async function deleteConversation(id: string) {
  const sb = supabase();
  const { data: msgs } = await sb.from("messages").select("attachment_ids").eq("conversation_id", id);
  const ids = (msgs ?? []).flatMap((m) => m.attachment_ids as string[]);
  if (ids.length) {
    const files = await loadAttachments(ids);
    if (files.length) await sb.storage.from("attachments").remove(files.map((f) => f.storage_path));
    await sb.from("attachments").delete().in("id", ids);
  }
  const { error } = await sb.from("conversations").delete().eq("id", id);
  if (error) throw error;
}

/** Removes every file the user has uploaded (used before deleting the account). */
export async function deleteAllFiles() {
  const sb = supabase();
  const { data, error } = await sb.from("attachments").select("storage_path");
  if (error) throw error;
  const paths = data.map((a) => a.storage_path);
  for (let i = 0; i < paths.length; i += 100) {
    const { error: e } = await sb.storage.from("attachments").remove(paths.slice(i, i + 100));
    if (e) throw e;
  }
}

export async function uploadFile(userId: string, file: File): Promise<Attachment> {
  if (file.size > MAX_FILE_BYTES) throw new Error(`${file.name} is larger than 10 MB.`);
  const mime = file.type || guessMime(file.name);
  const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-120) || "file";
  const path = `${userId}/${crypto.randomUUID()}/${safe}`;
  const sb = supabase();
  const { error } = await sb.storage.from("attachments").upload(path, file, { contentType: mime, upsert: false });
  if (error) throw new Error(`${file.name} couldn't be uploaded.`);
  const { data, error: e2 } = await sb
    .from("attachments")
    .insert({ storage_path: path, name: file.name.slice(0, 255), mime_type: mime, size_bytes: file.size })
    .select("id, name, mime_type, size_bytes, storage_path")
    .single();
  if (e2) {
    await sb.storage.from("attachments").remove([path]);
    throw new Error(`${file.name} couldn't be saved.`);
  }
  return data;
}

function guessMime(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    md: "text/markdown", txt: "text/plain", csv: "text/csv", json: "application/json", html: "text/html", css: "text/css",
    js: "text/javascript", jsx: "text/javascript", ts: "text/plain", tsx: "text/plain", py: "text/x-python",
    xml: "application/xml", yaml: "application/x-yaml", yml: "application/x-yaml", sql: "text/plain",
  };
  return map[ext] ?? "application/octet-stream";
}

export type StreamHandlers = {
  meta?: (d: { conversation_id: string; user_message_id: string }) => void;
  model?: (d: { id: string; label: string }) => void;
  delta?: (d: { text: string }) => void;
  tool?: (d: ToolUse) => void;
  done?: (d: { message_id: string | null; model: string | null; stop: string }) => void;
  title?: (d: { title: string }) => void;
  error?: (d: { code: string; message: string }) => void;
};

export class ChatError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

/** Sends a message (or a retry) and feeds the streamed events to the handlers. */
export async function streamReply(
  body: { conversation_id?: string; text?: string; attachment_ids?: string[]; retry?: boolean },
  on: StreamHandlers,
  signal: AbortSignal,
) {
  const { data } = await supabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ChatError("unauthenticated", "Please sign in again.");
  let res: Response;
  try {
    res = await fetch(`${FUNCTIONS_URL}/chat`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      },
      // The device's time zone lets time-aware tools answer in the person's local time.
      body: JSON.stringify({ ...body, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      signal,
    });
  } catch (e) {
    if (signal.aborted) throw e;
    throw new ChatError("network", "Couldn't reach MIMO. Check your connection and try again.");
  }
  if (!res.ok || !res.body) {
    const j = await res.json().catch(() => null);
    throw new ChatError(j?.error?.code ?? "server", j?.error?.message ?? "Something went wrong. Please try again.");
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const chunk = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const ev = /^event: (.+)$/m.exec(chunk)?.[1];
      const raw = /^data: (.+)$/m.exec(chunk)?.[1];
      if (!ev || !raw) continue;
      const handler = on[ev as keyof StreamHandlers] as ((d: unknown) => void) | undefined;
      handler?.(JSON.parse(raw));
    }
  }
}

/** Friendly name for a model id stored on a message. */
export function modelName(id: string | null): string | null {
  if (!id) return null;
  const known: Record<string, string> = {
    "claude-opus-5-5": "Claude Opus 5.5",
    "claude-sonnet-5-5": "Claude Sonnet 5.5",
    "claude-haiku-5-5": "Claude Haiku 5.5",
    "mock-echo": "Local test model",
  };
  return known[id] ?? id;
}
