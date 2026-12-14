/**
 * The MIMO engine: one turn of MIMO thinking, independent of how the person reached it (text chat today, voice and
 * background agents later). Callers handle transport (SSE, a voice provider's API, a job queue) and persistence;
 * the engine handles models, routing, fallback and the tool loop.
 *
 * Tool loop: model → tool calls → MIMO runs them (respecting risk levels) → results back to the model → … until the
 * model answers without calling a tool, or the step limit is reached (the last step is offered no tools, so it must
 * answer in words).
 */
import { NoModelError, routeStream, type Needs } from "../ai/router.ts";
import { bytes } from "./budget.ts";
import { ProviderError, type ModelSpec, type OpaquePart, type StopReason, type ToolCallPart, type ToolResultPart, type Turn, type Usage } from "../ai/types.ts";
import type { Tool, ToolContext } from "./tools.ts";

export type Channel = "text" | "voice";

export type EngineEvent =
  | { type: "model"; model: ModelSpec }
  | { type: "fallback"; from: string; reason: string; model: ModelSpec; usage?: Usage }
  | { type: "text"; text: string }
  | { type: "tool_start"; id: string; name: string; label: string }
  | { type: "tool_end"; id: string; name: string; ok: boolean; label: string };

/** One model call within the turn, and the tools it asked for. */
export type Step = {
  model: ModelSpec | null;
  servedBy?: string;
  usage: Usage | null;
  stop: StopReason;
  text: string;
  calls: ToolCallPart[];
  results: (ToolResultPart & { label: string; ran: boolean })[];
};

export type TurnResult = {
  /** Everything the person saw, in order. */
  text: string;
  steps: Step[];
  stop: StopReason | "stopped";
  /** Set when the turn failed: no_model, no_model_for_files, or a ProviderError code. */
  error: string | null;
};

export type TurnInput = {
  route: ModelSpec[];
  needs: Needs;
  system: string;
  turns: Turn[];
  tools: Tool[];
  ctx: ToolContext;
  maxOutputTokens: number;
  maxSteps: number;
  signal?: AbortSignal;
  /** Upper bound on the first call's input tokens (measured by the caller before the turn was admitted). */
  inputTokens?: number;
  /**
   * Called before every model call, with an upper bound on its input tokens. Returning false ends the turn with a
   * "budget" error before the model is called. Used to reserve each call's worst-case cost.
   */
  beforeCall?: (c: { step: number; attempt: number; model: ModelSpec; inputTokens: number }) => Promise<boolean>;
};

const TOOL_TIMEOUT_MS = 20_000;
const MAX_RESULT_CHARS = 20_000;

