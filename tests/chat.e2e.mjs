// Run against the LOCAL stack only (it creates and deletes accounts and changes local AI settings). See docs/AI.md, "Testing".
// End-to-end chat tests: real browser, real local Supabase (Auth, Postgres, Storage) and the real chat Edge Function,
// answered by the local-only mock model (MIMO_ENABLE_MOCK_PROVIDER=true) so nothing is sent to a paid API.
import { chromium, devices } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const SITE = process.env.SITE ?? "http://127.0.0.1:3100";
const API = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const FN = process.env.FUNCTIONS_URL ?? "http://127.0.0.1:8000";
// The Supabase CLI's fixed local publishable key (public; it only works against the local stack).
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
// The local stack's secret key, from `npx supabase status` ("Secret key"). Never point this at the hosted project.
const SECRET = process.env.SUPABASE_SECRET_KEY;
if (!SECRET) throw new Error("Set SUPABASE_SECRET_KEY to the LOCAL secret key shown by `npx supabase status`.");
const SHOTS = process.argv[2] ?? "./shots-chat";
mkdirSync(SHOTS, { recursive: true });

const run = Date.now().toString(36);
const A = { email: `ada.chat.${run}@example.test`, password: "lavender42", name: "Ada" };
const B = { email: `bo.chat.${run}@example.test`, password: "purple123", name: "Bo" };
const results = [];
const consoleErrors = [];
let page;
const log = (ok, name, extra = "") => {
  results.push({ ok, name });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);
};
async function step(name, fn) {
  try {
    await fn();
    log(true, name);
  } catch (e) {
    log(false, name, e.message.split("\n")[0]);
    await page?.screenshot({ path: `${SHOTS}/FAIL-${results.length}.png` }).catch(() => {});
    if (process.env.STRICT) throw e;
  }
}
const shot = (p, name) => p.screenshot({ path: `${SHOTS}/${name}.png` });

// ---------- REST helpers ----------
const admin = (path, { method = "GET", body } = {}) =>
  fetch(`${API}${path}`, {
    method,
    headers: { apikey: SECRET, Authorization: `Bearer ${SECRET}`, "content-type": "application/json", Prefer: "return=representation" },
    body: body && JSON.stringify(body),
  }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));
