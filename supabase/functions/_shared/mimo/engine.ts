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
import { ProviderError, type ModelSpec, type OpaquePart, type StopReason, type ToolCallPart, type ToolResultPart, type Turn, type Usage } from "../ai/types.ts";
import type { Tool, ToolContext } from "./tools.ts";

export type Channel = "text" | "voice";

export type EngineEvent =
  | { type: "model"; model: ModelSpec }
  | { type: "fallback"; from: string; reason: string }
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

  try {
    for (let i = 0; i < Math.max(1, input.maxSteps); i++) {
      const lastChance = i === input.maxSteps - 1;
      const step: Step = { model: null, usage: null, stop: "end", text: "", calls: [], results: [] };
      let state: OpaquePart | undefined;
      steps.push(step);
      for await (const ev of routeStream(input.route, needs, {
        system: input.system,
        turns,
        maxOutputTokens: input.maxOutputTokens,
        tools: specs.length && !lastChance ? specs : undefined,
        signal: input.signal,
      })) {
        if (ev.type === "model") {
          step.model = ev.model;
          emit(ev);
        } else if (ev.type === "fallback") emit(ev);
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
