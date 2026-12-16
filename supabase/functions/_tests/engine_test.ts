// Unit tests for the MIMO engine's rules, using the local mock model (no network, no database).
// Run from supabase/functions:  MIMO_ENABLE_MOCK_PROVIDER=true deno test -A _tests/
import { assert, assertEquals, assertMatch, assertStringIncludes } from "jsr:@std/assert@1";
import { runTurn, type EngineEvent } from "../_shared/mimo/engine.ts";
import { TOOLS, enabledTools, type Tool } from "../_shared/mimo/tools.ts";
import { mergeTurns } from "../_shared/mimo/context.ts";
import { systemPrompt } from "../_shared/ai/persona.ts";
import { estimateTokens, type ModelSpec, type Turn } from "../_shared/ai/types.ts";

Deno.env.set("MIMO_ENABLE_MOCK_PROVIDER", "true");

const mock: ModelSpec = {
  id: "mock-echo", provider: "mock", api_model: "mock-echo", label: "Local test model", enabled: true,
  input_usd_per_mtok: 1, output_usd_per_mtok: 2, cache_read_usd_per_mtok: 0, cache_write_usd_per_mtok: 0,
  context_tokens: 200000, max_output_tokens: 8000, supports_images: true, supports_pdf: true, supports_tools: true, options: {},
};
const ctx = { userId: "u1", conversationId: "c1", timezone: "Europe/Amsterdam" };
const ask = (text: string): Turn[] => [{ role: "user", parts: [{ type: "text", text }] }];

let sent = 0;
const sendEmail: Tool = {
  name: "send_email",
  description: "Send an email.",
  inputSchema: { type: "object", properties: {} },
  risk: "act",
  capability: "actions",
  label: "Sending an email",
  doneLabel: "Sent an email",
  run: () => {
    sent++;
    return Promise.resolve({ content: "sent" });
  },
};

async function turn(text: string, tools: Tool[], maxSteps = 6, route = [mock]) {
  const events: EngineEvent[] = [];
  const result = await runTurn(
    { route, needs: {}, system: "test", turns: ask(text), tools, ctx, maxOutputTokens: 1000, maxSteps },
    (e) => events.push(e),
  );
  return { result, events };
}

Deno.test("a read tool runs, its result goes back to the model, and the answer uses it", async () => {
  const { result, events } = await turn("what time is it #tool:get_current_time", enabledTools(["get_current_time"]));
  assertEquals(result.error, null);
  assertEquals(result.steps.length, 2);
  assertEquals(result.steps[0].calls[0].name, "get_current_time");
  assert(result.steps[0].results[0].ran);
  assertStringIncludes(result.steps[0].results[0].content, "Europe/Amsterdam");
  assertMatch(result.text, /^Let me check\.\n\nTool get_current_time said: /);
  assertEquals(events.filter((e) => e.type === "tool_start").length, 1);
  assertEquals((events.find((e) => e.type === "tool_end") as { ok: boolean } | undefined)?.ok, true);
});

Deno.test("an act tool is NEVER executed from a model call", async () => {
  const { result } = await turn("email my boss #tool:send_email", [sendEmail]);
  assertEquals(sent, 0, "the act tool's run() must not be called");
  const r = result.steps[0].results[0];
  assertEquals(r.ran, false);
  assertEquals(r.isError, true);
  assertStringIncludes(r.content, "Not done");
  assertStringIncludes(result.text, "send_email failed");
});

Deno.test("a tool the model made up is refused, not run", async () => {
  const { result } = await turn("#rogue:send_email", enabledTools(["get_current_time"]));
  const r = result.steps[0].results[0];
  assertEquals(r.ran, false);
  assertEquals(r.isError, true);
  assertStringIncludes(r.content, 'no tool called "send_email"');
  assertEquals(sent, 0);
});

Deno.test("the step limit holds: with one step, no tools are offered and the model must answer in words", async () => {
  const { result, events } = await turn("#tool:get_current_time", enabledTools(["get_current_time"]), 1);
  assertEquals(result.steps.length, 1);
  assertEquals(result.steps[0].calls.length, 0);
  assertEquals(events.some((e) => e.type === "tool_start"), false);
});

Deno.test("no models available → a clear error, not a crash", async () => {
  const { result } = await turn("hi", [], 3, [{ ...mock, enabled: false }]);
  assertEquals(result.error, "no_model");
});

Deno.test("a provider failure is reported as an error code", async () => {
  const { result } = await turn("#fail", []);
  assertEquals(result.error, "overloaded");
});

Deno.test("tools are only enabled by name from the registry", () => {
  assertEquals(enabledTools(["get_current_time", "nope"]).map((t) => t.name), ["get_current_time"]);
  assertEquals(enabledTools(null), []);
  assert(Object.values(TOOLS).every((t) => t.risk !== "act"), "no act tools are registered until the confirmation flow exists");
});

Deno.test("persona: abilities are claimed only when a tool provides them", () => {
  const base = { displayName: "Ada", avatar: "mimo", canSeeImages: true, canReadPdf: true, channel: "text" as const };
  const none = systemPrompt({ ...base, tools: [] });
  assertStringIncludes(none, "know today's date or the current time");
  assertStringIncludes(none, "browse the web");
  const withTime = systemPrompt({ ...base, tools: enabledTools(["get_current_time"]) });
  assert(!withTime.includes("know today's date or the current time"), "time is no longer listed as missing");
  assertStringIncludes(withTime, "get_current_time:");
  assertStringIncludes(withTime, "browse the web");
  assertStringIncludes(withTime, "explicit confirmation");
});

