import { anthropicProvider } from "./providers/anthropic.ts";
import { googleProvider } from "./providers/google.ts";
import { mockProvider } from "./providers/mock.ts";
import { openaiProvider } from "./providers/openai.ts";
import { estimateTokens, ProviderError, type GenerateRequest, type ModelSpec, type Provider, type ProviderEvent, type ProviderId, type Usage } from "./types.ts";

const PROVIDERS: Record<ProviderId, Provider> = {
  anthropic: anthropicProvider(),
  openai: openaiProvider(),
  google: googleProvider(),
  mock: mockProvider(),
};

/**
 * What a request requires of a model. `tools` is a preference, not a requirement: models with tool support are tried
 * first (in route order), then the rest, which answer without tools.
 */
export type Needs = { images?: boolean; pdf?: boolean; tools?: boolean };

export type RoutedEvent = { type: "model"; model: ModelSpec } | { type: "fallback"; from: string; reason: string; model: ModelSpec; usage?: Usage } | ProviderEvent;

/**
 * Called before each model is tried (attempt 0 is the first model, higher numbers are fallbacks). Returning false
 * stops the request with a "budget" error before that model is called: used to reserve each attempt's worst-case cost.
 */
export type BeforeAttempt = (model: ModelSpec, attempt: number) => Promise<boolean>;

export class NoModelError extends Error {}

/** The usable models for a task, in route order: enabled, key configured, and able to handle what the request needs. */
export function candidates(route: ModelSpec[], needs: Needs): ModelSpec[] {
  const ok = route.filter(
    (m) => m.enabled && PROVIDERS[m.provider]?.available() && (!needs.images || m.supports_images) && (!needs.pdf || m.supports_pdf),
  );
  return needs.tools ? [...ok.filter((m) => m.supports_tools), ...ok.filter((m) => !m.supports_tools)] : ok;
}

/**
 * Streams a reply from the first model in the route that works. If a model fails before it has produced any text
 * (overloaded, rate-limited, key missing or rejected, network), the next one takes over. Once text has been sent to
 * the user, a failure is reported instead: switching models halfway through an answer would garble it.
 */
export async function* routeStream(route: ModelSpec[], needs: Needs, req: GenerateRequest, beforeAttempt?: BeforeAttempt): AsyncGenerator<RoutedEvent> {
  const list = candidates(route, needs);
  if (!list.length) throw new NoModelError(needs.images || needs.pdf ? "no_model_for_files" : "no_model");
  let last: ProviderError | null = null;
  for (const [attempt, model] of list.entries()) {
    let started = false;
    if (beforeAttempt && !(await beforeAttempt(model, attempt))) throw new ProviderError("Spending limit reached.", "budget", model.provider);
    try {
      yield { type: "model", model };
      // Tools only go to models that support them; others answer without.
      const r = model.supports_tools ? req : { ...req, tools: undefined };
      for await (const ev of PROVIDERS[model.provider].stream(model, r)) {
        if (ev.type === "text" || ev.type === "tool_call") started = true;
        yield ev;
      }
      return;
    } catch (e) {
      const err = e instanceof ProviderError ? e : new ProviderError(e instanceof Error ? e.message : String(e), "unknown", model.provider);
      console.error(`[router] ${model.id} failed (${err.code}): ${err.message}`);
      if (started || !err.tryNext || req.signal?.aborted) throw err;
      last = err;
      // A failed attempt may still have been billed for what it used before failing: pass that on to be recorded.
      yield { type: "fallback", from: model.id, reason: err.code, model, usage: err.usage };
    }
  }
  throw last ?? new NoModelError("no_model");
}

/**
 * How many input tokens a request would cost on the model that would answer it. Counted by the provider where it can
 * (free of charge); otherwise one token per byte of text, which can't be exceeded. `bounded` is false only when the
 * request has files and the provider couldn't count them: then the number is an estimate, not a limit.
 */
export async function measureInput(route: ModelSpec[], needs: Needs, req: GenerateRequest): Promise<{ tokens: number; exact: boolean; bounded: boolean; model: ModelSpec | null }> {
  const model = candidates(route, needs)[0] ?? null;
  const provider = model && PROVIDERS[model.provider];
  const hasFiles = req.turns.some((t) => t.parts.some((p) => p.type === "document" || p.type === "image"));
  if (model && provider?.countTokens) {
    try {
      return { tokens: await provider.countTokens(model, model.supports_tools ? req : { ...req, tools: undefined }), exact: true, bounded: true, model };
    } catch (e) {
      console.error(`[router] token count failed on ${model.id}: ${e instanceof Error ? e.message : e}`);
    }
  }
  return { tokens: estimateTokens(req), exact: false, bounded: !hasFiles, model };
}

/** Collects a whole (short) reply, e.g. for titles. */
export async function complete(route: ModelSpec[], req: GenerateRequest, beforeAttempt?: BeforeAttempt) {
  let text = "";
  let model: ModelSpec | null = null;
  let usage = null;
  for await (const ev of routeStream(route, {}, req, beforeAttempt)) {
    if (ev.type === "model") model = ev.model;
    if (ev.type === "text") text += ev.text;
    if (ev.type === "done") usage = ev.usage;
  }
  return { text, model: model!, usage: usage! };
}
