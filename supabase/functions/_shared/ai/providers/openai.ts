import OpenAI from "openai";
import { emptyUsage, ProviderError, type GenerateRequest, type ModelSpec, type Provider, type ProviderEvent, type StopReason, type Turn } from "../types.ts";

/**
 * OpenAI models through the official SDK (Chat Completions). Key: OPENAI_API_KEY.
 * NOT YET TESTED against the live API: no key has been configured. Model rows are added to ai_models by the operator.
 */
export function openaiProvider(): Provider {
  const key = Deno.env.get("OPENAI_API_KEY");
  let client: OpenAI | null = null;
  return {
    id: "openai",
    available: () => !!key,
    async *stream(model: ModelSpec, req: GenerateRequest): AsyncIterable<ProviderEvent> {
      client ??= new OpenAI({ apiKey: key, maxRetries: 1 });
      const opts = model.options as { reasoning_effort?: "minimal" | "low" | "medium" | "high" };
      try {
        const stream = await client.chat.completions.create(
          {
            model: model.api_model,
            stream: true,
            stream_options: { include_usage: true },
            max_completion_tokens: Math.min(req.maxOutputTokens, model.max_output_tokens),
            ...(opts.reasoning_effort ? { reasoning_effort: opts.reasoning_effort } : {}),
            messages: [{ role: "system", content: req.system }, ...req.turns.flatMap(toParams)],
            ...(req.tools?.length
              ? { tools: req.tools.map((t) => ({ type: "function" as const, function: { name: t.name, description: t.description, parameters: t.inputSchema } })) }
              : {}),
          },
          { signal: req.signal },
        );
        let stop: StopReason = "end";
        const usage = emptyUsage();
        // Tool calls stream in pieces, keyed by index.
        const calls: { id: string; name: string; args: string }[] = [];
        for await (const chunk of stream) {
          const choice = chunk.choices[0];
          const text = choice?.delta?.content;
          if (text) yield { type: "text", text };
          for (const tc of choice?.delta?.tool_calls ?? []) {
            const c = (calls[tc.index] ??= { id: "", name: "", args: "" });
            if (tc.id) c.id = tc.id;
            if (tc.function?.name) c.name += tc.function.name;
            if (tc.function?.arguments) c.args += tc.function.arguments;
          }
          if (choice?.finish_reason === "tool_calls") stop = "tool_use";
          if (choice?.finish_reason === "length") stop = "length";
          if (choice?.finish_reason === "content_filter") stop = "refusal";
          if (chunk.usage) {
            const cached = chunk.usage.prompt_tokens_details?.cached_tokens ?? 0;
            usage.inputTokens = chunk.usage.prompt_tokens - cached;
            usage.cacheReadTokens = cached;
            usage.outputTokens = chunk.usage.completion_tokens;
          }
        }
        for (const c of calls.filter(Boolean)) {
          let input: Record<string, unknown> = {};
          try {
            input = c.args ? JSON.parse(c.args) : {};
          } catch {
            input = { _unparsable: c.args };
          }
          yield { type: "tool_call", call: { type: "tool_call", id: c.id, name: c.name, input } };
        }
        yield { type: "done", stop, usage };
      } catch (e) {
        throw classify(e);
      }
    },
  };
}

/** One MIMO turn can become several OpenAI messages: tool results are separate `tool` messages. */
function toParams(t: Turn): OpenAI.Chat.ChatCompletionMessageParam[] {
  if (t.role === "assistant") {
    const calls = t.parts.filter((p) => p.type === "tool_call");
    const text = t.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
    return [
      {
        role: "assistant",
        content: text || null,
        ...(calls.length
          ? { tool_calls: calls.map((c) => ({ id: c.id, type: "function" as const, function: { name: c.name, arguments: JSON.stringify(c.input) } })) }
          : {}),
      },
    ];
  }
  const results: OpenAI.Chat.ChatCompletionMessageParam[] = t.parts
    .filter((p) => p.type === "tool_result")
    .map((p) => ({ role: "tool" as const, tool_call_id: p.callId, content: p.content }));
  const rest = t.parts.filter((p) => p.type !== "tool_result");
  return rest.some((p) => p.type !== "opaque" && (p.type !== "text" || p.text)) ? [...results, toParam({ role: "user", parts: rest })] : results;
}

function toParam(t: Turn): OpenAI.Chat.ChatCompletionMessageParam {
  const content: OpenAI.Chat.ChatCompletionContentPart[] = [];
  for (const p of t.parts) {
    if (p.type === "image") content.push({ type: "image_url", image_url: { url: `data:${p.mimeType};base64,${p.data}` } });
    else if (p.type === "document") content.push({ type: "file", file: { filename: p.name, file_data: `data:application/pdf;base64,${p.data}` } });
    else if (p.type === "text" && p.text) content.push({ type: "text", text: p.text });
  }
  return { role: "user", content: content.length ? content : "(empty)" };
}

function classify(e: unknown): ProviderError {
  if (e instanceof ProviderError) return e;
  if (e instanceof OpenAI.AuthenticationError || e instanceof OpenAI.PermissionDeniedError) return new ProviderError("OpenAI rejected the API key.", "auth", "openai");
  if (e instanceof OpenAI.RateLimitError) return new ProviderError("OpenAI rate limit.", "rate_limited", "openai");
  if (e instanceof OpenAI.APIError && e.status === 413) return new ProviderError("Request too large.", "too_large", "openai");
  if (e instanceof OpenAI.BadRequestError) return new ProviderError(`OpenAI rejected the request: ${e.message}`, "bad_request", "openai");
  if (e instanceof OpenAI.InternalServerError) return new ProviderError("OpenAI is unavailable.", "overloaded", "openai");
  if (e instanceof OpenAI.APIConnectionError) return new ProviderError("Couldn't reach OpenAI.", "network", "openai");
  return new ProviderError(e instanceof Error ? e.message : "Unknown OpenAI error.", "unknown", "openai");
}
