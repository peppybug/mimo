import { ProviderError, type GenerateRequest, type ModelSpec, type Provider, type ProviderEvent } from "../types.ts";

/**
 * LOCAL TESTS ONLY. A deterministic stand-in model, registered only when MIMO_ENABLE_MOCK_PROVIDER=true, so the
 * chat pipeline can be tested end to end without a paid API. It never pretends to be MIMO in production: the hosted
 * project has no `mock` rows in ai_models and no such variable.
 *
 * Behaviour is driven by the last user message:
 *   "#fail"    → fails like an overloaded provider (tests fallback / error handling)
 *   "#slow"    → streams slowly (tests stop)
 *   otherwise  → echoes what it received: text, plus one line per attached image or document
 */
export function mockProvider(): Provider {
  return {
    id: "mock",
    available: () => Deno.env.get("MIMO_ENABLE_MOCK_PROVIDER") === "true",
    async *stream(model: ModelSpec, req: GenerateRequest): AsyncIterable<ProviderEvent> {
      const last = req.turns[req.turns.length - 1];
      const text = last.parts.map((p) => (p.type === "text" ? p.text : "")).join("\n");
      if (text.includes("#fail")) throw new ProviderError("Mock provider failure.", "overloaded", "mock");
      if (req.system.includes("Name this conversation")) {
        yield { type: "text", text: "Mock title: " + text.replace(/[#*`]/g, "").slice(0, 30).trim() };
        yield { type: "done", stop: "end", usage: { inputTokens: 40, outputTokens: 6, cacheReadTokens: 0, cacheWriteTokens: 0 } };
        return;
      }
      const files = last.parts
        .filter((p) => p.type !== "text")
        .map((p) => (p.type === "image" ? `- image (${p.mimeType}, ${p.data.length} base64 chars)` : p.type === "document" ? `- document ${p.name}` : ""));
      const reply =
        `**Mock reply** (turn ${req.turns.filter((t) => t.role === "user").length}).\n\nYou said: ${text}\n\n` +
        (files.length ? `Attachments:\n${files.join("\n")}\n\n` : "") +
        "```ts\nconst ok: boolean = true;\n```";
      const slow = text.includes("#slow");
      for (const piece of reply.match(/[\s\S]{1,12}/g) ?? []) {
        if (req.signal?.aborted) break;
        await new Promise((r) => setTimeout(r, slow ? 250 : 8));
        yield { type: "text", text: piece };
      }
      const input = Math.ceil(JSON.stringify(req.turns).length / 4) + Math.ceil(req.system.length / 4);
      yield { type: "done", stop: "end", usage: { inputTokens: input, outputTokens: Math.ceil(reply.length / 4), cacheReadTokens: 0, cacheWriteTokens: 0 } };
      void model;
    },
  };
}
