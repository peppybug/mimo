import Anthropic from "@anthropic-ai/sdk";
import { emptyUsage, ProviderError, type GenerateRequest, type ModelSpec, type Provider, type ProviderEvent, type StopReason, type Turn, type Usage } from "../types.ts";

/** Claude, through the official Anthropic SDK. Key: ANTHROPIC_API_KEY (a Supabase function secret). */
export function anthropicProvider(): Provider {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  let client: Anthropic | null = null;
  return {
    id: "anthropic",
    available: () => !!key,
    async *stream(model: ModelSpec, req: GenerateRequest): AsyncIterable<ProviderEvent> {
      client ??= new Anthropic({ apiKey: key, maxRetries: 1 });
      const opts = model.options as { effort?: "low" | "medium" | "high" | "xhigh" | "max"; fallbacks?: "default" };
      const fallbacks = opts.fallbacks === "default";
      // Inside a tool loop Claude's own thinking blocks are replayed. Opus 5.5 checks they still sit in the same
      // conversation; the loop's last step drops the tools list, which changes that prefix. "drop_block" makes the
      // outcome certain: the stale blocks are dropped and the request goes ahead, instead of a possible 400.
      const replaysThinking = req.turns.some((t) => t.parts.some((p) => p.type === "opaque" && p.provider === "anthropic"));
      const betas: Anthropic.Beta.AnthropicBeta[] = [
        ...(fallbacks ? ["server-side-fallback-2026-07-01" as const] : []),
        ...(replaysThinking ? ["thinking-binding-controls-2026-08-01" as const] : []),
      ];
      // What Anthropic has reported so far: input at message_start, output growing with each message_delta.
      // Kept so a stopped or broken answer is still recorded with real numbers (Anthropic bills those tokens).
      let seen: Usage | undefined;
      try {
        const stream = client.beta.messages.stream(
          {
            model: model.api_model,
            max_tokens: Math.min(req.maxOutputTokens, model.max_output_tokens),
            // The system prompt is stable per user, so caching it (and the growing history) cuts cost on long chats.
            cache_control: { type: "ephemeral" },
            system: req.system,
            messages: req.turns.map(toParam),
            ...(req.tools?.length
              ? { tools: req.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema as Anthropic.Beta.BetaTool.InputSchema })) }
              : {}),
            thinking: replaysThinking ? { type: "adaptive", block_binding: { prefix_mismatch_behavior: "drop_block" } } : { type: "adaptive" },
            ...(opts.effort ? { output_config: { effort: opts.effort } } : {}),
            // On a safety decline, Anthropic re-runs the request on a suitable model inside the same call.
            ...(fallbacks ? { fallbacks: "default" as const } : {}),
            ...(betas.length ? { betas } : {}),
          },
          { signal: req.signal },
        );
        for await (const ev of stream) {
          if (ev.type === "message_start") {
            const u = ev.message.usage;
            seen = { inputTokens: u.input_tokens ?? 0, outputTokens: u.output_tokens ?? 0, cacheReadTokens: u.cache_read_input_tokens ?? 0, cacheWriteTokens: u.cache_creation_input_tokens ?? 0 };
          } else if (ev.type === "message_delta" && seen) seen = { ...seen, outputTokens: ev.usage.output_tokens ?? seen.outputTokens };
          else if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") yield { type: "text", text: ev.delta.text };
        }
        const msg = await stream.finalMessage();
        const u = msg.usage;
        const stop: StopReason =
          msg.stop_reason === "refusal" ? "refusal" : msg.stop_reason === "max_tokens" ? "length" : msg.stop_reason === "tool_use" ? "tool_use" : "end";
        for (const b of msg.content)
          if (b.type === "tool_use") yield { type: "tool_call", call: { type: "tool_call", id: b.id, name: b.name, input: (b.input ?? {}) as Record<string, unknown> } };
        yield {
          type: "done",
          stop,
          // Thinking blocks (with their signatures) must go back unchanged if the tool loop continues.
          state: stop === "tool_use" ? { type: "opaque", provider: "anthropic", data: msg.content } : undefined,
          servedBy: msg.model !== model.api_model ? msg.model : undefined,
          usage: {
            ...emptyUsage(),
            inputTokens: u.input_tokens ?? 0,
            outputTokens: u.output_tokens ?? 0,
            cacheReadTokens: u.cache_read_input_tokens ?? 0,
            cacheWriteTokens: u.cache_creation_input_tokens ?? 0,
          },
        };
      } catch (e) {
        const err = classify(e);
        if (seen && !err.usage) err.usage = seen;
        throw err;
      }
    },
    async countTokens(model: ModelSpec, req: GenerateRequest): Promise<number> {
      client ??= new Anthropic({ apiKey: key, maxRetries: 1 });
      const r = await client.beta.messages.countTokens({
        model: model.api_model,
        system: req.system,
        messages: req.turns.map(toParam),
        ...(req.tools?.length
          ? { tools: req.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema as Anthropic.Beta.BetaTool.InputSchema })) }
          : {}),
      });
      return r.input_tokens;
    },
  };
}

function toParam(t: Turn): Anthropic.Beta.BetaMessageParam {
  // An assistant turn produced by Claude inside this tool loop: replay it exactly (thinking blocks included).
  const own = t.parts.find((p) => p.type === "opaque" && p.provider === "anthropic");
  if (own && own.type === "opaque") return { role: "assistant", content: own.data as Anthropic.Beta.BetaContentBlockParam[] };
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  // Tool results must come first in a user turn.
  for (const p of t.parts)
    if (p.type === "tool_result") content.push({ type: "tool_result", tool_use_id: p.callId, content: p.content, ...(p.isError ? { is_error: true } : {}) });
  // Files first, then the text, as Anthropic recommends.
  for (const p of t.parts) {
    if (p.type === "image")
      content.push({ type: "image", source: { type: "base64", media_type: p.mimeType as "image/png", data: p.data } });
    else if (p.type === "document")
      content.push({ type: "document", title: p.name, source: { type: "base64", media_type: "application/pdf", data: p.data } });
  }
  for (const p of t.parts) if (p.type === "text" && p.text) content.push({ type: "text", text: p.text });
  for (const p of t.parts) if (p.type === "tool_call") content.push({ type: "tool_use", id: p.id, name: p.name, input: p.input });
  if (!content.length) content.push({ type: "text", text: "(empty)" });
  return { role: t.role, content };
}

function classify(e: unknown): ProviderError {
  if (e instanceof ProviderError) return e;
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError)
    return new ProviderError("Anthropic rejected the API key.", "auth", "anthropic");
  if (e instanceof Anthropic.RateLimitError) return new ProviderError("Anthropic rate limit.", "rate_limited", "anthropic");
  if (e instanceof Anthropic.APIError && e.status === 413) return new ProviderError("Request too large.", "too_large", "anthropic");
  if (e instanceof Anthropic.BadRequestError) return new ProviderError(`Anthropic rejected the request: ${e.message}`, "bad_request", "anthropic");
  if (e instanceof Anthropic.InternalServerError) return new ProviderError("Anthropic is overloaded or unavailable.", "overloaded", "anthropic");
  if (e instanceof Anthropic.APIConnectionError) return new ProviderError("Couldn't reach Anthropic.", "network", "anthropic");
  return new ProviderError(e instanceof Error ? e.message : "Unknown Anthropic error.", "unknown", "anthropic");
}
