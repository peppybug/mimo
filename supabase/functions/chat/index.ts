/**
 * POST /functions/v1/chat — one MIMO turn over text, streamed as Server-Sent Events.
 *
 * This file is only the text channel's transport: it parses the request, streams events and saves the result.
 * The thinking happens in ../_shared/mimo (engine, tools, context, store), which voice and agents will share.
 *
 * Body: { conversation_id?: string, text?: string, attachment_ids?: string[], retry?: boolean, timezone?: string }
 *   - no conversation_id: starts a new conversation
 *   - retry: re-answers the last user message of conversation_id (after an error or a stop)
 *   - timezone: the device's IANA time zone, for time-aware tools
 *
 * Events: meta {conversation_id, user_message_id} · model {id, label} · fallback {from} · delta {text}
 *         tool {id, name, label, status: "running" | "done" | "failed"}
 *         done {message_id, model, stop} · title {title} · error {code, message}
 *
 * Spending: before any model is called the request reserves its worst-case cost against the global and the tester's
 * daily caps (ai_begin); each further model call reserves its own (ai_extend); when the request ends, however it
 * ends, the reservation is replaced by the actual cost (ai_settle). See _shared/mimo/budget.ts.
 *
 * Security: the caller's access token is verified with Supabase Auth; every read and write is scoped to that user id.
 * Provider keys are function secrets and never leave the server; tools never see credentials.
 */