async function createUser(u) {
  const r = await admin("/auth/v1/admin/users", { method: "POST", body: { email: u.email, password: u.password, email_confirm: true, user_metadata: { display_name: u.name } } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  u.id = r.body.id;
}
const setAccess = (u, on) => admin(`/rest/v1/profiles?id=eq.${u.id}`, { method: "PATCH", body: { ai_access: on } });
const setSettings = (patch) => admin(`/rest/v1/ai_settings?id=eq.true`, { method: "PATCH", body: patch });
async function token(u) {
  const r = await fetch(`${API}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: JSON.stringify({ email: u.email, password: u.password }) });
  return (await r.json()).access_token;
}
const rest = (path, jwt, { method = "GET", body } = {}) =>
  fetch(`${API}/rest/v1/${path}`, {
    method,
    headers: { apikey: KEY, Authorization: `Bearer ${jwt}`, "content-type": "application/json", Prefer: "return=representation" },
    body: body && JSON.stringify(body),
  }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));
const chat = (jwt, body) =>
  fetch(`${FN}/chat`, { method: "POST", headers: { apikey: KEY, "content-type": "application/json", ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) }, body: JSON.stringify(body) }).then(
    async (r) => ({ status: r.status, text: await r.text() }),
  );

// ---------- browser ----------
const browser = await chromium.launch();
async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, ...opts });
  await ctx.addInitScript(() => localStorage.setItem("mimo-consent", JSON.stringify({ v: 1, at: new Date().toISOString(), analytics: false })));
  const p = await ctx.newPage();
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && consoleErrors.push(m.text()));
  p.on("pageerror", (e) => consoleErrors.push(String(e)));
  return { ctx, page: p };
}
async function signIn(p, u, next = "/chat/") {
  await p.goto(`${SITE}/signin/?next=${encodeURIComponent(next)}`);
  await p.fill("#si-email", u.email);
  await p.fill("#si-password", u.password);
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.waitForURL((url) => url.pathname === next);
}
const assistant = (p) => p.locator('li[data-role="assistant"]');
async function send(p, text) {
  await p.fill("#chat-input", text);
  await p.getByRole("button", { name: "Send message" }).click();
}
const convId = (p) => new URL(p.url()).searchParams.get("c");

await createUser(A);
await createUser(B);
const original = (await admin("/rest/v1/ai_settings?select=*")).body[0];
// The suite sends far more than a person would in a minute; step 12 tests the limit itself. Restored at the end.
const TEST_RPM = 100;
await setSettings({ requests_per_minute: TEST_RPM });

// ---------- 1. access ----------
await step("1. no tester access → honest private-testing screen, and the function refuses (403)", async () => {
  const { ctx, page: p } = await newPage();
  page = p;
  await signIn(p, B);
  await p.getByRole("heading", { name: "MIMO chat isn't open to everyone yet" }).waitFor();
  assert.equal(await p.locator("#chat-input").count(), 0, "no composer without access");
  await shot(p, "gate");
  const r = await chat(await token(B), { text: "hi" });
  assert.equal(r.status, 403);
  assert.match(r.text, /no_access/);
  await ctx.close();
});

await step("2. function without a valid session → 401", async () => {
  assert.equal((await chat(null, { text: "hi" })).status, 401);
  assert.equal((await chat("not-a-jwt", { text: "hi" })).status, 401);
});

// ---------- 2. chat ----------
await setAccess(A, true);
const { ctx: ctxA, page: pA } = await newPage();
page = pA;
let first;

await step("3. tester: welcome → send → streamed reply, saved conversation, title, model shown", async () => {
  await signIn(pA, A);
  await pA.getByRole("heading", { name: /What shall we figure out\?/ }).waitFor();
  await shot(pA, "welcome");
  await send(pA, "Hello MIMO, plan my weekend");
  await assistant(pA).first().getByText("You said: Hello MIMO, plan my weekend").waitFor();
  await pA.getByText("via Local test model").waitFor();
  await pA.waitForFunction(() => new URL(location.href).searchParams.get("c"));
  first = convId(pA);
  await pA.getByRole("navigation", { name: "Your conversations" }).getByText(/Mock title:.*Hello MIMO/).waitFor();
  assert.ok(await pA.locator(".md-code").count(), "code block rendered with highlighting");
  assert.ok(await pA.locator(".md strong").count(), "markdown bold rendered");
  await shot(pA, "first-reply");
  const msgs = await rest(`messages?conversation_id=eq.${first}&select=role,status,model&order=created_at`, await token(A));
  assert.deepEqual(msgs.body.map((m) => `${m.role}:${m.status}`), ["user:complete", "assistant:complete"]);
});

await step("4. second turn gets the history (model sees 2 user turns)", async () => {
  await send(pA, "And on Sunday?");
  await assistant(pA).nth(1).getByText("(turn 2)").waitFor();
  await assistant(pA).nth(1).getByText("via Local test model").waitFor();
});

await step("5. reload restores the conversation; another device sees it too", async () => {
  await pA.reload();
  await assistant(pA).nth(1).getByText("You said: And on Sunday?").waitFor();
  const { ctx, page: p } = await newPage({ ...devices["iPhone 13"] });
  await signIn(p, A, "/chat/");
  await p.goto(`${SITE}/chat/?c=${first}`);
  await assistant(p).nth(1).getByText("You said: And on Sunday?").waitFor();
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 0, `no sideways scroll on mobile (${overflow}px)`);
  await shot(p, "mobile-conversation");
  await p.getByRole("button", { name: "Show conversations" }).click();
  await p.getByRole("navigation", { name: "Your conversations" }).getByText(/Mock title:.*Hello MIMO/).waitFor();
  await p.waitForTimeout(500);
  await shot(p, "mobile-drawer");
  await ctx.close();
});

await step("6. stop mid-answer → saved as stopped → 'Try again' answers again", async () => {
  await pA.getByRole("button", { name: "New chat" }).click();
  await pA.waitForURL(`${SITE}/chat/`);
  await send(pA, "#slow tell me a long story");
  await assistant(pA).first().getByText("Mock reply").waitFor();
  await pA.getByRole("button", { name: "Stop answering" }).click();
  await assistant(pA).first().getByText("Stopped.").waitFor();
  const id = convId(pA);
  await pA.waitForTimeout(1500);
  const msgs = await rest(`messages?conversation_id=eq.${id}&select=role,status&order=created_at`, await token(A));
  assert.deepEqual(msgs.body.map((m) => `${m.role}:${m.status}`), ["user:complete", "assistant:stopped"]);
  await pA.getByRole("button", { name: "Try again" }).click();
  let after = [];
  for (let i = 0; i < 40; i++) {
    after = (await rest(`messages?conversation_id=eq.${id}&select=role,status&order=created_at`, await token(A))).body.map((m) => `${m.role}:${m.status}`);
    if (after.join() === "user:complete,assistant:complete") break;
    await pA.waitForTimeout(500);
  }
  assert.deepEqual(after, ["user:complete", "assistant:complete"]);
  await assistant(pA).first().getByText("via Local test model").waitFor();
});

await step("7. provider failure → error card with retry; failure saved as error, not as an answer", async () => {
  await pA.getByRole("button", { name: "New chat" }).click();
  await send(pA, "please #fail now");
  await pA.getByRole("alert").filter({ hasText: /busy|unavailable|try again/i }).first().waitFor();
  await shot(pA, "error");
  const id = convId(pA);
  const msgs = await rest(`messages?conversation_id=eq.${id}&select=role,status,text&order=created_at`, await token(A));
  assert.deepEqual(msgs.body.map((m) => `${m.role}:${m.status}`), ["user:complete", "assistant:error"]);
  assert.equal(msgs.body[1].text, "");
  assert.ok(await pA.getByRole("button", { name: "Try again" }).count());
});

await step("8. files: text + image upload, sent to the model, thumbnail shown, stored in own folder", async () => {
  await pA.getByRole("button", { name: "New chat" }).click();
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await pA.setInputFiles('input[type="file"]', [
    { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("Buy oat milk") },
    { name: "dot.png", mimeType: "image/png", buffer: png },
  ]);
  await pA.getByRole("list", { name: "Files to send" }).getByText("notes.txt").waitFor();
  await pA.waitForFunction(() => !document.querySelector('[aria-label="Files to send"] .animate-spin'));
  await send(pA, "What's in these?");
  await assistant(pA).first().getByText(/image \(image\/png/).waitFor();
  // The text file is inlined into the message the model receives.
  await assistant(pA).first().getByText(/Buy oat milk/).waitFor();
  await pA.locator('li[data-role="user"] img[alt="dot.png"]').waitFor();
  await shot(pA, "files");
  const files = await rest("attachments?select=storage_path,name", await token(A));
  assert.equal(files.body.length, 2);
  assert.ok(files.body.every((f) => f.storage_path.startsWith(A.id + "/")));
});

await step("8b. tools: MIMO checks the time with the person's own time zone, shows it did, and remembers it", async () => {
  const { ctx, page: p } = await newPage({ timezoneId: "Asia/Tokyo" });
  page = p; // failure screenshots show this page
  await signIn(p, A);
  await send(p, "What time is it? #tool:get_current_time");
  const trail = p.getByRole("list", { name: "What MIMO did" });
  await trail.locator('[data-tool="get_current_time"][data-status="done"]').getByText("Checked the time").waitFor();
  await assistant(p).first().getByText(/Tool get_current_time said: .*Asia\/Tokyo/).waitFor();
  await shot(p, "tool");
  const id = convId(p);
  const saved = await rest(`messages?conversation_id=eq.${id}&role=eq.assistant&select=steps,text`, await token(A));
  const steps = saved.body[0].steps;
  assert.equal(steps[0].calls[0].name, "get_current_time");
  assert.match(steps[0].results[0].content, /Asia\/Tokyo/);
  const usage = await rest(`usage_events?conversation_id=eq.${id}&select=kind,model,units&order=id`, await token(A));
  const kinds = usage.body.map((u) => `${u.kind}:${u.model}`);
  assert.deepEqual(kinds.filter((k) => !k.startsWith("title")), ["chat:mock-echo", "tool:get_current_time", "chat:mock-echo"], JSON.stringify(usage.body));
  assert.equal(usage.body.find((u) => u.kind === "tool").units, 1);
  // persists after reload
  await p.reload();
  await p.getByRole("list", { name: "What MIMO did" }).getByText("Checked the time").waitFor();
  // Follow-up in the same conversation: the earlier tool round trip is replayed as history, so the model sees
  // user → assistant(tool call) → user(tool result) → assistant → user: 3 user turns.
  await send(p, "thanks");
  await assistant(p).nth(1).getByText("(turn 3)").waitFor();
  await ctx.close();
  page = pA;
});

await step("9. too-large file is refused before upload", async () => {
  await pA.setInputFiles('input[type="file"]', [{ name: "big.txt", mimeType: "text/plain", buffer: Buffer.alloc(10 * 1024 * 1024 + 1, 97) }]);
  await pA.getByText("Larger than 10 MB").waitFor();
  await pA.getByRole("button", { name: "Remove big.txt" }).click();
});

await step("10. rename and delete conversations (and the delete removes its files)", async () => {
  const nav = pA.getByRole("navigation", { name: "Your conversations" });
  await pA.goto(`${SITE}/chat/?c=${first}`);
  await assistant(pA).first().waitFor();
  await nav.getByRole("button", { name: /^Options for Mock title:.*Hello/ }).click();
  await pA.getByRole("button", { name: "Rename" }).click();
  await pA.fill(`#rn-${first}`, "Weekend plans");
  await pA.getByRole("button", { name: "Save name" }).click();
  await nav.getByText("Weekend plans").waitFor();
  const t = await rest(`conversations?id=eq.${first}&select=title`, await token(A));
  assert.equal(t.body[0].title, "Weekend plans");
  // delete the conversation with files
  const withFiles = (await rest("messages?attachment_ids=neq.{}&select=conversation_id", await token(A))).body[0].conversation_id;
  const row = nav.locator("li", { has: pA.locator(`button[aria-label^="Options for"]`) }).filter({ hasText: /Mock title:.*What's in/ });
  await row.getByRole("button", { name: /^Options for/ }).click();
  await pA.getByRole("button", { name: "Delete" }).click();
  await pA.getByRole("button", { name: "Delete", exact: true }).click();
  await nav.getByText(/Mock title:.*What's in/).waitFor({ state: "detached" });
  const gone = await rest(`conversations?id=eq.${withFiles}&select=id`, await token(A));
  assert.equal(gone.body.length, 0);
  assert.equal((await rest(`messages?conversation_id=eq.${withFiles}&select=id`, await token(A))).body.length, 0);
  assert.equal((await rest("attachments?select=id", await token(A))).body.length, 0, "attachment rows removed");
  const objs = await admin(`/storage/v1/object/list/attachments`, { method: "POST", body: { prefix: A.id, limit: 100 } });
  assert.equal(objs.body.length, 0, "storage files removed");
});

// ---------- 3. isolation ----------
await step("11. isolation: another user can't read, write into, or download someone else's chat", async () => {
  await setAccess(B, true);
  const jb = await token(B);
  assert.equal((await rest(`conversations?id=eq.${first}&select=id`, jb)).body.length, 0);
  assert.equal((await rest(`messages?conversation_id=eq.${first}&select=id`, jb)).body.length, 0);
  assert.equal((await rest(`usage_events?user_id=eq.${A.id}&select=id`, jb)).body.length, 0);
  const r = await chat(jb, { conversation_id: first, text: "let me in" });
  assert.equal(r.status, 404, "posting into another user's conversation");
  const retry = await chat(jb, { conversation_id: first, retry: true });
  assert.equal(retry.status, 404, "retrying another user's conversation");
  // no direct writes to messages or usage
  assert.ok((await rest("messages", jb, { method: "POST", body: { conversation_id: first, user_id: B.id, role: "user", text: "x" } })).status >= 400);
  assert.ok((await rest("usage_events", jb, { method: "POST", body: { user_id: B.id, kind: "chat", provider: "x", model: "x" } })).status >= 400);
  // can't upgrade own access
  await rest(`profiles?id=eq.${B.id}`, jb, { method: "PATCH", body: { ai_access: false, plan: "pro" } });
  const prof = await admin(`/rest/v1/profiles?id=eq.${B.id}&select=ai_access,plan`);
  assert.deepEqual(prof.body[0], { ai_access: true, plan: "free" });
  // storage: upload a file as A, then B tries to read/list/overwrite it
  const ja = await token(A);
  const path = `${A.id}/${crypto.randomUUID()}/secret.txt`;
  const up = await fetch(`${API}/storage/v1/object/attachments/${path}`, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${ja}`, "content-type": "text/plain" }, body: "A's secret" });
  assert.equal(up.status, 200);
  const dl = await fetch(`${API}/storage/v1/object/attachments/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${jb}` } });
  assert.ok(dl.status >= 400, `B download status ${dl.status}`);
  const list = await fetch(`${API}/storage/v1/object/list/attachments`, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${jb}`, "content-type": "application/json" }, body: JSON.stringify({ prefix: A.id }) });
  assert.deepEqual(await list.json(), []);
  const put = await fetch(`${API}/storage/v1/object/attachments/${A.id}/x/evil.txt`, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${jb}`, "content-type": "text/plain" }, body: "x" });
  assert.ok(put.status >= 400, "B can't write into A's folder");
  // B can't attach A's file row to their own message
  const fake = await rest("attachments", jb, { method: "POST", body: { storage_path: path, name: "s", mime_type: "text/plain", size_bytes: 1 } });
  assert.ok(fake.status >= 400, "attachment row must point into own folder");
  await fetch(`${API}/storage/v1/object/attachments/${path}`, { method: "DELETE", headers: { apikey: KEY, Authorization: `Bearer ${ja}` } });
});

// ---------- 4. limits ----------
await step("12. rate limit → 429 with a clear message, and the typed message is kept", async () => {
  await setSettings({ requests_per_minute: 0 });
  await pA.getByRole("button", { name: "New chat" }).click();
  await send(pA, "one more please");
  await pA.getByRole("alert").filter({ hasText: "That's a lot of messages" }).waitFor();
  assert.equal(await pA.inputValue("#chat-input"), "one more please");
  await setSettings({ requests_per_minute: TEST_RPM });
});

await step("13. daily spend cap reached → paused (503) for everyone", async () => {
  await setSettings({ daily_spend_cap_usd: 0 });
  const r = await chat(await token(A), { text: "hi" });
  assert.equal(r.status, 503);
  assert.match(r.text, /paused/);
  await setSettings({ daily_spend_cap_usd: original.daily_spend_cap_usd });
});

await step("14. oversized message refused server-side (413/400)", async () => {
  const r = await chat(await token(A), { text: "x".repeat(original.max_input_chars + 1) });
  assert.ok([400, 413].includes(r.status), `status ${r.status}`);
});

// ---------- 5. usage + dashboard ----------
await step("15. usage is recorded per user and shown in the dashboard", async () => {
  const ev = await rest("usage_events?select=kind,model,input_tokens,output_tokens,cost_usd,estimated", await token(A));
  assert.ok(ev.body.some((e) => e.kind === "chat" && e.model === "mock-echo" && e.input_tokens > 0 && Number(e.cost_usd) > 0));
  assert.ok(ev.body.some((e) => e.kind === "title"));
  await pA.goto(`${SITE}/account/`);
  const panel = pA.getByTestId("usage-panel");
  await panel.getByText("You're a tester").waitFor();
  const n = Number((await pA.getByTestId("usage-conversations").innerText()).replace(/\D/g, ""));
  assert.ok(n >= 3, `conversations this month: ${n}`);
  await pA.getByTestId("conversation-list").getByText("Weekend plans").waitFor();
  await shot(pA, "dashboard");
  await pA.goto(`${SITE}/account/chats/`);
  await pA.getByTestId("conversation-list").getByText("Weekend plans").click();
  await pA.waitForURL(`${SITE}/chat/?c=${first}`);
  await assistant(pA).first().waitFor();
});

await step("15b. 'Download my data' includes conversations, messages, files and usage, and no tokens", async () => {
  await pA.goto(`${SITE}/account/settings/`);
  const [dl] = await Promise.all([pA.waitForEvent("download"), pA.getByRole("button", { name: "Download my data" }).click()]);
  const json = JSON.parse(await (await import("node:fs/promises")).readFile(await dl.path(), "utf8"));
  const weekend = json.conversations.find((c) => c.title === "Weekend plans");
  assert.ok(weekend, "conversation exported");
  assert.ok(weekend.messages.some((m) => m.text.includes("And on Sunday?")), "messages exported");
  assert.ok(json.usage.length > 0, "usage exported");
  assert.ok(Array.isArray(json.files));
  assert.doesNotMatch(JSON.stringify(json), /access_token|refresh_token|eyJ/);
});

await step("16. no console errors on the chat pages", async () => {
  assert.deepEqual(consoleErrors.filter((e) => !/\b(401|403|404|429|503)\b/.test(e)), []);
});

await step("17. deleting the account deletes its chats and files", async () => {
  // put one file back so there's something to clean up
  await pA.goto(`${SITE}/chat/`);
  await pA.setInputFiles('input[type="file"]', [{ name: "keep.txt", mimeType: "text/plain", buffer: Buffer.from("bye") }]);
  await pA.waitForFunction(() => document.querySelector('[aria-label="Files to send"]') && !document.querySelector('[aria-label="Files to send"] .animate-spin'));
  await send(pA, "last one");
  await assistant(pA).first().getByText("via Local test model").waitFor();
  await pA.goto(`${SITE}/account/security/`);
  await pA.getByRole("button", { name: "Delete my account" }).click();
  await pA.fill("#del-confirm", "DELETE");
  await pA.getByRole("dialog").getByRole("button", { name: "Delete forever" }).click();
  await pA.waitForURL(`${SITE}/goodbye/`);
  const objs = await admin(`/storage/v1/object/list/attachments`, { method: "POST", body: { prefix: A.id, limit: 100 } });
  assert.equal(objs.body.length, 0, "storage folder empty");
  const left = await admin(`/rest/v1/conversations?user_id=eq.${A.id}&select=id`);
  assert.equal(left.body.length, 0, "conversations removed");
});

await setSettings({ requests_per_minute: original.requests_per_minute, daily_spend_cap_usd: original.daily_spend_cap_usd });
await admin(`/auth/v1/admin/users/${B.id}`, { method: "DELETE" });
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
