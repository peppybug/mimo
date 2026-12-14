/**
 * Everything a MIMO turn needs to know before it starts, shared by every channel (text now, voice and agents later):
 * who the person is, whether they may use MIMO right now, the model routes, and the conversation so far.
 * All reads use the service role and are explicitly scoped to the verified user id.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Needs } from "../ai/router.ts";
import type { ModelSpec, Part, Turn } from "../ai/types.ts";
import type { Channel, Step } from "./engine.ts";

export type Settings = {
  daily_spend_cap_usd: number;
  requests_per_minute: number;
  max_input_chars: number;
  max_output_tokens: number;
  max_attachments_per_message: number;
  history_char_budget: number;
  enabled_tools: string[];
  max_tool_steps: number;
  max_input_tokens: number;
};

export type Profile = { display_name: string | null; avatar: string | null; plan: string; ai_access: boolean };

export type Refusal = { status: number; code: string; message: string };

export async function loadPerson(admin: SupabaseClient, userId: string) {
  const [{ data: profile }, { data: settings }] = await Promise.all([
    admin.from("profiles").select("display_name, avatar, plan, ai_access").eq("id", userId).maybeSingle(),
    admin.from("ai_settings").select("*").maybeSingle(),
  ]);
  return { profile: profile as Profile | null, settings: settings as Settings };
}

/**
 * May this person start a turn now? Checks access (tester or a plan allowance), the per-user request rate and the
 * global daily spend cap. On success, logs the request (atomically with the rate check, so concurrent requests count too).
 */
export async function admit(admin: SupabaseClient, userId: string, profile: Profile, settings: Settings, channel: Channel): Promise<Refusal | null> {
  if (!profile.ai_access) {
    const { data: limit } = await admin.from("plan_limits").select("monthly_cost_usd").eq("plan", profile.plan).maybeSingle();
    if (!limit || limit.monthly_cost_usd == null) return { status: 403, code: "no_access", message: "MIMO chat is in private testing for now." };
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
    const { data: spent } = await admin.rpc("ai_user_spend", { uid: userId, since: monthStart });
    if (Number(spent) >= Number(limit.monthly_cost_usd)) return { status: 429, code: "allowance_used", message: "You've used this month's allowance." };
  }
  const { data: spentToday, error: spendErr } = await admin.rpc("ai_spend_today");
  // Fail closed: if today's spend can't be read, don't call a paid model.
  if (spendErr || Number(spentToday) >= Number(settings.daily_spend_cap_usd))
    return { status: 503, code: "paused", message: "MIMO is taking a short break. Please try again later." };
  // Checks the per-minute limit and logs this request in one locked step, so simultaneous requests can't all slip through.
  const { data: admitted, error: rateErr } = await admin.rpc("ai_admit_request", { uid: userId, channel, per_minute: settings.requests_per_minute });
  if (rateErr || admitted !== true)
    return { status: 429, code: "rate_limited", message: "That's a lot of messages at once. Wait a minute and try again." };
  return null;
}

export async function loadRoute(admin: SupabaseClient, task: string): Promise<ModelSpec[]> {
  const { data } = await admin.from("ai_routes").select("position, ai_models(*)").eq("task", task).order("position");
  return (data ?? []).map((r) => r.ai_models as unknown as ModelSpec).filter(Boolean);
}

const TEXT_TYPES = /^(text\/|application\/(json|xml|javascript|x-yaml|x-python-code))/;
const MAX_TEXT_FILE_CHARS = 100_000;
const FILE_TURNS = 3; // files are re-sent for this many most recent user turns that have them

type Row = { role: "user" | "assistant"; text: string; status: string; attachment_ids: string[]; steps: StoredStep[] | null };
/** Steps as saved in messages.steps (see store.ts). */
export type StoredStep = Pick<Step, "text" | "calls"> & { model: string | null; results: Step["results"] };

/**
 * The conversation so far as model turns: newest first until the character budget is used, failed answers left
 * out. Earlier tool use is replayed as tool calls and results, so the model knows what it already found out.
 */
