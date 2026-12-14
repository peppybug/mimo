// Live check of the DEPLOYED MIMO Chat: the real site, the hosted Edge Function and a real model.
//
// Unlike chat.e2e.mjs (local stack, mock model), every message here is answered by the real model and costs money
// (a full run is roughly $0.10–0.30 with Claude Opus 5.5). It never creates or deletes accounts and never changes
// anyone's access: give it two existing test accounts, A with ai_access = true and B without.
//
// What it changes, and how it puts it back:
//   - ai_settings (requests_per_minute, daily_spend_cap_usd, max_input_tokens) for a few seconds in steps 12–14.
//     Restored in a finally block and on Ctrl-C / SIGTERM. While changed they only ever make limits stricter, so an
//     interrupted run can block chat, never overspend. It refuses to start if the settings already look like test values.
//   - Test data: the conversations and files A makes during the run are deleted at the end, pass or fail. Usage rows
//     stay (with the conversation link cleared), because they are the record of what was spent.
//
//   LIVE_USERS=users.json              {"A": {"email","password"}, "B": {"email","password"}}
//   SUPABASE_URL=https://<ref>.supabase.co
//   SUPABASE_PUBLISHABLE_KEY=sb_publishable_...   (public)
//   SUPABASE_PROJECT_REF=<ref>
//   SUPABASE_ACCESS_TOKEN=sbp_...      personal access token: reads usage and briefly changes ai_settings through the
//                                      Management API (rate limit and spend cap checks), then restores them.
//   SITE=https://peppybug.github.io/mimo  (default)
//
// node tests/live.e2e.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";

const SITE = process.env.SITE ?? "https://peppybug.github.io/mimo";
const URL_ = process.env.SUPABASE_URL;
const PK = process.env.SUPABASE_PUBLISHABLE_KEY;
const REF = process.env.SUPABASE_PROJECT_REF;
const PAT = process.env.SUPABASE_ACCESS_TOKEN;
const users = JSON.parse(fs.readFileSync(process.env.LIVE_USERS, "utf8"));
const FN = `${URL_}/functions/v1/chat`;
const SHOTS = process.env.SHOTS ?? "live-shots";
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
async function step(name, fn) {
  const t = Date.now();
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`PASS ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)`);
  } catch (e) {
    results.push({ name, ok: false, error: String(e?.message ?? e) });
    console.log(`FAIL ${name}\n     ${String(e?.message ?? e).split("\n").slice(0, 6).join("\n     ")}`);
  }
}

/** SQL through the Supabase Management API (service-level; used only for reading usage and the two settings). */
async function sql(query) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: "POST",
    headers: { authorization: `Bearer ${PAT}`, "content-type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const body = await r.json();
  if (!r.ok) throw new Error(`SQL ${r.status}: ${JSON.stringify(body).slice(0, 300)}`);
  return body;
}

async function client(u) {
  const sb = createClient(URL_, PK, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.signInWithPassword(u);
  if (error) throw error;
  return { sb, token: data.session.access_token, id: data.user.id };
}

/** Posts to the chat function and reads the server-sent events, timing each one. */
async function chat(token, body) {
  const t0 = Date.now();
  const r = await fetch(FN, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", origin: "https://peppybug.github.io" },
    body: JSON.stringify(body),
  });
  if (!r.headers.get("content-type")?.includes("text/event-stream")) return { status: r.status, json: await r.json(), events: [] };
  const events = [];
  const dec = new TextDecoder();
  let buf = "";
  for await (const chunk of r.body) {
    buf += dec.decode(chunk, { stream: true });
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const raw = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const ev = /^event: (.*)$/m.exec(raw)?.[1];
      const data = /^data: (.*)$/m.exec(raw)?.[1];
      if (ev) events.push({ event: ev, data: data ? JSON.parse(data) : null, t: Date.now() - t0 });
    }
  }
  const text = events.filter((e) => e.event === "delta").map((e) => e.data.text).join("");
  return { status: r.status, events, text, of: (n) => events.filter((e) => e.event === n) };
}

