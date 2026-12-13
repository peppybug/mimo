/**
 * MIMO's own vocabulary for talking to models. Nothing outside `providers/` knows which provider answered:
 * the chat function, the database and the UI only see these types.
 */

export type ProviderId = "anthropic" | "openai" | "google" | "mock";

/** One piece of a message. Files arrive already loaded and base64-encoded. */
export type Part =
  | { type: "text"; text: string }
  | { type: "image"; mimeType: string; data: string }
  | { type: "document"; mimeType: "application/pdf"; data: string; name: string };

export type Turn = { role: "user" | "assistant"; parts: Part[] };

/** A row of public.ai_models. */
export type ModelSpec = {
  id: string;
  provider: ProviderId;
  api_model: string;
  label: string;
  enabled: boolean;
  input_usd_per_mtok: number;
  output_usd_per_mtok: number;
  cache_read_usd_per_mtok: number;
  cache_write_usd_per_mtok: number;
  context_tokens: number;
  max_output_tokens: number;
  supports_images: boolean;
  supports_pdf: boolean;
  supports_tools: boolean;
  options: Record<string, unknown>;
};

export type GenerateRequest = {
  system: string;
  turns: Turn[];
  maxOutputTokens: number;
  signal?: AbortSignal;
};

export type Usage = { inputTokens: number; outputTokens: number; cacheReadTokens: number; cacheWriteTokens: number };

export type StopReason = "end" | "length" | "refusal";

export type ProviderEvent =
  | { type: "text"; text: string }
  /** Last event. `servedBy` is set when the provider itself switched model (e.g. a server-side fallback). */
  | { type: "done"; usage: Usage; stop: StopReason; servedBy?: string };

export interface Provider {
  id: ProviderId;
  /** True when the provider's key is configured on the server. */
  available(): boolean;
  stream(model: ModelSpec, req: GenerateRequest): AsyncIterable<ProviderEvent>;
}

export type ProviderErrorCode = "auth" | "rate_limited" | "overloaded" | "bad_request" | "too_large" | "network" | "unknown";

/** A provider failure, classified so the router can decide whether another model might succeed. */
export class ProviderError extends Error {
  constructor(
    message: string,
    public code: ProviderErrorCode,
    public provider: ProviderId,
  ) {
    super(message);
  }
  /** Worth trying the next model in the route? */
  get tryNext() {
    return this.code !== "bad_request" && this.code !== "too_large";
  }
}

export const emptyUsage = (): Usage => ({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 });

/** Our cost for one call, from the registry's per-million-token prices. */
export function costUsd(m: ModelSpec, u: Usage): number {
  return (
    (u.inputTokens * Number(m.input_usd_per_mtok) +
      u.outputTokens * Number(m.output_usd_per_mtok) +
      u.cacheReadTokens * Number(m.cache_read_usd_per_mtok) +
      u.cacheWriteTokens * Number(m.cache_write_usd_per_mtok)) /
    1_000_000
  );
}
