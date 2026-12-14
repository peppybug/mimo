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

Deno.test("size estimate: text by characters, files by a fixed or byte-based allowance, never raw base64 length", () => {
  const pdf = "A".repeat(4_000_000); // 3 MB of PDF as base64
  const n = estimateTokens({
    system: "s".repeat(300),
    turns: [{ role: "user", parts: [{ type: "text", text: "t".repeat(3000) }, { type: "image", mimeType: "image/png", data: "B".repeat(8_000_000) }, { type: "document", mimeType: "application/pdf", name: "a.pdf", data: pdf }] }],
  });
  // 3300 chars / 3 + 1600 per image + 3 000 000 bytes / 8
  assertEquals(n, 1100 + 1 + 1600 + 375_000);
});