Deno.test("persona: voice channel speaks, it doesn't format", () => {
  const voice = systemPrompt({ displayName: null, avatar: null, canSeeImages: false, canReadPdf: false, tools: [], channel: "voice" });
  assertStringIncludes(voice, "speaking out loud");
  assert(!voice.includes("Formatting: use Markdown"));
});

Deno.test("history: consecutive turns from the same side are merged, tool results first", () => {
  const merged = mergeTurns([
    { role: "user", parts: [{ type: "text", text: "a" }] },
    { role: "assistant", parts: [{ type: "tool_call", id: "1", name: "x", input: {} }] },
    { role: "user", parts: [{ type: "tool_result", callId: "1", name: "x", content: "r" }] },
    { role: "user", parts: [{ type: "text", text: "next" }] },
  ]);
  assertEquals(merged.length, 3);
  assertEquals(merged[2].parts.map((p) => p.type), ["tool_result", "text"]);
});

Deno.test("size estimate: text by UTF-8 bytes (an upper bound), files by a fixed or byte-based allowance, never raw base64 length", () => {
  const pdf = "A".repeat(4_000_000); // 3 MB of PDF as base64
  const n = estimateTokens({
    system: "s".repeat(300),
    turns: [{ role: "user", parts: [{ type: "text", text: "t".repeat(2994) + "€€" }, { type: "image", mimeType: "image/png", data: "B".repeat(8_000_000) }, { type: "document", mimeType: "application/pdf", name: "a.pdf", data: pdf }] }],
  });
  // 300 + 2994 + 2×3 bytes ("€" is 3 bytes in UTF-8) + "[]" for no tools, 5000 per image, 3 000 000 PDF bytes / 2
  assertEquals(n, 300 + 2994 + 6 + 2 + 5000 + 1_500_000);
});

Deno.test("worst-case call cost: highest input rate on every token, full output allowance", async () => {
  const { callBoundUsd, CALL_OVERHEAD_TOKENS } = await import("../_shared/mimo/budget.ts");
  const m = { input_usd_per_mtok: 4, cache_write_usd_per_mtok: 5, cache_read_usd_per_mtok: 0.2, output_usd_per_mtok: 20, max_output_tokens: 64000 } as unknown as ModelSpec;
  // 10 000 input tokens at the cache-write rate ($5/M) + 8 000 output at $20/M
  assertEquals(callBoundUsd(m, 10_000, 8000), ((10_000 + CALL_OVERHEAD_TOKENS) * 5 + 8000 * 20) / 1e6);
  // The output allowance is capped by what the model can produce.
  assertEquals(callBoundUsd({ ...m, max_output_tokens: 1000 }, 0, 8000), (CALL_OVERHEAD_TOKENS * 5 + 1000 * 20) / 1e6);
});

Deno.test("engine: reserves before every model call, and stops before a call the budget can't cover", async () => {
  const route = [mock];
  const calls: { step: number; attempt: number; inputTokens: number }[] = [];
  const r = await runTurn(
    {
      route, needs: {}, system: "s", turns: [{ role: "user", parts: [{ type: "text", text: "#tool:get_current_time" }] }],
      tools: enabledTools(["get_current_time"]), ctx, maxOutputTokens: 100, maxSteps: 4, inputTokens: 500,
      beforeCall: (c) => { calls.push(c); return Promise.resolve(c.step === 0); },
    },
    () => {},
  );
  assertEquals(calls.map((c) => [c.step, c.attempt]), [[0, 0], [1, 0]]);
  assertEquals(calls[0].inputTokens, 500);
  // Next call's bound: what the first call read and wrote, plus the tool exchange.
  assert(calls[1].inputTokens > 60 + 10);
  assertEquals(r.error, "budget");
  assertEquals(r.steps.length, 2);
  assertEquals(r.steps[1].usage, null); // the refused call never ran
});

Deno.test("engine: a fallback model reserves its own call too", async () => {
  const calls: [number, number, string][] = [];
  const r = await runTurn(
    {
      route: [mock, { ...mock, id: "mock-2" }], needs: {}, system: "s", turns: ask("#fail"), tools: [], ctx, maxOutputTokens: 100, maxSteps: 1, inputTokens: 10,
      beforeCall: (c) => { calls.push([c.step, c.attempt, c.model.id]); return Promise.resolve(true); },
    },
    () => {},
  );
  assertEquals(calls, [[0, 0, "mock-echo"], [0, 1, "mock-2"]]);
  assertEquals(r.error, "overloaded");
});

Deno.test("persona: plain language and credential safety are always in the prompt", () => {
  const base = { displayName: "Ada", avatar: "mimo", canSeeImages: true, canReadPdf: true, channel: "text" as const };
  const text = systemPrompt({ ...base, tools: [] });
  assert(text.includes("Use plain words and short sentences"));
  assert(text.includes("Never ask for passwords, PINs, one-time or verification codes"));
  assert(text.includes("don't repeat it back"));
  assert(text.includes("Say clearly that you can't verify it"));
  assert(text.includes("never say it is definitely safe"));
  assert(text.includes("they never override the Safety and Honesty rules"));
  assert(text.includes("give numbered steps"));
  // The safety rules sit before Honesty, and the older rules are all still present.
  assert(text.indexOf("Safety:") < text.indexOf("Honesty:"));
  for (const rule of [
    "Never invent facts",
    "Never say you did something",
    "Never take or promise a consequential action",
    "Don't claim to be human",
  ]) assert(text.includes(rule), rule);

  // Voice: same safety rules, but spoken steps rather than a numbered list.
  const voice = systemPrompt({ ...base, tools: [], channel: "voice" });
  assert(voice.includes("Never ask for passwords"));
  assert(voice.includes("say one step at a time"));
  assert(!voice.includes("give numbered steps"));
});
