import Anthropic from "@anthropic-ai/sdk";
import { emptyUsage, ProviderError, type GenerateRequest, type ModelSpec, type Provider, type ProviderEvent, type StopReason, type Turn } from "../types.ts";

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
      try {
        const stream = client.beta.messages.stream(
          {
            model: model.api_model,
            max_tokens: Math.min(req.maxOutputTokens, model.max_output_tokens),
            // The system prompt is stable per user, so caching it (and the growing history) cuts cost on long chats.
            cache_control: { type: "ephemeral" },
            system: req.system,
            messages: req.turns.map(toParam),
            thinking: { type: "adaptive" },
            ...(opts.effort ? { output_config: { effort: opts.effort } } : {}),
            // On a safety decline, Anthropic re-runs the request on a suitable model inside the same call.
            ...(fallbacks ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
          },
          { signal: req.signal },
        );
        for await (const ev of stream) {
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") yield { type: "text", text: ev.delta.text };
        }
        const msg = await stream.finalMessage();
        const u = msg.usage;
        const stop: StopReason = msg.stop_reason === "refusal" ? "refusal" : msg.stop_reason === "max_tokens" ? "length" : "end";
        yield {
          type: "done",
          stop,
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
        throw classify(e);
      }
    },
  };
}

function toParam(t: Turn): Anthropic.Beta.BetaMessageParam {
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  // Files first, then the text, as Anthropic recommends.
  for (const p of t.parts) {
    if (p.type === "image")
      content.push({ type: "image", source: { type: "base64", media_type: p.mimeType as "image/png", data: p.data } });
    else if (p.type === "document")
      content.push({ type: "document", title: p.name, source: { type: "base64", media_type: "application/pdf", data: p.data } });
  }
  for (const p of t.parts) if (p.type === "text" && p.text) content.push({ type: "text", text: p.text });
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
