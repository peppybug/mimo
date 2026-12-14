/**
 * Saving what a turn produced: the answer (with its steps), the usage ledger, and conversation titles.
 * Shared by every channel so text and voice are recorded the same way.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { type BeforeAttempt, complete } from "../ai/router.ts";
import { TITLE_PROMPT } from "../ai/persona.ts";
import { costUsd, emptyUsage, type ModelSpec } from "../ai/types.ts";
import type { Channel, TurnResult } from "./engine.ts";
import type { StoredStep } from "./context.ts";

export async function saveAnswer(
  admin: SupabaseClient,
  a: { userId: string; conversationId: string; channel: Channel; result: TurnResult },
): Promise<string | null> {
  const { result } = a;
  const status = result.error ? "error" : result.stop === "stopped" ? "stopped" : "complete";
  const steps: StoredStep[] = result.steps
    .filter((s) => s.text || s.calls.length)
    .map((s) => ({ model: s.servedBy ?? s.model?.id ?? null, text: s.text, calls: s.calls, results: s.results }));
  // Nothing to keep for a clean, empty answer (it shouldn't happen, but don't store blanks).
  if (!result.text && status === "complete" && result.stop !== "refusal" && !steps.length) return null;
  const last = [...result.steps].reverse().find((s) => s.model);
  const { data } = await admin
    .from("messages")
    .insert({
      conversation_id: a.conversationId,
      user_id: a.userId,
      role: "assistant",
      channel: a.channel,
      text: result.text,
      steps: steps.length > 1 || steps.some((s) => s.calls.length) ? steps : [],
      status,
      error_code: result.error ?? (result.stop === "refusal" ? "refusal" : result.stop === "length" ? "length" : null),
      model: last ? (last.servedBy ?? last.model!.id) : null,
    })
    .select("id")
    .single();
  await admin
    .from("conversations")
    .update({ updated_at: new Date().toISOString(), last_model: last ? (last.servedBy ?? last.model!.id) : null })
    .eq("id", a.conversationId);
  return data?.id ?? null;
}

// Every row lists every column: in a multi-row insert PostgREST sends null (not the column default) for keys a row lacks,
// and one bad row fails the whole insert, which would silently lose the turn's cost.
const usageRow = (r: { user_id: string; conversation_id: string; kind: string; provider: string; model: string } & Partial<Record<"input_tokens" | "output_tokens" | "cache_read_tokens" | "cache_write_tokens" | "units" | "cost_usd", number>> & { estimated?: boolean }) => ({
  input_tokens: 0, output_tokens: 0, cache_read_tokens: 0, cache_write_tokens: 0, units: 0, cost_usd: 0, estimated: false, ...r,
});

/** One usage row per model call, and one per tool that actually ran. Costs come from the registry's prices. Returns the total cost. */
export async function recordUsage(
  admin: SupabaseClient,
  a: { userId: string; conversationId: string; channel: Channel; result: TurnResult; route: ModelSpec[]; inputTokens: number },
) {
  const rows = [];
  for (const s of a.result.steps) {
    if (s.model && (s.usage || s.text || s.calls.length)) {
      // Only when the provider reported nothing (a call cut off before it said how much it used): estimate from the
      // measured request size, never from raw file bytes.
      const estimated = !s.usage;
      // Estimated input is priced as fresh input; the text seen is an approximation of what was written (thinking isn't
      // seen at all), so this can under-count. The request's reservation, not this row, is what limits spending.
      const u = s.usage ?? { ...emptyUsage(), inputTokens: a.inputTokens, outputTokens: Math.ceil(s.text.length / 4) };
      // Price the model that actually answered, if it's a different one we know.
      const priced = (s.servedBy && a.route.find((m) => m.api_model === s.servedBy || m.id === s.servedBy)) || s.model;
      rows.push(usageRow({
        user_id: a.userId,
        conversation_id: a.conversationId,
        kind: a.channel === "voice" ? "voice" : "chat",
        provider: s.model.provider,
        model: s.servedBy ?? s.model.id,
        input_tokens: u.inputTokens,
        output_tokens: u.outputTokens,
        cache_read_tokens: u.cacheReadTokens,
        cache_write_tokens: u.cacheWriteTokens,
        cost_usd: costUsd(priced, u),
        estimated,
      }));
    }
    for (const r of s.results.filter((r) => r.ran))
      // Built-in tools cost nothing extra today; paid tools (search APIs) will put their real cost here.
      rows.push(usageRow({ user_id: a.userId, conversation_id: a.conversationId, kind: "tool", provider: "mimo", model: r.name, units: 1 }));
  }
  if (rows.length) {
    const { error } = await admin.from("usage_events").insert(rows);
    if (error) console.error("[store] usage insert failed:", error.message);
  }
  return rows.reduce((sum, r) => sum + r.cost_usd, 0);
}

/** Names a conversation. Returns the title and what naming it cost. */
export async function makeTitle(
  admin: SupabaseClient, route: ModelSpec[], userId: string, conversationId: string, userText: string, reply: string, beforeAttempt?: BeforeAttempt,
): Promise<{ title: string; cost: number }> {
  const fallback = userText.replace(/\s+/g, " ").trim().slice(0, 60) || "New conversation";
  let title = fallback;
  let cost = 0;
  try {
    const r = await complete(route, {
      system: TITLE_PROMPT,
      maxOutputTokens: 60,
      turns: [{ role: "user", parts: [{ type: "text", text: `User: ${userText.slice(0, 2000)}\n\nAssistant: ${reply.slice(0, 1000)}` }] }],
    }, beforeAttempt);
    const t = r.text.replace(/["“”*#]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (t) title = t;
    cost = costUsd(r.model, r.usage);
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
      cost_usd: cost,
    });
  } catch (e) {
    console.error("[store] title failed:", e instanceof Error ? e.message : e);
  }
  await admin.from("conversations").update({ title }).eq("id", conversationId).is("title", null);
  return { title, cost };
}
