/**
 * MIMO's own vocabulary for talking to models. Nothing outside `providers/` knows which provider answered:
 * the chat function, the database and the UI only see these types.
 */

export type ProviderId = "anthropic" | "openai" | "google" | "mock";

/** The model asked MIMO to run a tool. `id` pairs it with its result. */
export type ToolCallPart = { type: "tool_call"; id: string; name: string; input: Record<string, unknown> };
/** What a tool returned (always text for the model; `isError` when it failed or was refused). */
export type ToolResultPart = { type: "tool_result"; callId: string; name: string; content: string; isError?: boolean };
/**
 * Provider-specific state that must be replayed verbatim to the same provider within one tool loop (Anthropic
 * thinking blocks with signatures, Gemini thought signatures). Other providers ignore it.
 */
export type OpaquePart = { type: "opaque"; provider: ProviderId; data: unknown };

/** One piece of a message. Files arrive already loaded and base64-encoded. */
export type Part =
  | { type: "text"; text: string }
  | { type: "image"; mimeType: string; data: string }
  | { type: "document"; mimeType: "application/pdf"; data: string; name: string }
  | ToolCallPart
  | ToolResultPart
  | OpaquePart;

/**
 * A turn of the conversation as MIMO sees it. Tool calls appear in assistant turns; their results in the user turn
 * that follows (adapters translate this to each provider's own format, e.g. OpenAI's `tool` role).
 */
export type Turn = { role: "user" | "assistant"; parts: Part[] };

/** A tool as offered to a model: a name, what it does, and a JSON Schema for its input. */
export type ToolSpec = { name: string; description: string; inputSchema: Record<string, unknown> };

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
  /** Only sent to models with supports_tools; the router strips them for others. */
  tools?: ToolSpec[];
  signal?: AbortSignal;
};

export type Usage = { inputTokens: number; outputTokens: number; cacheReadTokens: number; cacheWriteTokens: number };

export type StopReason = "end" | "length" | "refusal" | "tool_use";

export type ProviderEvent =
  | { type: "text"; text: string }
  | { type: "tool_call"; call: ToolCallPart }
  /** Last event. `state` carries provider state to replay if the loop continues (see OpaquePart). `servedBy` is set when the provider itself switched model (e.g. a server-side fallback). */
  | { type: "done"; usage: Usage; stop: StopReason; servedBy?: string; state?: OpaquePart };

export interface Provider {
  id: ProviderId;
  /** True when the provider's key is configured on the server. */
  available(): boolean;
  stream(model: ModelSpec, req: GenerateRequest): AsyncIterable<ProviderEvent>;
  /** Exact input tokens for a request, where the provider can count them without running it (used for the size guard). */
  countTokens?(model: ModelSpec, req: GenerateRequest): Promise<number>;
}

export type ProviderErrorCode = "auth" | "rate_limited" | "overloaded" | "bad_request" | "too_large" | "network" | "budget" | "unknown";

/** A provider failure, classified so the router can decide whether another model might succeed. */
export class ProviderError extends Error {
  /** Tokens the provider reported before the call failed or was stopped (it bills them), when known. */
  usage?: Usage;
  constructor(
    message: string,
    public code: ProviderErrorCode,
    public provider: ProviderId,
  ) {
    super(message);
  }
  /** Worth trying the next model in the route? */
  get tryNext() {
    return this.code !== "bad_request" && this.code !== "too_large" && this.code !== "budget";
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

/**
 * A count of a request's input tokens for when the provider can't count them. For text it is an upper bound: one
 * token per UTF-8 byte (no tokenizer produces more tokens than bytes). Files are only estimated (5,000 tokens per image,
 * 1 per 2 bytes of PDF), so a request with files is never reserved from this estimate alone; see measureInput.
 */
export function estimateTokens(req: Pick<GenerateRequest, "system" | "turns" | "tools">): number {
  const enc = new TextEncoder();
  let text = req.system + JSON.stringify(req.tools ?? []);
  let tokens = 0;
  for (const t of req.turns)
    for (const p of t.parts) {
      if (p.type === "text") text += p.text;
      else if (p.type === "image") tokens += 5000;
      else if (p.type === "document") tokens += Math.ceil((p.data.length * 0.75) / 2);
      else if (p.type === "tool_call") text += JSON.stringify(p.input) + p.name;
      else if (p.type === "tool_result") text += p.content;
      else if (p.type === "opaque") text += JSON.stringify(p);
    }
  return tokens + enc.encode(text).length;
}