const A = await client(users.A);
const B = await client(users.B);
const original = (await sql("select requests_per_minute, daily_spend_cap_usd, max_input_tokens from public.ai_settings"))[0];
console.log(`limits before: ${JSON.stringify(original)}`);
if (Number(original.daily_spend_cap_usd) < 0.5 || original.requests_per_minute < 2 || original.max_input_tokens < 10_000) {
  console.error("These limits look like leftovers from an interrupted run. Set them back first, e.g.:\n" +
    "  update public.ai_settings set requests_per_minute = 8, daily_spend_cap_usd = 5, max_input_tokens = 200000;");
  process.exit(2);
}
const startedAt = (await sql("select now() as t"))[0].t;
const restoreLimits = () =>
  sql(`update public.ai_settings set requests_per_minute = ${original.requests_per_minute}, daily_spend_cap_usd = ${original.daily_spend_cap_usd}, max_input_tokens = ${original.max_input_tokens}`);
for (const sig of ["SIGINT", "SIGTERM"])
  process.on(sig, async () => {
    console.log(`\n${sig}: restoring limits before exiting`);
    await restoreLimits().catch((e) => console.error("RESTORE FAILED, fix by hand:", e.message));
    process.exit(130);
  });
let c1, c2, c3, aFile;

try {
  await step("1. a real model answers through the deployed function, streamed", async () => {
    const r = await chat(A.token, { text: "In two short sentences: say hello, then tell me one fact about octopuses.", timezone: "Europe/Amsterdam" });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    const err = r.of("error")[0];
    assert.ok(!err, `error event: ${JSON.stringify(err?.data)}`);
    const model = r.of("model")[0]?.data;
    const done = r.of("done")[0]?.data;
    const deltas = r.of("delta");
    c1 = r.of("meta")[0].data.conversation_id;
    console.log(`     model ${JSON.stringify(model)}; served by ${done?.model}; stop ${done?.stop}`);
    console.log(`     ${deltas.length} text chunks; first after ${deltas[0]?.t} ms, last after ${deltas.at(-1)?.t} ms, done after ${r.of("done")[0]?.t} ms`);
    console.log(`     answer: ${JSON.stringify(r.text.slice(0, 300))}`);
    assert.ok(done?.message_id, "done event with a saved message id");
    assert.match(r.text, /octop/i);
    assert.ok(deltas.length >= 2, "more than one chunk (streamed, not one block)");
    assert.ok(deltas.at(-1).t - deltas[0].t > 0, "chunks arrived over time");
    assert.ok(r.of("title")[0]?.data?.title, "a title was generated");
    console.log(`     title: ${JSON.stringify(r.of("title")[0].data.title)}`);
  });

  await step("2. history: the next turn knows the previous one", async () => {
    const r = await chat(A.token, { conversation_id: c1, text: "Which animal did you just tell me about? Answer with one word.", timezone: "Europe/Amsterdam" });
    assert.equal(r.status, 200);
    assert.ok(!r.of("error")[0], JSON.stringify(r.of("error")[0]?.data));
    console.log(`     answer: ${JSON.stringify(r.text)}`);
    assert.match(r.text, /octopus/i);
  });

  await step("3. persistence: both turns are saved and readable by their owner", async () => {
    const { data, error } = await A.sb.from("messages").select("role, status, text, model").eq("conversation_id", c1).order("created_at");
    assert.ifError(error);
    assert.deepEqual(data.map((m) => m.role), ["user", "assistant", "user", "assistant"]);
    assert.ok(data.filter((m) => m.role === "assistant").every((m) => m.status === "complete" && m.model && m.text.length > 0), JSON.stringify(data));
    const conv = await A.sb.from("conversations").select("title").eq("id", c1).single();
    assert.ok(conv.data.title);
  });

  await step("3b. stop: an answer stopped part-way is saved as stopped and costed from the provider's own numbers", async () => {
    const ctrl = new AbortController();
    const t0 = Date.now();
    const r = await fetch(FN, {
      method: "POST",
      headers: { authorization: `Bearer ${A.token}`, "content-type": "application/json", origin: "https://peppybug.github.io" },
      body: JSON.stringify({ text: "Write a 600-word story about a lighthouse keeper.", timezone: "Europe/Amsterdam" }),
      signal: ctrl.signal,
    });
    const dec = new TextDecoder();
    let buf = "";
    let conv;
    try {
      for await (const chunk of r.body) {
        buf += dec.decode(chunk, { stream: true });
        conv ??= /"conversation_id":"([^"]+)"/.exec(buf)?.[1];
        if (buf.includes("event: delta") && buf.split("event: delta").length > 4) {
          ctrl.abort();
          break;
        }
      }
    } catch {
      /* aborted */
    }
    console.log(`     stopped after ${Date.now() - t0} ms`);
    await new Promise((res) => setTimeout(res, 4000)); // the function saves after the stream ends
    const msg = await sql(`select status, length(text)::int n from public.messages where conversation_id = '${conv}' and role = 'assistant'`);
    assert.equal(msg[0]?.status, "stopped", JSON.stringify(msg));
    const u = await sql(`select input_tokens, output_tokens, estimated, cost_usd::float8 cost from public.usage_events where conversation_id = '${conv}' and kind = 'chat'`);
    console.log(`     usage: ${JSON.stringify(u)}`);
    assert.equal(u.length, 1);
    assert.equal(u[0].estimated, false, "tokens came from Anthropic's stream, not an estimate");
    assert.ok(u[0].input_tokens > 0 && u[0].cost < 0.2);
  });

  // ---- The real site, in a browser (Tokyo time zone for the tool check) ----
  const browser = await chromium.launch(
    process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {},
  );
  // Behind this sandbox's HTTPS-inspecting proxy the browser can't verify certificates itself.
  const ctx = await browser.newContext({ timezoneId: "Asia/Tokyo", ignoreHTTPSErrors: !!process.env.HTTPS_PROXY, viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const consoleErrors = [];
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && consoleErrors.push(m.text()));
  p.on("pageerror", (e) => consoleErrors.push(String(e)));
  const assistant = p.locator('li[data-role="assistant"]');
  const send = async (text) => {
    await p.fill("#chat-input", text);
    await p.getByRole("button", { name: "Send message" }).click();
  };
  const waitDone = async (n) => {
    // An answer is finished when its "via <model>" label appears.
    await assistant.nth(n).getByText(/^via /).waitFor({ timeout: 180_000 });
  };

  await step("4. the live site: sign in, reopen the saved conversation on another device", async () => {
    await p.goto(`${SITE}/signin/?next=${encodeURIComponent("/chat/")}`);
    await p.fill("#si-email", users.A.email);
    await p.fill("#si-password", users.A.password);
    await p.getByRole("button", { name: "Sign in", exact: true }).click();
    await p.waitForURL((u) => u.pathname.endsWith("/chat/"), { timeout: 60_000 });
    await p.goto(`${SITE}/chat/?c=${c1}`);
    await assistant.nth(1).getByText(/octopus/i).first().waitFor({ timeout: 60_000 });
    await assistant.first().getByText(/via Claude/).waitFor();
    await p.screenshot({ path: `${SHOTS}/1-history.png` });
  });

  await step("5. the live site streams a new answer into the page", async () => {
    await p.getByRole("button", { name: "New chat" }).click();
    await send("Count from 1 to 30 in words, comma separated.");
    // Sample the answer while it's being written: it should grow in several visible steps.
    const lengths = [];
    const until = Date.now() + 120_000;
    while (Date.now() < until) {
      lengths.push((await assistant.first().innerText().catch(() => "")).length);
      if (await assistant.first().getByText(/^via /).count()) break;
      await p.waitForTimeout(150);
    }
    const distinct = new Set(lengths.filter((n) => n > 0)).size;
    console.log(`     visible answer length grew through ${distinct} different sizes`);
    assert.ok(distinct >= 3, "the answer appeared progressively");
    await waitDone(0);
    await assistant.first().getByText(/thirty/i).waitFor();
    c2 = new URL(p.url()).searchParams.get("c");
    assert.ok(c2);
  });

  await step("6. files: an image, a PDF and a text file are uploaded and read by the model", async () => {
    // Make real files the model has to read: text drawn in an image, and a one-page PDF.
    const fp = await ctx.newPage();
    await fp.setContent('<body style="margin:0;background:#fff"><div style="font:bold 64px sans-serif;padding:40px;color:#5b21b6">PURPLE 42</div></body>');
    const png = await fp.screenshot({ clip: { x: 0, y: 0, width: 520, height: 160 } });
    await fp.setContent('<body style="font:20px sans-serif;padding:40px"><h1>Invoice</h1><p>Total due: 318 euros</p></body>');
    const pdf = await fp.pdf({ format: "A6" });
    await fp.close();
    await p.getByRole("button", { name: "New chat" }).click();
    await p.setInputFiles('input[type="file"]', [
      { name: "label.png", mimeType: "image/png", buffer: png },
      { name: "invoice.pdf", mimeType: "application/pdf", buffer: pdf },
      { name: "note.txt", mimeType: "text/plain", buffer: Buffer.from("The secret word is pineapple.") },
    ]);
    await p.getByRole("list", { name: "Files to send" }).getByText("note.txt").waitFor();
    await p.waitForFunction(() => !document.querySelector('[aria-label="Files to send"] .animate-spin'), null, { timeout: 60_000 });
    await send("Answer in one line: the word and number in the image, the invoice total, and the secret word in the note.");
    await waitDone(0);
    const answer = await assistant.first().innerText();
    console.log(`     answer: ${JSON.stringify(answer.slice(0, 300))}`);
    assert.match(answer, /42/);
    assert.match(answer, /318/);
    assert.match(answer, /pineapple/i);
    await p.locator('li[data-role="user"] img[alt="label.png"]').waitFor();
    await p.screenshot({ path: `${SHOTS}/2-files.png` });
    c3 = new URL(p.url()).searchParams.get("c");
    const { data } = await A.sb.from("attachments").select("storage_path, name").order("created_at");
    assert.equal(data.length, 3);
    assert.ok(data.every((f) => f.storage_path.startsWith(`${A.id}/`)), "stored in the owner's own folder");
    aFile = data[0].storage_path;
  });

  await step("7. tool calling: the real model uses the time tool with the browser's time zone", async () => {
    await p.getByRole("button", { name: "New chat" }).click();
    await send("What's the exact local time where I am right now? Check it, don't guess.");
    const trail = p.getByRole("list", { name: "What MIMO did" });
    await trail.locator('[data-tool="get_current_time"][data-status="done"]').waitFor({ timeout: 120_000 });
    await waitDone(0);
    const answer = await assistant.first().innerText();
    console.log(`     answer: ${JSON.stringify(answer.slice(0, 300))}`);
    const tokyo = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
    const hour = Number(tokyo.slice(0, 2));
    const hours = [hour, (hour + 23) % 24, (hour + 1) % 24].flatMap((h) => [String(h), String(h).padStart(2, "0"), String(h % 12 || 12)]);
    assert.ok(hours.some((h) => new RegExp(`\\b${h}[:.]\\d\\d`).test(answer)) || /tokyo|JST/i.test(answer), `answer should give Tokyo time (~${tokyo})`);
    const conv = new URL(p.url()).searchParams.get("c");
    const { data } = await A.sb.from("messages").select("steps").eq("conversation_id", conv).eq("role", "assistant").single();
    const calls = (data.steps ?? []).flatMap((s) => s.calls ?? s.tool_calls ?? []);
    console.log(`     saved steps: ${JSON.stringify(data.steps).slice(0, 300)}`);
    assert.ok(JSON.stringify(data.steps).includes("get_current_time") && JSON.stringify(data.steps).includes("Asia/Tokyo"), "tool step saved with the time zone");
    void calls;
    await p.reload();
    await trail.getByText("Checked the time").waitFor();
    await p.screenshot({ path: `${SHOTS}/3-tool.png` });
  });

  await step("8. no errors in the browser console", async () => {
    assert.deepEqual(consoleErrors, []);
  });
  await browser.close();

  await step("9. isolation: user B can't read A's conversations, messages, files or usage", async () => {
    for (const t of ["conversations", "messages", "attachments", "usage_events"]) {
      const { data, error } = await B.sb.from(t).select("*").eq("user_id", A.id);
      assert.ok(error || data.length === 0, `${t}: B saw ${data?.length} of A's rows`);
    }
    const byId = await B.sb.from("messages").select("id").eq("conversation_id", c1);
    assert.equal(byId.data.length, 0);
    const dl = await B.sb.storage.from("attachments").download(aFile);
    assert.ok(dl.error, "B can't download A's file");
    const signed = await B.sb.storage.from("attachments").createSignedUrl(aFile, 60);
    assert.ok(signed.error, "B can't sign a link to A's file");
    const list = await B.sb.storage.from("attachments").list(A.id);
    assert.equal(list.data?.length ?? 0, 0, "B can't list A's folder");
    const up = await B.sb.storage.from("attachments").upload(`${A.id}/planted.txt`, new Blob(["x"]), { contentType: "text/plain" });
    assert.ok(up.error, "B can't write into A's folder");
    const r = await chat(B.token, { conversation_id: c1, text: "hi" });
    assert.equal(r.status, 403, "B (not a tester) is refused before any model call");
  });

  await step("10. the function checks ownership: A can't post into or attach another user's data", async () => {
    // A conversation and file record owned by B, made server-side (B has no chat access).
    const [{ id: bConv }] = await sql(`insert into public.conversations (user_id, title) values ('${B.id}', 'B private') returning id`);
    const [{ id: bFile }] = await sql(
      `insert into public.attachments (user_id, storage_path, name, mime_type, size_bytes) values ('${B.id}', '${B.id}/x.txt', 'x.txt', 'text/plain', 1) returning id`,
    );
    try {
      const r1 = await chat(A.token, { conversation_id: bConv, text: "hi" });
      assert.equal(r1.status, 404, `post into B's conversation: ${r1.status}`);
      const r2 = await chat(A.token, { text: "read this", attachment_ids: [bFile] });
      assert.equal(r2.status, 400, `attach B's file: ${r2.status}`);
      assert.equal(r2.json.error.code, "bad_attachment");
      const msgs = await sql(`select count(*)::int n from public.messages where conversation_id = '${bConv}'`);
      assert.equal(msgs[0].n, 0);
    } finally {
      await sql(`delete from public.attachments where id = '${bFile}'; delete from public.conversations where id = '${bConv}'`);
    }
  });

  await step("11. costs: every model call is recorded, and the cost matches tokens × the registry's prices", async () => {
    const rows = await sql(`
      select u.kind, u.model, u.input_tokens, u.output_tokens, u.cache_read_tokens, u.cache_write_tokens, u.units, u.cost_usd::float8 cost, u.estimated,
        round(((u.input_tokens * m.input_usd_per_mtok + u.output_tokens * m.output_usd_per_mtok
          + u.cache_read_tokens * coalesce(m.cache_read_usd_per_mtok, m.input_usd_per_mtok)
          + u.cache_write_tokens * coalesce(m.cache_write_usd_per_mtok, m.input_usd_per_mtok)) / 1e6)::numeric, 6)::float8 expected
      from public.usage_events u left join public.ai_models m on m.id = u.model
      where u.user_id = '${A.id}' and u.created_at >= '${startedAt}' order by u.created_at`);
    for (const r of rows) console.log(`     ${r.kind.padEnd(5)} ${String(r.model).padEnd(18)} in ${r.input_tokens} out ${r.output_tokens} cache r/w ${r.cache_read_tokens}/${r.cache_write_tokens} $${r.cost}${r.kind !== "tool" ? ` (expected $${r.expected})` : ""}${r.estimated ? " estimated" : ""}`);
    const total = rows.reduce((s, r) => s + r.cost, 0);
    console.log(`     total recorded for this run: $${total.toFixed(4)}`);
    const chats = rows.filter((r) => r.kind === "chat");
    assert.ok(chats.length >= 6, `expected at least 6 chat rows, got ${chats.length}`);
    assert.ok(rows.some((r) => r.kind === "title"), "title rows");
    assert.ok(rows.some((r) => r.kind === "tool"), "tool row");
    for (const r of rows.filter((r) => r.kind !== "tool")) {
      assert.ok(r.input_tokens > 0 && r.output_tokens > 0, `tokens reported: ${JSON.stringify(r)}`);
      assert.ok(Math.abs(r.cost - r.expected) < 0.000002, `cost ${r.cost} vs ${r.expected}`);
      assert.equal(r.estimated, false);
    }
    const dash = await A.sb.rpc("ai_my_usage").then((x) => x, () => ({ error: "n/a" }));
    if (!dash.error) console.log(`     dashboard usage: ${JSON.stringify(dash.data)}`);
  });

  await step("12. rate limit: over the per-minute limit the function refuses before calling a model", async () => {
    const [{ n }] = await sql(`select count(*)::int n from public.ai_requests where user_id = '${A.id}' and outcome = 'admitted' and created_at > now() - interval '1 minute'`);
    await sql(`update public.ai_settings set requests_per_minute = ${Math.max(n, 1)}`);
    if (n === 0) await chat(A.token, { conversation_id: c2, text: "Say OK." }); // fills the one allowed slot
    const before = await sql(`select count(*)::int n from public.messages where user_id = '${A.id}'`);
    const r = await chat(A.token, { conversation_id: c2, text: "This one should be refused." });
    assert.equal(r.status, 429, JSON.stringify(r.json));
    assert.equal(r.json.error.code, "rate_limited");
    const after = await sql(`select count(*)::int n from public.messages where user_id = '${A.id}'`);
    assert.equal(after[0].n, before[0].n, "nothing saved, no model call");
  });

  await step("13. daily spend cap: once today's spend reaches it, chat pauses for everyone", async () => {
    await sql(`update public.ai_settings set requests_per_minute = ${original.requests_per_minute}, daily_spend_cap_usd = 0.0001`);
    const r = await chat(A.token, { conversation_id: c2, text: "This one should be paused." });
    assert.equal(r.status, 503, JSON.stringify(r.json));
    assert.equal(r.json.error.code, "paused");
  });

  await step("14. size limit: a request over max_input_tokens is refused before any model call, and nothing is kept", async () => {
    await sql(`update public.ai_settings set daily_spend_cap_usd = ${original.daily_spend_cap_usd}, max_input_tokens = 50`);
    const before = await sql(`select (select count(*)::int from public.messages where user_id = '${A.id}') m, (select count(*)::int from public.usage_events where user_id = '${A.id}') u`);
    const r = await chat(A.token, { conversation_id: c2, text: "A message that is clearly longer than fifty tokens once the system prompt is counted." });
    assert.equal(r.status, 413, JSON.stringify(r.json));
    assert.equal(r.json.error.code, "too_large");
    const after = await sql(`select (select count(*)::int from public.messages where user_id = '${A.id}') m, (select count(*)::int from public.usage_events where user_id = '${A.id}') u`);
    assert.deepEqual(after, before, "no message saved and no cost recorded");
  });

  await step("15. every request of this run was settled, and none cost more than it reserved", async () => {
    const rows = await sql(`select id, reserved_usd::float8 reserved, actual_usd::float8 actual, result, error_code, settled_at is not null settled
      from public.ai_requests where user_id = '${A.id}' and outcome = 'admitted' and created_at >= '${startedAt}' order by id`);
    assert.ok(rows.length > 0, "requests were logged");
    for (const r of rows) {
      assert.ok(r.settled, `request ${r.id} settled`);
      assert.ok(r.actual <= r.reserved + 1e-6, `request ${r.id}: actual $${r.actual} within its reservation $${r.reserved}`);
    }
    const total = rows.reduce((s, r) => s + r.actual, 0);
    const worst = Math.max(...rows.map((r) => r.actual / Math.max(r.reserved, 1e-9)));
    console.log(`     ${rows.length} requests, $${total.toFixed(4)} actual; highest actual/reserved ratio ${(worst * 100).toFixed(1)}%`);
  });
} finally {
  await restoreLimits();
  const after = (await sql("select requests_per_minute, daily_spend_cap_usd, max_input_tokens from public.ai_settings"))[0];
  const restored = JSON.stringify(after) === JSON.stringify(original);
  console.log(`limits restored: ${JSON.stringify(after)}${restored ? "" : "  <-- NOT the original values, fix by hand"}`);
  results.push({ name: "limits restored", ok: restored });
  // Test data: this run's conversations (messages go with them) and A's files. Usage rows stay as the spend record.
  const { data: files } = await A.sb.from("attachments").select("storage_path").gte("created_at", startedAt);
  if (files?.length) await A.sb.storage.from("attachments").remove(files.map((f) => f.storage_path));
  await A.sb.from("attachments").delete().gte("created_at", startedAt);
  await A.sb.from("conversations").delete().gte("created_at", startedAt);
  const left = await sql(`select (select count(*)::int from public.conversations where user_id = '${A.id}' and created_at >= '${startedAt}') c,
    (select count(*)::int from public.attachments where user_id = '${A.id}' and created_at >= '${startedAt}') f`);
  console.log(`test data left behind: ${JSON.stringify(left[0])}`);
  void c3;
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
