/**
 * POST /functions/v1/chat — one MIMO reply, streamed as Server-Sent Events.
 *
 * Body: { conversation_id?: string, text?: string, attachment_ids?: string[], retry?: boolean }
 *   - no conversation_id: starts a new conversation
 *   - retry: re-answers the last user message of conversation_id (after an error or a stop)
 *
 * Events: meta {conversation_id, user_message_id} · model {id, label} · fallback {from} · delta {text}
 *         done {message_id, model, stop} · title {title} · error {code, message}
 *
 * Security: the caller's access token is verified with Supabase Auth; every read and write below is scoped to that
 * user id. Provider keys are function secrets and never leave the server.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { complete, NoModelError, routeStream, type Needs } from "../_shared/ai/router.ts";
import { systemPrompt, TITLE_PROMPT } from "../_shared/ai/persona.ts";
import { costUsd, emptyUsage, ProviderError, type ModelSpec, type Part, type Turn, type Usage } from "../_shared/ai/types.ts";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ORIGINS = (Deno.env.get("MIMO_ALLOWED_ORIGINS") ?? "https://peppybug.github.io,http://localhost:3000,http://127.0.0.1:3100")
  .split(",")
  .map((s) => s.trim());

const TEXT_TYPES = /^(text\/|application\/(json|xml|javascript|x-yaml|x-python-code))/;
const MAX_TEXT_FILE_CHARS = 100_000;
const FILE_TURNS = 3; // files are re-sent for this many most recent user turns that have them

type Settings = {
  daily_spend_cap_usd: number;
  requests_per_minute: number;
  max_input_chars: number;
  max_output_tokens: number;
  max_attachments_per_message: number;
  history_char_budget: number;
};

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

const json = (req: Request, status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });

const fail = (req: Request, status: number, code: string, message: string) => json(req, status, { error: { code, message } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
  if (req.method !== "POST") return fail(req, 405, "method", "Use POST.");

  const admin = createClient(URL_, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

  // ---- who is calling
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth, error: authErr } = jwt ? await admin.auth.getUser(jwt) : { data: null, error: true };
  if (authErr || !auth?.user) return fail(req, 401, "unauthenticated", "Please sign in again.");
  const userId = auth.user.id;

  let body: { conversation_id?: string; text?: string; attachment_ids?: string[]; retry?: boolean };
  try {
    body = await req.json();
  } catch {
    return fail(req, 400, "bad_request", "Invalid request.");
  }

  const [{ data: profile }, { data: settingsRow }] = await Promise.all([
    admin.from("profiles").select("display_name, avatar, plan, ai_access").eq("id", userId).maybeSingle(),
    admin.from("ai_settings").select("*").maybeSingle(),
  ]);
  const settings = settingsRow as Settings;
  if (!profile) return fail(req, 403, "no_profile", "Your profile couldn't be loaded.");

  // ---- access: testers, or a plan with an allowance set by the owner
  if (!profile.ai_access) {
    const { data: limit } = await admin.from("plan_limits").select("monthly_cost_usd").eq("plan", profile.plan).maybeSingle();
    if (!limit || limit.monthly_cost_usd == null) return fail(req, 403, "no_access", "MIMO chat is in private testing for now.");
    const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString();
    const { data: spent } = await admin.rpc("ai_user_spend", { uid: userId, since: monthStart });
    if (Number(spent) >= Number(limit.monthly_cost_usd)) return fail(req, 429, "allowance_used", "You've used this month's allowance.");
  }

  // ---- abuse and bill protection
  const minuteAgo = new Date(Date.now() - 60_000).toISOString();
  const [{ count: recent }, { data: spentToday }] = await Promise.all([
    admin.from("usage_events").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("kind", "chat").gte("created_at", minuteAgo),
    admin.rpc("ai_spend_today"),
  ]);
  if ((recent ?? 0) >= settings.requests_per_minute) return fail(req, 429, "rate_limited", "That's a lot of messages at once. Wait a minute and try again.");
  if (Number(spentToday) >= Number(settings.daily_spend_cap_usd)) return fail(req, 503, "paused", "MIMO is taking a short break. Please try again later.");

  // ---- the conversation
  let conversationId = body.conversation_id ?? null;
  let conversation: { id: string; title: string | null } | null = null;
  if (conversationId) {
    const { data } = await admin.from("conversations").select("id, title").eq("id", conversationId).eq("user_id", userId).maybeSingle();
    if (!data) return fail(req, 404, "not_found", "That conversation doesn't exist.");
    conversation = data;
  } else if (body.retry) return fail(req, 400, "bad_request", "Nothing to retry.");

  let userMessageId: string;
  let userText: string;
  if (body.retry) {
    // Drop a failed or stopped answer, then answer the last user message again.
    const { data: lastMsgs } = await admin.from("messages").select("id, role, status, text").eq("conversation_id", conversationId!).order("created_at", { ascending: false }).limit(2);
    const [last, prev] = lastMsgs ?? [];
    if (last?.role === "assistant" && last.status !== "complete") {
      await admin.from("messages").delete().eq("id", last.id);
      if (prev?.role !== "user") return fail(req, 400, "bad_request", "Nothing to retry.");
      userMessageId = prev.id;
      userText = prev.text;
    } else if (last?.role === "user") {
      userMessageId = last.id;
      userText = last.text;
    } else return fail(req, 400, "bad_request", "Nothing to retry.");
  } else {
    userText = (body.text ?? "").trim();
    const ids = [...new Set(body.attachment_ids ?? [])];
    if (!userText && !ids.length) return fail(req, 400, "empty", "Type a message first.");
    if (userText.length > settings.max_input_chars) return fail(req, 413, "too_long", `Messages can be up to ${settings.max_input_chars.toLocaleString("en")} characters.`);
    if (ids.length > settings.max_attachments_per_message) return fail(req, 400, "too_many_files", `You can attach up to ${settings.max_attachments_per_message} files.`);
    if (ids.length) {
      const { data: owned } = await admin.from("attachments").select("id").in("id", ids).eq("user_id", userId);
      if ((owned ?? []).length !== ids.length) return fail(req, 400, "bad_attachment", "One of the files couldn't be found.");
    }
    if (!conversation) {
      const { data, error } = await admin.from("conversations").insert({ user_id: userId }).select("id, title").single();
      if (error) return fail(req, 500, "server", "Couldn't start a conversation.");
      conversation = data;
      conversationId = data.id;
    }
    const { data: um, error: umErr } = await admin
      .from("messages")
      .insert({ conversation_id: conversationId, user_id: userId, role: "user", text: userText, attachment_ids: ids })
      .select("id")
      .single();
    if (umErr) return fail(req, 500, "server", "Couldn't save your message.");
    userMessageId = um.id;
  }

  // ---- history (newest first until the budget is used), files loaded from Storage
  const { turns, needs } = await loadHistory(admin, conversationId!, userId, settings.history_char_budget);
  const [chatRoute, titleRoute] = await Promise.all([loadRoute(admin, "chat"), conversation!.title ? Promise.resolve([]) : loadRoute(admin, "title")]);
  const first = chatRoute.find((m) => m.enabled);
  const system = systemPrompt({
    displayName: profile.display_name,
    avatar: profile.avatar,
    canSeeImages: !!first?.supports_images,
    canReadPdf: !!first?.supports_pdf,
  });

  // ---- stream
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      let open = true;
      const send = (event: string, data: unknown) => {
        if (!open) return;
        try {
          ctrl.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          open = false; // the browser went away; keep going so the answer is still saved
        }
      };
      send("meta", { conversation_id: conversationId, user_message_id: userMessageId });

      let text = "";
      let model: ModelSpec | null = null;
      let usage: Usage | null = null;
      let stop: "end" | "length" | "refusal" | "stopped" = "end";
      let servedBy: string | undefined;
      let errorCode: string | null = null;
      try {
        for await (const ev of routeStream(chatRoute, needs, { system, turns, maxOutputTokens: settings.max_output_tokens, signal: req.signal })) {
          if (ev.type === "model") {
            model = ev.model;
            send("model", { id: ev.model.id, label: ev.model.label });
          } else if (ev.type === "fallback") send("fallback", { from: ev.from });
          else if (ev.type === "text") {
            text += ev.text;
            send("delta", { text: ev.text });
          } else if (ev.type === "done") {
            usage = ev.usage;
            stop = ev.stop;
            servedBy = ev.servedBy;
          }
        }
      } catch (e) {
        if (req.signal.aborted) stop = "stopped";
        else {
          errorCode = e instanceof NoModelError ? e.message : e instanceof ProviderError ? e.code : "unknown";
          console.error("[chat] failed:", errorCode, e instanceof Error ? e.message : e);
        }
      }
      if (req.signal.aborted) stop = "stopped";

      // ---- save the answer (complete, stopped part-way, or failed)
      const status = errorCode ? "error" : stop === "stopped" ? "stopped" : "complete";
      let assistantId: string | null = null;
      if (text || status !== "complete" || stop === "refusal") {
        const { data } = await admin
          .from("messages")
          .insert({
            conversation_id: conversationId,
            user_id: userId,
            role: "assistant",
            text,
            status,
            error_code: errorCode ?? (stop === "refusal" ? "refusal" : stop === "length" ? "length" : null),
            model: servedBy ?? model?.id ?? null,
          })
          .select("id")
          .single();
        assistantId = data?.id ?? null;
      }
      if (model && (usage || text)) {
        const estimated = !usage;
        const u = usage ?? { ...emptyUsage(), inputTokens: Math.ceil((system.length + JSON.stringify(turns).length) / 4), outputTokens: Math.ceil(text.length / 4) };
        await admin.from("usage_events").insert({
          user_id: userId,
          conversation_id: conversationId,
          kind: "chat",
          provider: model.provider,
          model: servedBy ?? model.id,
          input_tokens: u.inputTokens,
          output_tokens: u.outputTokens,
          cache_read_tokens: u.cacheReadTokens,
          cache_write_tokens: u.cacheWriteTokens,
          cost_usd: costUsd(model, u),
          estimated,
        });
      }
      await admin.from("conversations").update({ updated_at: new Date().toISOString(), last_model: servedBy ?? model?.id ?? null }).eq("id", conversationId!);

      if (errorCode) send("error", { code: errorCode, message: errorMessage(errorCode) });
      else send("done", { message_id: assistantId, model: servedBy ?? model?.id, stop });

      // ---- name a new conversation
      if (!conversation!.title && !errorCode) {
        const title = await makeTitle(admin, titleRoute, userId, conversationId!, userText, text);
        send("title", { title });
      }
      open = false;
      try {
        ctrl.close();
      } catch {
        /* already closed */
      }
    },
  });

  return new Response(stream, {
    headers: { ...cors(req), "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
});

function errorMessage(code: string): string {
  switch (code) {
    case "no_model":
      return "MIMO isn't connected to an AI model yet.";
    case "no_model_for_files":
      return "None of MIMO's current models can read this kind of file.";
    case "too_large":
      return "That's too much for one message. Try a shorter message or fewer files.";
    case "rate_limited":
    case "overloaded":
    case "network":
      return "MIMO's AI providers are busy right now. Please try again in a moment.";
    case "bad_request":
      return "The AI model couldn't process this message.";
    default:
      return "Something went wrong while answering. Please try again.";
  }
}

async function loadRoute(admin: SupabaseClient, task: string): Promise<ModelSpec[]> {
  const { data } = await admin.from("ai_routes").select("position, ai_models(*)").eq("task", task).order("position");
  return (data ?? []).map((r) => r.ai_models as unknown as ModelSpec).filter(Boolean);
}

async function loadHistory(admin: SupabaseClient, conversationId: string, userId: string, budget: number): Promise<{ turns: Turn[]; needs: Needs }> {
  const { data } = await admin
    .from("messages")
    .select("role, text, status, attachment_ids")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(200);
  const picked: { role: "user" | "assistant"; text: string; attachment_ids: string[] }[] = [];
  let used = 0;
  for (const m of data ?? []) {
    if (m.role === "assistant" && m.status === "error") continue;
    used += m.text.length;
    if (used > budget && picked.length) break;
    picked.push(m);
  }
  picked.reverse();
  while (picked.length && picked[0].role !== "user") picked.shift();

  // Files: full content for the most recent user turns that have them, a short note for older ones.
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
    const parts: Part[] = [];
    if (m.role === "user" && m.attachment_ids.length) {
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
    turns.unshift({ role: m.role, parts });
  }
  return { turns, needs };
}

function b64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function makeTitle(admin: SupabaseClient, route: ModelSpec[], userId: string, conversationId: string, userText: string, reply: string): Promise<string> {
  const fallback = userText.replace(/\s+/g, " ").trim().slice(0, 60) || "New conversation";
  let title = fallback;
  try {
    const r = await complete(route, {
      system: TITLE_PROMPT,
      maxOutputTokens: 60,
      turns: [{ role: "user", parts: [{ type: "text", text: `User: ${userText.slice(0, 2000)}\n\nAssistant: ${reply.slice(0, 1000)}` }] }],
    });
    const t = r.text.replace(/["“”*#]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (t) title = t;
    await admin.from("usage_events").insert({
      user_id: userId,
      conversation_id: conversationId,
      kind: "title",
      provider: r.model.provider,
      model: r.model.id,
      input_tokens: r.usage.inputTokens,
      output_tokens: r.usage.outputTokens,
      cache_read_tokens: r.usage.cacheReadTokens,
      cache_write_tokens: r.usage.cacheWriteTokens,
      cost_usd: costUsd(r.model, r.usage),
    });
  } catch (e) {
    console.error("[chat] title failed:", e instanceof Error ? e.message : e);
  }
  await admin.from("conversations").update({ title }).eq("id", conversationId).is("title", null);
  return title;
}