export async function runTurn(input: TurnInput, emit: (e: EngineEvent) => void): Promise<TurnResult> {
  const turns = [...input.turns];
  const steps: Step[] = [];
  const byName = new Map(input.tools.map((t) => [t.name, t]));
  const specs = input.tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
  const needs: Needs = { ...input.needs, tools: specs.length > 0 };
  let text = "";
  let error: string | null = null;
  // Upper bound on the next call's input tokens. Later steps: everything the previous call read and wrote (its
  // thinking and tool calls are replayed) plus the new tool results, one token per byte.
  let inputBound = input.inputTokens ?? 0;

  try {
    for (let i = 0; i < Math.max(1, input.maxSteps); i++) {
      const lastChance = i === input.maxSteps - 1;
      const step: Step = { model: null, usage: null, stop: "end", text: "", calls: [], results: [] };
      let state: OpaquePart | undefined;
      steps.push(step);
      const stepBound = inputBound;
      const before = input.beforeCall && ((model: ModelSpec, attempt: number) => input.beforeCall!({ step: i, attempt, model, inputTokens: stepBound }));
      for await (const ev of routeStream(
        input.route,
        needs,
        { system: input.system, turns, maxOutputTokens: input.maxOutputTokens, tools: specs.length && !lastChance ? specs : undefined, signal: input.signal },
        before || undefined,
      )) {
        if (ev.type === "model") {
          step.model = ev.model;
          emit(ev);
        } else if (ev.type === "fallback") {
          // Keep what the failed attempt was billed for as a step of its own, so it is recorded.
          if (ev.usage) steps.splice(steps.length - 1, 0, { model: ev.model, usage: ev.usage, stop: "end", text: "", calls: [], results: [] });
          step.model = null;
          emit(ev);
        }
        else if (ev.type === "text") {
          // Keep separate steps' words apart: "Let me check." + "It's 3 pm." should not run together.
          if (!step.text && text && !/\s$/.test(text)) {
            text += "\n\n";
            emit({ type: "text", text: "\n\n" });
          }
          step.text += ev.text;
          text += ev.text;
          emit(ev);
        } else if (ev.type === "tool_call") step.calls.push(ev.call);
        else if (ev.type === "done") {
          step.usage = ev.usage;
          step.stop = ev.stop;
          step.servedBy = ev.servedBy;
          state = ev.state;
        }
      }
      if (step.stop !== "tool_use" || !step.calls.length) break;
      if (input.signal?.aborted) break;

      turns.push({
        role: "assistant",
        parts: [...(state ? [state] : []), ...(step.text ? [{ type: "text" as const, text: step.text }] : []), ...step.calls],
      });
      for (const call of step.calls) {
        const tool = byName.get(call.name);
        emit({ type: "tool_start", id: call.id, name: call.name, label: tool?.label ?? `Using ${call.name}` });
        const out = await runTool(tool, call, input.ctx);
        // What the person sees afterwards: what was done, or that it wasn't.
        const label = !out.ran ? `Didn't use ${call.name}` : (tool?.doneLabel ?? `Used ${call.name}`);
        step.results.push({ type: "tool_result", callId: call.id, name: call.name, content: out.content, isError: out.isError, label, ran: out.ran });
        emit({ type: "tool_end", id: call.id, name: call.name, ok: !out.isError, label });
      }
      turns.push({ role: "user", parts: step.results.map(({ type, callId, name, content, isError }) => ({ type, callId, name, content, isError })) });
      const u = step.usage;
      inputBound = u
        ? u.inputTokens + u.cacheReadTokens + u.cacheWriteTokens + u.outputTokens
        : stepBound + input.maxOutputTokens; // no usage reported: assume the whole output allowance was used
      inputBound += bytes(JSON.stringify(turns.slice(-2))) + 200;
    }
  } catch (e) {
    // A call that failed or was stopped part-way is still billed for what the provider reported.
    const failing = steps[steps.length - 1];
    if (failing && !failing.usage && e instanceof ProviderError && e.usage) failing.usage = e.usage;
    if (!input.signal?.aborted) {
      error = e instanceof NoModelError ? e.message : e instanceof ProviderError ? e.code : "unknown";
      console.error("[engine] turn failed:", error, e instanceof Error ? e.message : e);
    }
  }
  const last = steps[steps.length - 1];
  return { text, steps, stop: input.signal?.aborted ? "stopped" : (last?.stop ?? "end"), error };
}

/** Runs one tool call under MIMO's rules. Never throws: failures become error results the model can explain. */
async function runTool(tool: Tool | undefined, call: ToolCallPart, ctx: ToolContext): Promise<{ content: string; isError?: boolean; ran: boolean }> {
  if (!tool) return { content: `There is no tool called "${call.name}".`, isError: true, ran: false };
  if (tool.risk === "act")
    // Consequential actions are never executed on the model's say-so.
    return {
      content:
        "Not done. This action changes something outside MIMO, so it needs the person's explicit confirmation first, and confirmations aren't available yet. Tell them plainly that nothing was done, and what they could do themselves.",
      isError: true,
      ran: false,
    };
  try {
    const out = await Promise.race([
      tool.run(call.input ?? {}, ctx),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), TOOL_TIMEOUT_MS)),
    ]);
    const content = out.content.length > MAX_RESULT_CHARS ? out.content.slice(0, MAX_RESULT_CHARS) + "\n(cut off: too long)" : out.content;
    return { content, isError: out.isError, ran: true };
  } catch (e) {
    console.error(`[engine] tool ${call.name} failed:`, e instanceof Error ? e.message : e);
    return { content: `The ${call.name} tool failed${e instanceof Error && e.message === "timeout" ? " (it took too long)" : ""}. Tell the person it didn't work.`, isError: true, ran: true };
  }
}
