// Spending protection, tester access and monitoring, against the LOCAL stack with the mock model (no paid calls).
//
//   npx supabase start && npx supabase db reset
//   (cd supabase/functions && deno run -A --env-file=<env with MIMO_ENABLE_MOCK_PROVIDER=true> chat/index.ts)
//   SUPABASE_SECRET_KEY=$(npx supabase status -o json | jq -r .SECRET_KEY) node tests/spend.e2e.mjs
//
// Uses the database container directly (docker exec … psql) for the admin functions and views, as the SQL Editor would.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const API = "http://127.0.0.1:54321", FN = process.env.FN_URL ?? "http://127.0.0.1:8000", KEY = process.env.SUPABASE_SECRET_KEY;
const DB = process.env.DB_CONTAINER ?? "supabase_db_mimo";
if (!KEY) throw new Error("Set SUPABASE_SECRET_KEY (local stack only).");

const H = { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json" };
const rest = async (path, init = {}) => {
  const r = await fetch(`${API}${path}`, { ...init, headers: { ...H, ...init.headers } });
  const t = await r.text();
  return { status: r.status, body: t ? JSON.parse(t) : null };
};
/** Runs SQL as the database owner (like the Supabase SQL Editor). Returns rows as arrays of strings. */
const sql = (q, role = null) =>
  execFileSync("docker", ["exec", "-i", DB, "psql", "-U", "postgres", "-At", "-F", "\t", "-v", "ON_ERROR_STOP=1"], {
    input: (role ? `set role ${role};\n` : "") + q,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  })
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((l) => l.split("\t"));
const sqlError = (q, role) => {
  try {
    sql(q, role);
    return null;
  } catch (e) {
    return String(e.stderr || e.message);
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
const step = async (name, fn) => {
  try {
    const note = await fn();
    results.push(["PASS", name, note ?? ""]);
    console.log(`PASS  ${name}${note ? ` — ${note}` : ""}`);
  } catch (e) {
    results.push(["FAIL", name, e.message]);
    console.log(`FAIL  ${name} — ${e.message}`);
  }
};

const stamp = Date.now();
const users = [];
async function makeUser(tag, access = true) {
  const email = `spend-${tag}-${stamp}@example.com`, password = "Spend-test-123456";
  const u = (await rest("/auth/v1/admin/users", { method: "POST", body: JSON.stringify({ email, password, email_confirm: true }) })).body;
  if (access) sql(`select 1 from mimo_admin.set_tester('${email}', true);`);
  const tok = (await (await fetch(`${API}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: JSON.stringify({ email, password }) })).json()).access_token;
  const me = { id: u.id, email, tok };
  users.push(me);
  return me;
}
const post = (who, body, signal) => fetch(FN, { method: "POST", headers: { authorization: `Bearer ${who.tok}`, "content-type": "application/json" }, body: JSON.stringify(body), signal });
/** Sends and reads the whole response: [status, error code or null, SSE text]. */
const send = async (who, body) => {
  const r = await post(who, body);
  const t = await r.text();
  let code = null;
  if (r.status !== 200) code = JSON.parse(t).error.code;
  else code = /event: error\ndata: (.*)/.exec(t) ? JSON.parse(/event: error\ndata: (.*)/.exec(t)[1]).code : null;
  return [r.status, code, t];
};
const requests = (who) => sql(`select outcome, reserved_usd, coalesce(actual_usd::text,''), coalesce(result,''), coalesce(error_code,''), settled_at is not null from ai_requests where user_id = '${who.id}' order by id;`);
const openRequests = () => Number(sql(`select count(*) from ai_requests where outcome = 'admitted' and settled_at is null and created_at > now() - interval '10 minutes';`)[0][0]);
const setSettings = (o) => sql(`update ai_settings set ${Object.entries(o).map(([k, v]) => `${k} = ${v}`).join(", ")};`);
const spentToday = () => Number(sql(`select today_usd from mimo_admin.spend;`)[0][0]);

const SETTINGS = ["requests_per_minute", "daily_spend_cap_usd", "max_concurrent_requests", "max_concurrent_per_user", "user_daily_cap_usd", "max_input_tokens"];
const original = Object.fromEntries(SETTINGS.map((k, i) => [k, sql(`select ${SETTINGS.join(", ")} from ai_settings;`)[0][i]]));
const RELAXED = { requests_per_minute: 1000, daily_spend_cap_usd: 1000, max_concurrent_requests: 100, max_concurrent_per_user: 100, user_daily_cap_usd: 1000 };

try {
  const A = await makeUser("a"), B = await makeUser("b"), C = await makeUser("c");
  setSettings(RELAXED);

  // ---------------------------------------------------------------------------------------- reservation, settle
  let R = 0; // one plain request's reservation
  await step("a request reserves its worst case, then settles to the actual cost", async () => {
    const [status] = await send(A, { text: "hello" });
    assert.equal(status, 200);
    const [row] = requests(A);
    assert.deepEqual([row[0], row[3], row[5]], ["admitted", "complete", "t"]);
    R = Number(row[1]);
    assert.ok(R > 0.016, `reservation covers the 8,000-token output allowance at $2/M (got ${R})`);
    assert.ok(Number(row[2]) > 0 && Number(row[2]) < R / 10, `actual ${row[2]} is far below the reservation ${R}`);
    return `reserved $${R.toFixed(6)}, settled at $${Number(row[2]).toFixed(6)}`;
  });

  await step("each tool step reserves its own worst case first", async () => {
    const before = requests(A).length;
    const [status, code, t] = await send(A, { text: "what time is it #tool:get_current_time" });
    assert.equal(status, 200);
    assert.equal(code, null, t.slice(-300));
    const row = requests(A)[before];
    // R already includes the title's reservation; the extra call adds at least its 8,000-token output allowance.
    assert.ok(Number(row[1]) > R + 0.016, `a second model call reserved (${row[1]} vs ${R} for one call + title)`);
    assert.equal(row[3], "complete");
    return `reserved $${Number(row[1]).toFixed(6)} for 2 calls + title, settled at $${Number(row[2]).toFixed(6)}`;
  });

  await step("a failed request is settled (reservation released)", async () => {
    const before = requests(A).length;
    const [status, code] = await send(A, { text: "#fail" });
    assert.equal(status, 200);
    assert.ok(code, "an error event was sent");
    const row = requests(A)[before];
    assert.deepEqual([row[3], row[5]], ["error", "t"]);
    assert.equal(Number(row[2]), 0, "nothing was billed");
    return `error ${row[4]}, settled at $0`;
  });

  await step("a stopped request is settled with what it used", async () => {
    const before = requests(A).length;
    const ac = new AbortController();
    const r = await post(A, { text: "long one #slow" }, ac.signal);
    assert.equal(r.status, 200);
    const reader = r.body.getReader();
    await reader.read();
    await sleep(800);
    ac.abort();
    for (let i = 0; i < 40 && requests(A)[before]?.[5] !== "t"; i++) await sleep(250);
    const row = requests(A)[before];
    assert.deepEqual([row[3], row[5]], ["stopped", "t"]);
    assert.ok(Number(row[2]) < Number(row[1]), "actual below reservation");
    return `settled as stopped at $${Number(row[2]).toFixed(6)} (reserved $${Number(row[1]).toFixed(6)})`;
  });

  // ---------------------------------------------------------------------------------------- concurrency
  await step("global limit on simultaneous paid requests", async () => {
    setSettings({ max_concurrent_requests: 3 });
    const rs = await Promise.all([A, B, C, A, B, C, A, B].map((u, i) => send(u, { text: `slow ${i} #slow` })));
    const ok = rs.filter(([s]) => s === 200).length;
    const busy = rs.filter(([s, c]) => s === 429 && c === "busy").length;
    setSettings({ max_concurrent_requests: 100 });
    assert.equal(ok, 3, `admitted ${ok}`);
    assert.equal(busy, 5, `busy ${busy}`);
    assert.equal(openRequests(), 0, "all settled afterwards");
    return "8 at once against a limit of 3: 3 answered, 5 refused as busy, 0 left open";
  });

  await step("per-tester limit on simultaneous requests", async () => {
    setSettings({ max_concurrent_per_user: 1 });
    const rs = await Promise.all([send(A, { text: "a1 #slow" }), send(A, { text: "a2 #slow" }), send(B, { text: "b1 #slow" })]);
    setSettings({ max_concurrent_per_user: 100 });
    const a = rs.slice(0, 2).map(([s, c]) => `${s}${c ? ":" + c : ""}`).sort();
    assert.deepEqual(a, ["200", "429:busy"]);
    assert.equal(rs[2][0], 200, "another tester is unaffected");
    return "A: one answered, one busy; B answered";
  });

  await step("per-minute limit holds under a burst", async () => {
    setSettings({ requests_per_minute: 5 });
    const D = await makeUser("d");
    const rs = await Promise.all(Array.from({ length: 15 }, (_, i) => send(D, { text: `burst ${i}` })));
    setSettings({ requests_per_minute: 1000 });
    const ok = rs.filter(([s]) => s === 200).length;
    assert.equal(ok, 5);
    assert.equal(rs.filter(([s, c]) => s === 429 && c === "rate_limited").length, 10);
    return "15 at once against 5/minute: 5 answered, 10 refused";
  });

  // ---------------------------------------------------------------------------------------- caps vs requests in flight
  await step("global daily cap counts requests still in flight", async () => {
    const cap = spentToday() + 2.5 * R;
    setSettings({ daily_spend_cap_usd: cap });
    const rs = await Promise.all([A, B, C, A, B].map((u, i) => send(u, { text: `cap ${i} #slow` })));
    const ok = rs.filter(([s]) => s === 200).length;
    const paused = rs.filter(([s, c]) => s === 503 && c === "paused").length;
    assert.equal(ok, 2, `admitted ${ok}`);
    assert.equal(paused, 3);
    assert.ok(spentToday() <= cap, "spend within the cap");
    // Once they settle at their (small) actual cost, the budget is free again.
    const [after] = await send(A, { text: "after settling" });
    setSettings({ daily_spend_cap_usd: 1000 });
    assert.equal(after, 200);
    return `cap = spent + 2.5 reservations: 5 at once → 2 answered, 3 paused; admitted again after settling`;
  });

  await step("per-tester daily cap: one tester can't use up the shared budget", async () => {
    const mine = Number(sql(`select today_usd from mimo_admin.testers where email = '${A.email}';`)[0][0]);
    const own = (mine + 1.5 * R).toFixed(6);
    const out = sql(`select email_address, has_access, own_daily_cap_usd, daily_cap_in_effect_usd from mimo_admin.set_tester('${A.email.toUpperCase()}', true, ${own});`);
    assert.equal(out.length, 1);
    assert.equal(out[0][0], A.email);
    const rs = await Promise.all([send(A, { text: "u1 #slow" }), send(A, { text: "u2 #slow" })]);
    const codes = rs.map(([s, c]) => `${s}${c ? ":" + c : ""}`).sort();
    assert.deepEqual(codes, ["200", "429:user_cap"]);
    const [b] = await send(B, { text: "B still fine" });
    assert.equal(b, 200, "another tester is unaffected");
    return `A's cap $${own}: 2 at once → 1 answered, 1 refused (user_cap); B answered`;
  });

  await step("a tool step that would pass the cap is not run", async () => {
    // Room for the first call only.
    const mine = Number(sql(`select today_usd from mimo_admin.testers where email = '${A.email}';`)[0][0]);
    sql(`select 1 from mimo_admin.set_tester('${A.email}', true, ${(mine + 1.5 * R).toFixed(6)});`);
    const before = requests(A).length;
    const [status, code] = await send(A, { text: "time please #tool:get_current_time" });
    assert.equal(status, 200);
    assert.equal(code, "budget");
    const row = requests(A)[before];
    assert.deepEqual([row[3], row[4], row[5]], ["error", "budget", "t"]);
    const msg = (await rest(`/rest/v1/messages?select=status,error_code&user_id=eq.${A.id}&role=eq.assistant&order=created_at.desc&limit=1`)).body[0];
    assert.deepEqual(msg, { status: "error", error_code: "budget" });
    return "first call answered, the second was refused before it ran; saved as error 'budget'";
  });

  await step("a request that never settles stays charged at its full reservation", async () => {
    sql(`select 1 from mimo_admin.set_tester('${C.email}', true, 1000);`);
    const t0 = spentToday();
    sql(`insert into ai_requests (user_id, channel, outcome, reserved_usd, created_at) values ('${C.id}', 'text', 'admitted', 0.5, now() - interval '11 minutes');`);
    const s = sql(`select today_usd, in_flight_requests, never_settled_this_month from mimo_admin.spend;`)[0];
    assert.ok(Math.abs(Number(s[0]) - t0 - 0.5) < 1e-6, "counted in today's spend");
    assert.equal(s[1], "0", "but no longer holds a concurrency slot");
    assert.ok(Number(s[2]) >= 1, "and is flagged");
    setSettings({ max_concurrent_requests: 1 });
    const [st] = await send(C, { text: "not blocked by the dead one" });
    setSettings({ max_concurrent_requests: 100 });
    assert.equal(st, 200);
    return "$0.50 dead reservation: counted in spend, flagged, frees its slot after the TTL";
  });

  await step("a refused request leaves nothing behind", async () => {
    setSettings({ daily_spend_cap_usd: 0 });
    const convs = (await rest(`/rest/v1/conversations?select=id&user_id=eq.${B.id}`)).body.length;
    const [st, code] = await send(B, { text: "refused" });
    setSettings({ daily_spend_cap_usd: 1000 });
    assert.deepEqual([st, code], [503, "paused"]);
    assert.equal((await rest(`/rest/v1/conversations?select=id&user_id=eq.${B.id}`)).body.length, convs);
    return "503 paused, no conversation or message created";
  });

  // ---------------------------------------------------------------------------------------- access
  await step("set_tester changes exactly one account, by email", async () => {
    const E = await makeUser("e", false);
    const before = sql(`select count(*) filter (where ai_access) from profiles;`)[0][0];
    const out = sql(`select account_id, has_access from mimo_admin.set_tester('  ${E.email.replace("spend", "SPEND")} ', true);`);
    assert.deepEqual(out, [[E.id, "t"]]);
    const after = sql(`select count(*) filter (where ai_access) from profiles;`)[0][0];
    assert.equal(Number(after), Number(before) + 1, "exactly one more tester");
    const log = sql(`select email, ai_access from mimo_admin.access_log where user_id = '${E.id}' order by id desc limit 1;`);
    assert.deepEqual(log, [[E.email, "t"]]);
    sql(`select 1 from mimo_admin.set_tester('${E.email}', false);`);
    const [st, code] = await send(E, { text: "after revoking" });
    assert.deepEqual([st, code], [403, "no_access"]);
    return "1 profile changed, logged; revoked again → 403 no_access";
  });

  await step("set_tester refuses an unknown email and changes nothing", async () => {
    const before = sql(`select count(*) filter (where ai_access) from profiles;`)[0][0];
    const err = sqlError(`select * from mimo_admin.set_tester('nobody-${stamp}@example.com', true);`);
    assert.match(err ?? "", /No account has the email/);
    assert.match(sqlError(`select * from mimo_admin.set_tester('', true);`) ?? "", /Give the account/);
    assert.match(sqlError(`select * from mimo_admin.set_tester('%', true);`) ?? "", /No account/, "no wildcards");
    assert.equal(sql(`select count(*) filter (where ai_access) from profiles;`)[0][0], before);
    return "unknown, empty and wildcard emails all refused";
  });

  await step("only the administrator can change access or see monitoring", async () => {
    for (const role of ["anon", "authenticated", "service_role"]) {
      assert.match(sqlError(`select * from mimo_admin.set_tester('${A.email}', true);`, role) ?? "", /permission denied/, role);
      assert.match(sqlError(`select * from mimo_admin.spend;`, role) ?? "", /permission denied/, role);
    }
    // Through the website's API, even with the secret key:
    const viaApi = await fetch(`${API}/rest/v1/rpc/set_tester`, { method: "POST", headers: H, body: JSON.stringify({ account_email: A.email, enabled: true }) });
    assert.equal(viaApi.status, 404);
    const viewApi = await fetch(`${API}/rest/v1/spend`, { headers: { ...H, "Accept-Profile": "mimo_admin" } });
    assert.ok(viewApi.status >= 400, `mimo_admin over the API: ${viewApi.status}`);
    // A signed-in user can't grant themselves access or raise their own cap.
    const self = await fetch(`${API}/rest/v1/profiles?id=eq.${B.id}`, { method: "PATCH", headers: { apikey: KEY, authorization: `Bearer ${B.tok}`, "content-type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ ai_daily_cap_usd: 999 }) });
    assert.ok(self.status === 401 || self.status === 403 || (await self.json()).length === 0, `self-edit of cap: ${self.status}`);
    for (const fn of ["ai_begin", "ai_extend", "ai_settle"]) {
      const r = await fetch(`${API}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: KEY, authorization: `Bearer ${B.tok}`, "content-type": "application/json" }, body: "{}" });
      assert.ok(r.status >= 400, `${fn} by a user: ${r.status}`);
    }
    return "anon/authenticated/service_role denied; not reachable over the API; users can't edit caps or call the ledger";
  });

  // ---------------------------------------------------------------------------------------- monitoring
  await step("monitoring shows spend, testers, models and problems, and no content", async () => {
    const cols = sql(`select table_name, string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_schema = 'mimo_admin' and table_name in ('spend','testers','model_usage','problems') group by 1 order by 1;`);
    const all = cols.map((c) => c[1]).join(",");
    for (const bad of ["text", "content", "title", "name", "steps", "file", "key", "password", "token"]) assert.ok(!all.split(",").some((c) => c === bad || c.includes(bad + "_") || c.startsWith(bad)), `no ${bad} column (${all})`);
    const spend = sql(`select today_usd, month_usd, requests_today, refused_today, failed_today from mimo_admin.spend;`)[0];
    assert.ok(Number(spend[2]) > 10 && Number(spend[3]) > 10 && Number(spend[4]) >= 2, spend.join(" "));
    const t = sql(`select email, requests_today, refused_today from mimo_admin.testers where email = '${A.email}';`);
    assert.equal(t.length, 1);
    const m = sql(`select model, calls from mimo_admin.model_usage where model = 'mock-echo';`);
    assert.ok(m.length >= 1);
    const p = sql(`select outcome, coalesce(error_code,'') from mimo_admin.problems where email = '${A.email}';`);
    assert.ok(p.some((r) => r[0] === "user_cap") && p.some((r) => r[1] === "budget"));
    return `columns: ${cols.map((c) => `${c[0]}(${c[1]})`).join("; ")}`;
  });

  await step("deleting an account keeps its spend on the books", async () => {
    const t0 = spentToday();
    const D = users.find((u) => u.email.includes("-d-"));
    await rest(`/auth/v1/admin/users/${D.id}`, { method: "DELETE" });
    users.splice(users.indexOf(D), 1);
    assert.ok(Math.abs(spentToday() - t0) < 1e-9, "today's spend unchanged");
    assert.equal(sql(`select count(*) from ai_requests where user_id = '${D.id}';`)[0][0], "0");
    return "request rows kept without the user link";
  });
} finally {
  sql(`update ai_settings set ${Object.entries(original).map(([k, v]) => `${k} = ${v}`).join(", ")};`);
  for (const u of users) await rest(`/auth/v1/admin/users/${u.id}`, { method: "DELETE" });
  const left = openRequests();
  if (left) console.log(`note: ${left} request(s) still open`);
}

const failed = results.filter((r) => r[0] === "FAIL").length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
