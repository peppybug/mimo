import { ApiError, GoogleGenAI, type Content, type Part as GPart } from "@google/genai";
import { emptyUsage, ProviderError, type GenerateRequest, type ModelSpec, type Provider, type ProviderEvent, type StopReason, type Turn } from "../types.ts";

/**
 * Google Gemini models through the official Gen AI SDK. Key: GEMINI_API_KEY.
 * NOT YET TESTED against the live API: no key has been configured. Model rows are added to ai_models by the operator.
 */
export function googleProvider(): Provider {
  const key = Deno.env.get("GEMINI_API_KEY");
  let client: GoogleGenAI | null = null;
  return {
    id: "google",
    available: () => !!key,
    async *stream(model: ModelSpec, req: GenerateRequest): AsyncIterable<ProviderEvent> {
      client ??= new GoogleGenAI({ apiKey: key });
      try {
        const stream = await client.models.generateContentStream({
          model: model.api_model,
          contents: req.turns.map(toContent),
          config: {
            systemInstruction: req.system,
            maxOutputTokens: Math.min(req.maxOutputTokens, model.max_output_tokens),
            ...(req.tools?.length
              ? { tools: [{ functionDeclarations: req.tools.map((t) => ({ name: t.name, description: t.description, parametersJsonSchema: t.inputSchema })) }] }
              : {}),
            abortSignal: req.signal,
          },
        });
        let stop: StopReason = "end";
        const usage = emptyUsage();
        // Every part the model produced, kept so thought signatures can be replayed if the tool loop continues.
        const produced: GPart[] = [];
        const calls: { name: string; args: Record<string, unknown>; id?: string }[] = [];
        for await (const chunk of stream) {
          for (const p of chunk.candidates?.[0]?.content?.parts ?? []) {
            produced.push(p);
            if (p.text && !p.thought) yield { type: "text", text: p.text };
            if (p.functionCall?.name) calls.push({ name: p.functionCall.name, args: (p.functionCall.args ?? {}) as Record<string, unknown>, id: p.functionCall.id });
          }
          const reason = chunk.candidates?.[0]?.finishReason;
          if (reason === "MAX_TOKENS") stop = "length";
          if (reason === "SAFETY" || reason === "PROHIBITED_CONTENT" || reason === "BLOCKLIST") stop = "refusal";
          const m = chunk.usageMetadata;
          if (m) {
            const cached = m.cachedContentTokenCount ?? 0;
            usage.inputTokens = (m.promptTokenCount ?? 0) - cached;
            usage.cacheReadTokens = cached;
            // Thinking tokens are billed as output.
            usage.outputTokens = (m.candidatesTokenCount ?? 0) + (m.thoughtsTokenCount ?? 0);
          }
        }
        for (const [i, c] of calls.entries()) yield { type: "tool_call", call: { type: "tool_call", id: c.id ?? `call_${i}_${c.name}`, name: c.name, input: c.args } };
        if (calls.length) stop = "tool_use";
        yield { type: "done", stop, usage, state: calls.length ? { type: "opaque", provider: "google", data: produced } : undefined };
      } catch (e) {
        throw classify(e);
      }
    },
  };
}

function toContent(t: Turn): Content {
  // A model turn produced by Gemini inside this tool loop: replay it exactly (thought signatures included).
  const own = t.parts.find((p) => p.type === "opaque" && p.provider === "google");
  if (own && own.type === "opaque") return { role: "model", parts: own.data as GPart[] };
  const parts: GPart[] = [];
  for (const p of t.parts) {
    if (p.type === "text") {
      if (p.text) parts.push({ text: p.text });
    } else if (p.type === "image" || p.type === "document") parts.push({ inlineData: { mimeType: p.mimeType, data: p.data } });
    else if (p.type === "tool_call") parts.push({ functionCall: { id: p.id, name: p.name, args: p.input } });
    else if (p.type === "tool_result")
      parts.push({ functionResponse: { id: p.callId, name: p.name, response: p.isError ? { error: p.content } : { output: p.content } } });
  }
  return { role: t.role === "assistant" ? "model" : "user", parts: parts.length ? parts : [{ text: "(empty)" }] };
}

function classify(e: unknown): ProviderError {
  if (e instanceof ProviderError) return e;
  if (e instanceof ApiError) {
    if (e.status === 401 || e.status === 403) return new ProviderError("Google rejected the API key.", "auth", "google");
    if (e.status === 429) return new ProviderError("Google rate limit.", "rate_limited", "google");
    if (e.status === 413) return new ProviderError("Request too large.", "too_large", "google");
    if (e.status === 400) return new ProviderError(`Google rejected the request: ${e.message}`, "bad_request", "google");
    if (e.status >= 500) return new ProviderError("Google is unavailable.", "overloaded", "google");
  }
  return new ProviderError(e instanceof Error ? e.message : "Unknown Google error.", "unknown", "google");
}