export async function loadHistory(admin: SupabaseClient, conversationId: string, userId: string, budget: number): Promise<{ turns: Turn[]; needs: Needs }> {
  const { data } = await admin
    .from("messages")
    .select("role, text, status, attachment_ids, steps")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(200);
  const picked: Row[] = [];
  let used = 0;
  for (const m of (data ?? []) as Row[]) {
    if (m.role === "assistant" && m.status === "error") continue;
    used += m.text.length + (m.steps ?? []).reduce((n, s) => n + s.results.reduce((k, r) => k + r.content.length, 0), 0);
    if (used > budget && picked.length) break;
    picked.push(m);
  }
  picked.reverse();
  while (picked.length && picked[0].role !== "user") picked.shift();

  const allIds = picked.flatMap((m) => m.attachment_ids);
  const { data: files } = allIds.length
    ? await admin.from("attachments").select("id, storage_path, name, mime_type").in("id", allIds).eq("user_id", userId)
    : { data: [] };
  const byId = new Map((files ?? []).map((f) => [f.id, f]));
  let fileTurns = 0;
  const needs: Needs = {};
  const turns: Turn[] = [];
  for (let i = picked.length - 1; i >= 0; i--) {
    const m = picked[i];
    if (m.role === "assistant") {
      turns.unshift(...assistantTurns(m));
      continue;
    }
    const parts: Part[] = [];
    if (m.attachment_ids.length) {
      const full = fileTurns++ < FILE_TURNS;
      for (const id of m.attachment_ids) {
        const f = byId.get(id);
        if (!f) continue;
        if (!full) {
          parts.push({ type: "text", text: `[Earlier attachment: ${f.name}]` });
          continue;
        }
        const { data: blob } = await admin.storage.from("attachments").download(f.storage_path);
        if (!blob) {
          parts.push({ type: "text", text: `[Attachment ${f.name} couldn't be loaded]` });
          continue;
        }
        if (f.mime_type.startsWith("image/")) {
          parts.push({ type: "image", mimeType: f.mime_type, data: b64(await blob.arrayBuffer()) });
          needs.images = true;
        } else if (f.mime_type === "application/pdf") {
          parts.push({ type: "document", mimeType: "application/pdf", name: f.name, data: b64(await blob.arrayBuffer()) });
          needs.pdf = true;
        } else if (TEXT_TYPES.test(f.mime_type) || f.mime_type === "application/octet-stream") {
          const t = await blob.text();
          const cut = t.length > MAX_TEXT_FILE_CHARS;
          parts.push({ type: "text", text: `File: ${f.name}\n\`\`\`\n${t.slice(0, MAX_TEXT_FILE_CHARS)}\n\`\`\`${cut ? "\n(The file was cut off here because it's very long.)" : ""}` });
        }
      }
    }
    parts.push({ type: "text", text: m.text });
    turns.unshift({ role: "user", parts });
  }
  return { turns: mergeTurns(turns), needs };
}

/** Providers differ on consecutive turns from the same side, so merge them (tool results stay first). */
export function mergeTurns(turns: Turn[]): Turn[] {
  const out: Turn[] = [];
  for (const t of turns) {
    const prev = out[out.length - 1];
    if (prev && prev.role === t.role) prev.parts = [...prev.parts, ...t.parts];
    else out.push({ role: t.role, parts: [...t.parts] });
  }
  return out;
}

/** A saved answer back into model turns: each tool round trip becomes assistant(calls) + user(results). */
function assistantTurns(m: Row): Turn[] {
  const steps = m.steps ?? [];
  if (!steps.length) return [{ role: "assistant", parts: [{ type: "text", text: m.text }] }];
  const out: Turn[] = [];
  for (const s of steps) {
    // Only complete round trips: a call without a result (a stopped answer) would be rejected by providers.
    const answered = s.calls.filter((c) => s.results.some((r) => r.callId === c.id));
    out.push({ role: "assistant", parts: [...(s.text ? [{ type: "text" as const, text: s.text }] : []), ...answered] });
    if (answered.length)
      out.push({
        role: "user",
        parts: s.results.filter((r) => answered.some((c) => c.id === r.callId)).map(({ callId, name, content, isError }) => ({ type: "tool_result" as const, callId, name, content, isError })),
      });
  }
  // Drop empty assistant turns (a step with neither text nor answered calls).
  return out.filter((t) => t.parts.length);
}

export function b64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