import { createClient } from "@supabase/supabase-js";
import type { ModelSpec } from "../_shared/ai/types.ts";
import { systemPrompt } from "../_shared/ai/persona.ts";
import { candidates, measureInput } from "../_shared/ai/router.ts";
import { bytes, callBoundUsd, OTHER_MODEL_FACTOR } from "../_shared/mimo/budget.ts";
import { runTurn } from "../_shared/mimo/engine.ts";
import { begin, checkAccess, extend, loadHistory, loadPerson, loadRoute, overRate, settle } from "../_shared/mimo/context.ts";
import { makeTitle, recordUsage, saveAnswer } from "../_shared/mimo/store.ts";
import { enabledTools, validTimeZone } from "../_shared/mimo/tools.ts";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ORIGINS = (Deno.env.get("MIMO_ALLOWED_ORIGINS") ?? "https://peppybug.github.io,http://localhost:3000,http://127.0.0.1:3100")
  .split(",")
  .map((s) => s.trim());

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

  let body: { conversation_id?: string; text?: string; attachment_ids?: string[]; retry?: boolean; timezone?: string };
  try {
    body = await req.json();
  } catch {
    return fail(req, 400, "bad_request", "Invalid request.");
  }

  const { profile, settings } = await loadPerson(admin, userId);
  if (!profile) return fail(req, 403, "no_profile", "Your profile couldn't be loaded.");

  // ---- the conversation (checked before admission so a bad id doesn't use up the rate limit)
  let conversationId = body.conversation_id ?? null;
  let conversation: { id: string; title: string | null } | null = null;
  if (conversationId) {
    const { data } = await admin.from("conversations").select("id, title").eq("id", conversationId).eq("user_id", userId).maybeSingle();
    if (!data) return fail(req, 404, "not_found", "That conversation doesn't exist.");
    conversation = data;
  } else if (body.retry) return fail(req, 400, "bad_request", "Nothing to retry.");

  const userInput = (body.text ?? "").trim();
  const ids = [...new Set(body.attachment_ids ?? [])];
  if (!body.retry) {
    if (!userInput && !ids.length) return fail(req, 400, "empty", "Type a message first.");
    if (userInput.length > settings.max_input_chars) return fail(req, 413, "too_long", `Messages can be up to ${settings.max_input_chars.toLocaleString("en")} characters.`);
    if (ids.length > settings.max_attachments_per_message) return fail(req, 400, "too_many_files", `You can attach up to ${settings.max_attachments_per_message} files.`);
  }

  // ---- access, and a quick rate check before any work (the binding checks happen in begin(), below)
  const refusal = await checkAccess(admin, userId, profile);
  if (refusal) return fail(req, refusal.status, refusal.code, refusal.message);
  if (await overRate(admin, userId, settings)) return fail(req, 429, "rate_limited", "That's a lot of messages at once. Wait a minute and try again.");

  let userMessageId: string;
  let userText: string;
  let createdConversation = false;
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
    userText = userInput;
    if (ids.length) {
      const { data: owned } = await admin.from("attachments").select("id").in("id", ids).eq("user_id", userId);
      if ((owned ?? []).length !== ids.length) return fail(req, 400, "bad_attachment", "One of the files couldn't be found.");
    }
    if (!conversation) {
      const { data, error } = await admin.from("conversations").insert({ user_id: userId }).select("id, title").single();
      if (error) return fail(req, 500, "server", "Couldn't start a conversation.");
      conversation = data;
      conversationId = data.id;
      createdConversation = true;
    }
    const { data: um, error: umErr } = await admin
      .from("messages")
      .insert({ conversation_id: conversationId, user_id: userId, role: "user", channel: "text", text: userText, attachment_ids: ids })
      .select("id")
      .single();
    if (umErr) return fail(req, 500, "server", "Couldn't save your message.");
    userMessageId = um.id;
  }

  // ---- context
  const { turns, needs } = await loadHistory(admin, conversationId!, userId, settings.history_char_budget);
  const [chatRoute, titleRoute] = await Promise.all([loadRoute(admin, "chat"), conversation!.title ? Promise.resolve([]) : loadRoute(admin, "title")]);
  const first = chatRoute.find((m) => m.enabled);
  const tools = first?.supports_tools ? enabledTools(settings.enabled_tools) : [];
  const system = systemPrompt({
    displayName: profile.display_name,
    avatar: profile.avatar,
    canSeeImages: !!first?.supports_images,
    canReadPdf: !!first?.supports_pdf,
    tools,
    channel: "text",
  });

  // Undo this request's message so the conversation isn't left stuck on it; the browser puts the text and files back.
  const undo = async () => {
    if (body.retry) return;
    if (createdConversation) await admin.from("conversations").delete().eq("id", conversationId!).eq("user_id", userId);
    else await admin.from("messages").delete().eq("id", userMessageId).eq("user_id", userId);
  };

  // ---- size guard: refuse an oversized request before any model is paid for it
  const toolSpecs = tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
  const turnNeeds = { ...needs, tools: toolSpecs.length > 0 };
  const size = await measureInput(chatRoute, turnNeeds, { system, turns, tools: toolSpecs, maxOutputTokens: settings.max_output_tokens });
  if (size.tokens > settings.max_input_tokens) {
    await undo();
    return fail(req, 413, "too_large", "That's more than MIMO can read in one go. Try fewer or smaller files, a shorter message, or a new chat.");
  }
  if (!size.bounded) {
    // Files the provider couldn't count: their cost can't be bounded, so they aren't sent.
    await undo();
    return fail(req, 503, "cant_measure", "MIMO couldn't check the size of these files just now. Please try again in a moment.");
  }

  // ---- reserve the worst case and check every spending limit, in one locked step
  // Upper bound on one call's cost: input tokens are exact for the model they were counted on; another model gets a margin.
  const bound = (model: ModelSpec, tokens: number, maxOut: number) =>
    callBoundUsd(model, Math.ceil(model.id === size.model?.id ? tokens : tokens * OTHER_MODEL_FACTOR), maxOut);
  const firstModel = candidates(chatRoute, turnNeeds)[0];
  const admitted = await begin(admin, userId, "text", firstModel ? bound(firstModel, size.tokens, settings.max_output_tokens) : 0);
  if ("status" in admitted) {
    await undo();
    return fail(req, admitted.status, admitted.code, admitted.message);
  }
  const requestId = admitted.requestId;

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
      // Whatever happens below, the reservation is settled: to the actual cost, or (if even that fails) left at the
      // worst case, which still counts against the caps.
      let spent = 0;
      let costKnown = false; // until the turn's usage is recorded, its cost is unknown: settle at the reservation
      let outcome: "complete" | "stopped" | "error" = "error";
      let errorCode: string | null = "server";
      try {
        send("meta", { conversation_id: conversationId, user_message_id: userMessageId });

        const result = await runTurn(
          {
            route: chatRoute,
            needs,
            system,
            turns,
            tools,
            ctx: { userId, conversationId: conversationId!, timezone: validTimeZone(body.timezone), signal: req.signal },
            maxOutputTokens: settings.max_output_tokens,
            maxSteps: settings.max_tool_steps,
            signal: req.signal,
            inputTokens: size.tokens,
            // The first call was reserved by begin(); every other call (a tool step, or a fallback model) reserves its own.
            beforeCall: ({ step, attempt, model, inputTokens }) =>
              step === 0 && attempt === 0 ? Promise.resolve(true) : extend(admin, requestId, bound(model, inputTokens, settings.max_output_tokens)),
          },
          (ev) => {
            if (ev.type === "model") send("model", { id: ev.model.id, label: ev.model.label });
            else if (ev.type === "fallback") send("fallback", { from: ev.from });
            else if (ev.type === "text") send("delta", { text: ev.text });
            else if (ev.type === "tool_start") send("tool", { id: ev.id, name: ev.name, label: ev.label, status: "running" });
            else if (ev.type === "tool_end") send("tool", { id: ev.id, name: ev.name, label: ev.label, status: ev.ok ? "done" : "failed" });
          },
        );

        // ---- save (complete, stopped part-way, or failed) and account for it
        spent += await recordUsage(admin, { userId, conversationId: conversationId!, channel: "text", result, route: chatRoute, inputTokens: size.tokens });
        costKnown = true;
        const assistantId = await saveAnswer(admin, { userId, conversationId: conversationId!, channel: "text", result });
        outcome = result.error ? "error" : result.stop === "stopped" ? "stopped" : "complete";
        errorCode = result.error;

        const last = [...result.steps].reverse().find((s) => s.model);
        if (result.error) send("error", { code: result.error, message: errorMessage(result.error) });
        else send("done", { message_id: assistantId, model: last ? (last.servedBy ?? last.model!.id) : null, stop: result.stop });

        // ---- name a new conversation
        if (!conversation!.title && !result.error) {
          // Titles are reserved too; if the budget is gone, the conversation is named from its first words instead.
          const titleBytes = bytes(userText.slice(0, 2000)) + bytes(result.text.slice(0, 1000)) + 2000;
          const named = await makeTitle(admin, titleRoute, userId, conversationId!, userText, result.text, (model) => extend(admin, requestId, callBoundUsd(model, titleBytes, 60)));
          spent += named.cost;
          send("title", { title: named.title });
        }
      } catch (e) {
        console.error("[chat] request failed:", e instanceof Error ? e.message : e);
        send("error", { code: "server", message: errorMessage("server") });
      } finally {
        await settle(admin, requestId, outcome, errorCode, costKnown ? spent : null);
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
    case "budget":
      return "MIMO stopped here because a spending limit was reached. Please try again later.";
    case "bad_request":
      return "The AI model couldn't process this message.";
    default:
      return "Something went wrong while answering. Please try again.";
  }
}

