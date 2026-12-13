// Run against the LOCAL stack only (it creates and deletes accounts). See docs/AUTH.md, "Testing".
// End-to-end auth tests: real browser, real local Supabase (GoTrue + Postgres), real emails via Mailpit.
import { chromium, devices } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const SITE = process.env.SITE ?? "http://127.0.0.1:3100";
const API = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const MAIL = (process.env.MAILPIT_URL ?? "http://127.0.0.1:54324") + "/api/v1";
// The Supabase CLI's fixed local publishable key (public; only works against the local stack).
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
const SHOTS = process.argv[2] ?? "./shots";
mkdirSync(SHOTS, { recursive: true });

const run = Date.now().toString(36);
const A = { email: `ada.${run}@example.test`, password: "lavender42", name: "Ada" };
const B = { email: `bo.${run}@example.test`, password: "purple123" };
const results = [];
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
    console.log("    url:", page?.url(), "| alerts:", JSON.stringify(await page?.getByRole("alert").allInnerTexts().catch(() => [])));
    if (process.env.STRICT) throw e;
  }
}

// ---------- Mailpit ----------
async function mails(to) {
  const r = await fetch(`${MAIL}/search?query=${encodeURIComponent(`to:"${to}"`)}`);
  return (await r.json()).messages ?? [];
}
async function waitMail(to, subjectRe, after = 0, timeout = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const m = (await mails(to)).find((x) => subjectRe.test(x.Subject) && new Date(x.Created).getTime() > after);
    if (m) return (await fetch(`${MAIL}/message/${m.ID}`)).json();
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`no email "${subjectRe}" for ${to}`);
}
const linkIn = (msg) => {
  const m = msg.HTML.match(/href="([^"]*\/auth\/confirm\/\?[^"]+)"/);
  assert.ok(m, "email has a confirm link");
  return m[1].replace(/&amp;/g, "&");
};
const codeIn = (msg) => msg.Text.match(/\b(\d{6})\b/)?.[1];

// ---------- REST helpers (as a normal client would, with the publishable key) ----------
async function token(email, password) {
  const r = await fetch(`${API}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: KEY, "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return { status: r.status, body: await r.json() };
}
const rest = (path, { jwt, method = "GET", body } = {}) =>
  fetch(`${API}/rest/v1/${path}`, {
    method,
    headers: { apikey: KEY, "content-type": "application/json", Prefer: "return=representation", ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) },
    body: body && JSON.stringify(body),
  }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));

// ---------- browser ----------
const browser = await chromium.launch();
async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, ...opts });
  await ctx.addInitScript(() => localStorage.setItem("mimo-consent", JSON.stringify({ v: 1, at: new Date().toISOString(), analytics: false })));
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => console.log("  [pageerror]", e.message));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && console.log("  [console]", m.text()));
  return { ctx, page };
}
const shot = (page, name) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });

let { page } = await newPage();

// 1. Register
await step("1. register: validation errors on empty and mismatched form", async () => {
  await page.goto(`${SITE}/signup/`);
  await page.getByRole("button", { name: "Create free account" }).click();
  await page.getByText("Enter your email address.").or(page.locator("#su-email[aria-invalid=true]")).first().waitFor();
  await page.fill("#su-email", A.email);
  await page.fill("#su-password", "short");
  await page.fill("#su-confirm", "different");
  await page.getByRole("button", { name: "Create free account" }).click();
  assert.equal(await page.locator("#su-password").getAttribute("aria-invalid"), "true");
  assert.equal(await page.locator("#su-confirm").getAttribute("aria-invalid"), "true");
  assert.equal(await page.locator("#su-agree").getAttribute("aria-invalid"), "true");
  await shot(page, "signup-errors");
});
let signedUpAt = 0;
await step("1. register: new account → check-your-inbox screen + confirmation email", async () => {
  await page.fill("#su-password", A.password);
  await page.fill("#su-confirm", A.password);
  await page.locator("#su-agree + span").click();
  signedUpAt = Date.now() - 2000;
  await page.getByRole("button", { name: "Create free account" }).click();
  await page.getByText("Check your inbox").waitFor();
  await shot(page, "signup-check-email");
  const m = await waitMail(A.email, /confirm/i, signedUpAt);
  assert.ok(linkIn(m).startsWith(`${SITE}/auth/confirm/?token_hash=`));
  assert.ok(codeIn(m), "has 6-digit code");
});

// 2. Existing email
await step("2. existing email: same neutral screen, no account leak", async () => {
  const { ctx: c2, page: p2 } = await newPage();
  await p2.goto(`${SITE}/signup/`);
  await p2.fill("#su-email", A.email);
  await p2.fill("#su-password", "another99");
  await p2.fill("#su-confirm", "another99");
  await p2.locator("#su-agree + span").click();
  await p2.getByRole("button", { name: "Create free account" }).click();
  await p2.getByText("Check your inbox").waitFor();
  assert.equal(await p2.getByText(/already (registered|exists)/i).count(), 0);
  await c2.close();
});

// 4/5 before verification: sign-in blocked until confirmed
await step("3. sign-in before confirming → asked to confirm email", async () => {
  const { ctx: c, page: p } = await newPage();
  await p.goto(`${SITE}/signin/`);
  await p.fill("#si-email", A.email);
  await p.fill("#si-password", A.password);
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.getByText("Check your inbox").waitFor();
  await c.close();
});

// 3. Verify email via link
await step("3. verify email: link → You're in → account page", async () => {
  const m = await waitMail(A.email, /confirm/i, signedUpAt);
  await page.goto(linkIn(m));
  await page.getByText("You're in").waitFor({ timeout: 10000 });
  assert.ok(!page.url().includes("token_hash"), "token stripped from URL");
  await shot(page, "confirm-success");
  await page.waitForURL(/\/account\/\?welcome=1/, { timeout: 8000 });
  await page.getByTestId("account-name").waitFor();
  await shot(page, "account-welcome");
});
await step("3. verify email: reused link → expired/invalid screen", async () => {
  const m = await waitMail(A.email, /confirm/i, signedUpAt);
  const { ctx: c, page: p } = await newPage();
  await p.goto(linkIn(m));
  await p.getByRole("heading", { name: /expired|isn.t valid|invalid|already/i }).waitFor({ timeout: 10000 });
  await shot(p, "confirm-expired");
  await c.close();
});

// 12. Nav menu signed in (desktop)
await step("nav: avatar menu (desktop) opens, has Dashboard + Sign out, Esc closes", async () => {
  await page.goto(`${SITE}/pricing/`);
  const btn = page.getByTestId("account-menu");
  await btn.click();
  await page.getByRole("menuitem", { name: "Dashboard" }).waitFor();
  await shot(page, "nav-menu-desktop");
  await page.keyboard.press("Escape");
  await page.getByRole("menu").waitFor({ state: "detached" });
  assert.equal(await btn.getAttribute("aria-expanded"), "false");
});

// 6. Refresh persists session
await step("6. refresh keeps you signed in", async () => {
  await page.goto(`${SITE}/account/`);
  await page.getByTestId("account-name").waitFor();
  await page.reload();
  await page.getByTestId("account-name").waitFor();
  await page.goto(`${SITE}/account/plan/`);
  assert.equal(await page.getByTestId("plan-name").innerText().then((t) => /free/i.test(t)), true);
});

// Dashboard: every section loads behind the guard, the navigation works, nothing is invented
await step("dashboard: sidebar reaches every section; honest empty states; no buy buttons", async () => {
  await page.goto(`${SITE}/account/`);
  const nav = page.getByRole("navigation", { name: "Account" }).filter({ visible: true });
  for (const [label, path, heading] of [
    ["My chats", "/account/chats/", /your conversations/i],
    ["My profile", "/account/profile/", /how mimo knows you/i],
    ["My plan", "/account/plan/", /your plan/i],
    ["Security", "/account/security/", /keep your account yours/i],
    ["Settings", "/account/settings/", /make it comfortable/i],
    ["Overview", "/account/", /hi,/i],
  ]) {
    await nav.getByRole("link", { name: label }).click();
    await page.waitForURL(SITE + path);
    await page.getByRole("heading", { level: 1, name: heading }).waitFor();
    assert.equal(await nav.getByRole("link", { name: label }).getAttribute("aria-current"), "page");
  }
  await page.getByText("No conversations yet").waitFor();
  await page.goto(`${SITE}/account/plan/`);
  assert.equal(await page.getByRole("button", { name: /buy|upgrade|subscribe|get plus|get pro/i }).count(), 0, "no purchase buttons");
  await page.getByText("Not on sale yet").first().waitFor();
  await shot(page, "dash-plan");
});
await step("dashboard: deep link while signed out → sign in → back to that section", async () => {
  const { ctx: c, page: p } = await newPage();
  await p.goto(`${SITE}/account/settings/`);
  await p.waitForURL(/\/signin\/\?next=%2Faccount%2Fsettings%2F/);
  await p.fill("#si-email", A.email);
  await p.fill("#si-password", A.password);
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.waitForURL(`${SITE}/account/settings/`);
  await p.getByRole("heading", { level: 1, name: /make it comfortable/i }).waitFor();
  await c.close();
});
await step("dashboard: settings persist to the account (other device sees them) and apply", async () => {
  await page.goto(`${SITE}/account/settings/`);
  await page.locator('label:has(input[name=motion][value="reduce"])').click();
  await page.getByText("Saved to your account.").waitFor();
  await page.waitForFunction(() => document.documentElement.dataset.motion === "reduce");
  await page.locator("#pref-follow").uncheck();
  await page.waitForFunction(() => !document.querySelector("#pref-follow")?.hasAttribute("disabled"));
  const { ctx: c, page: p } = await newPage();
  await p.goto(`${SITE}/signin/`);
  await p.fill("#si-email", A.email);
  await p.fill("#si-password", A.password);
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.waitForURL(`${SITE}/account/`);
  await p.goto(`${SITE}/account/settings/`);
  await p.locator('input[name=motion][value="reduce"]:checked').waitFor({ state: "attached" });
  assert.equal(await p.locator("#pref-follow").isChecked(), false);
  assert.equal(await p.evaluate(() => document.documentElement.dataset.motion), "reduce");
  await c.close();
  // back to defaults
  await page.locator('label:has(input[name=motion][value="system"])').click();
  await page.waitForFunction(() => document.documentElement.dataset.motion === undefined);
  await page.locator("#pref-follow").check();
  await page.waitForFunction(() => !document.querySelector("#pref-follow")?.hasAttribute("disabled"));
});
await step("dashboard: download my data has the account + profile and no tokens", async () => {
  await page.goto(`${SITE}/account/settings/`);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download my data" }).click()]);
  const json = JSON.parse(await (await import("node:fs/promises")).readFile(await dl.path(), "utf8"));
  assert.equal(json.account.email, A.email);
  assert.ok(json.profile && json.profile.plan === "free");
  assert.ok(!/access_token|refresh_token|eyJ/.test(JSON.stringify(json)), "no tokens in export");
});

// 10. Account settings
await step("10. profile: save display name + avatar, persists after reload", async () => {
  await page.goto(`${SITE}/account/profile/`);
  await page.fill("#pf-name", A.name);
  await page.locator('label:has(input[value="pebble"])').click();
  await page.getByRole("button", { name: "Save profile" }).click();
  await page.getByText("Saved. Your profile").waitFor();
  await page.reload();
  await page.locator('input[name=avatar][value="pebble"]:checked').waitFor({ state: "attached" });
  assert.equal(await page.inputValue("#pf-name"), A.name);
  await shot(page, "dash-profile");
  await page.goto(`${SITE}/account/`);
  await page.getByTestId("account-name").filter({ hasText: A.name }).waitFor();
  await page.getByText(/three steps\. no fluff/i).waitFor(); // Pebble's line on the overview
  assert.equal(await page.getByText("Make MIMO yours").count(), 0, "setup checklist hides when done");
  await shot(page, "dash-overview");
  await page.goto(`${SITE}/account/profile/`);
});
await step("10. profile: rejects empty name", async () => {
  await page.waitForFunction((n) => document.querySelector("#pf-name")?.value === n, A.name);
  await page.fill("#pf-name", "  ");
  await page.getByRole("button", { name: "Save profile" }).click();
  assert.equal(await page.locator("#pf-name").getAttribute("aria-invalid"), "true");
  await page.fill("#pf-name", A.name);
});
await step("10. change password after an email-link sign-in: current password not asked (server wouldn't check it)", async () => {
  await page.goto(`${SITE}/account/security/`);
  await page.getByText(/signed in with a link or code we emailed/i).waitFor();
  assert.equal(await page.locator("#cp-current").count(), 0);
});

// 7. Sign out
await step("7. sign out → sign-in page with notice; /account/ now protected", async () => {
  await shot(page, "dash-security");
  await page.locator("#sessions").getByRole("button", { name: "Sign out", exact: true }).click();
  await page.waitForURL(/\/signin\/\?notice=signed-out/);
  await page.getByText(/signed out/i).first().waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem("mimo-auth")), null);
});

// 8. Protected page signed out
await step("8. /account/ while signed out → redirected to sign in with next", async () => {
  await page.goto(`${SITE}/account/`);
  await page.waitForURL(/\/signin\/\?next=%2Faccount%2F|\/signin\/\?next=\/account\//);
  await shot(page, "account-redirect");
});

// 5. Invalid sign-in
await step("5. invalid sign-in: wrong password → generic error, password cleared", async () => {
  await page.fill("#si-email", A.email);
  await page.fill("#si-password", "notmypass1");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: /don.t match/i }).waitFor();
  assert.equal(await page.inputValue("#si-password"), "");
  await shot(page, "signin-error");
});
await step("5. invalid sign-in: unknown email → same generic error", async () => {
  await page.fill("#si-email", `nobody.${run}@example.test`);
  await page.fill("#si-password", "notmypass1");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: /don.t match/i }).waitFor();
});

// 4. Valid sign-in, honours safe next and rejects unsafe next
await step("4. valid sign-in → lands on account", async () => {
  await page.goto(`${SITE}/signin/?next=//evil.example/x`);
  await page.fill("#si-email", A.email);
  await page.fill("#si-password", A.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(`${SITE}/account/`);
  await page.getByTestId("account-name").filter({ hasText: A.name }).waitFor();
});
await step("4. signed-in visitors skip the sign-in page; safe ?next is honoured", async () => {
  await page.goto(`${SITE}/signin/?next=/pricing/`);
  await page.waitForURL(`${SITE}/pricing/`);
});

await step("10. change password: wrong current password rejected", async () => {
  await page.goto(`${SITE}/account/security/`);
  await page.fill("#cp-current", "wrongpass1");
  await page.fill("#cp-password", "newpass456");
  await page.fill("#cp-confirm", "newpass456");
  await page.getByRole("button", { name: "Change password" }).click();
  await page.locator("#cp-current[aria-invalid=true]").waitFor();
});
await step("10. change password: right current password (+ emailed code if asked) → changed", async () => {
  const t = Date.now() - 1000;
  await page.fill("#cp-current", A.password);
  await page.fill("#cp-password", "newpass456");
  await page.fill("#cp-confirm", "newpass456");
  await page.getByRole("button", { name: "Change password" }).click();
  const done = page.getByText("Password changed.");
  const code = page.locator("#cp-nonce");
  await done.or(code).first().waitFor();
  if (await code.count()) {
    const m = await waitMail(A.email, /code|confirm|verify|security/i, t);
    await code.fill(codeIn(m));
    await page.getByRole("button", { name: "Change password" }).click();
    await done.waitFor();
    console.log("    (reauthentication code was required and used)");
  }
  A.password = "newpass456";
  await shot(page, "account-password-changed");
  assert.equal((await token(A.email, "lavender42")).status, 400, "old password no longer works");
  assert.equal((await token(A.email, A.password)).status, 200, "new password works");
});

// sign out on all devices
await step("7. sign out on all devices revokes the other session too", async () => {
  const { ctx: c, page: p } = await newPage();
  await p.goto(`${SITE}/signin/`);
  await p.fill("#si-email", A.email);
  await p.fill("#si-password", A.password);
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.waitForURL(`${SITE}/account/`);
  const stored = JSON.parse(await p.evaluate(() => localStorage.getItem("mimo-auth")));
  await page.goto(`${SITE}/account/security/`);
  await page.getByRole("button", { name: "Sign out on all devices" }).click();
  await page.waitForURL(/notice=signed-out/);
  const r = await fetch(`${API}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: JSON.stringify({ refresh_token: stored.refresh_token }),
  });
  assert.notEqual(r.status, 200, "other device's refresh token was revoked");
  await c.close();
});

// 9. Password reset
await step("9. forgot password: neutral confirmation for unknown email (no mail sent)", async () => {
  const ghost = `ghost.${run}@example.test`;
  await page.goto(`${SITE}/forgot-password/`);
  await page.fill("#fp-email", ghost);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await page.getByText(/check your inbox|if an account/i).first().waitFor();
  await new Promise((r) => setTimeout(r, 1500));
  assert.equal((await mails(ghost)).length, 0);
});
await step("9. password reset: email link → new password → signed out everywhere → sign in with it", async () => {
  const t = Date.now() - 1000;
  await page.goto(`${SITE}/forgot-password/?email=${encodeURIComponent(A.email)}`);
  if (!(await page.inputValue("#fp-email"))) await page.fill("#fp-email", A.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await page.getByText(/check your inbox|if an account/i).first().waitFor();
  await shot(page, "forgot-sent");
  const m = await waitMail(A.email, /reset/i, t);
  const link = linkIn(m);
  assert.ok(link.includes("type=recovery"));
  // open the link in a different browser (cross-device)
  const { ctx: c, page: p } = await newPage();
  await p.goto(link);
  await p.waitForURL(/\/reset-password\//, { timeout: 10000 });
  await p.fill("#rp-password", "abc");
  await p.fill("#rp-confirm", "abc");
  await p.getByRole("button", { name: "Save new password" }).click();
  assert.equal(await p.locator("#rp-password").getAttribute("aria-invalid"), "true");
  await p.fill("#rp-password", "resetpass789");
  await p.fill("#rp-confirm", "resetpass789");
  await shot(p, "reset-form");
  await p.getByRole("button", { name: "Save new password" }).click();
  await p.waitForURL(/\/signin\/\?notice=password-updated/);
  await p.getByText(/password has been updated/i).first().waitFor();
  A.password = "resetpass789";
  await p.fill("#si-email", A.email);
  await p.fill("#si-password", A.password);
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.waitForURL(`${SITE}/account/`);
  await c.close();
  // reused recovery link no longer works
  const { ctx: c3, page: p3 } = await newPage();
  await p3.goto(link);
  await p3.getByRole("heading", { name: /expired|isn.t valid|invalid/i }).waitFor({ timeout: 10000 });
  await c3.close();
});
await step("9. /reset-password/ with a normal session is refused (sends to account security)", async () => {
  await page.goto(`${SITE}/signin/`);
  if (page.url().includes("/signin/")) {
    await page.fill("#si-email", A.email);
    await page.fill("#si-password", A.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(`${SITE}/account/`);
  }
  await page.goto(`${SITE}/reset-password/`);
  await page.waitForURL(`${SITE}/account/security/`);
});

// Verify via code (user B)
await step("3. verify email with the 6-digit code (user B)", async () => {
  const { ctx: c, page: p } = await newPage();
  const t = Date.now() - 1000;
  await p.goto(`${SITE}/signup/`);
  await p.fill("#su-email", B.email);
  await p.fill("#su-password", B.password);
  await p.fill("#su-confirm", B.password);
  await p.locator("#su-agree + span").click();
  await p.getByRole("button", { name: "Create free account" }).click();
  await p.getByText("Check your inbox").waitFor();
  const m = await waitMail(B.email, /confirm/i, t);
  await p.getByLabel("Or enter the 6-digit code").fill("000000");
  await p.getByRole("button", { name: "Confirm code" }).click();
  await p.getByRole("alert").first().waitFor();
  await p.getByLabel("Or enter the 6-digit code").fill(codeIn(m));
  await p.getByRole("button", { name: "Confirm code" }).click();
  await p.waitForURL(/\/account\//);
  await p.getByTestId("account-name").waitFor();
  await c.close();
});

// Database security (RLS + grants), through the public API exactly as an attacker could
await step("DB: anonymous visitors can't read profiles", async () => {
  const r = await rest("profiles?select=*");
  assert.ok(r.status === 401 || (r.status === 200 && r.body.length === 0) || r.status === 403, `got ${r.status} ${JSON.stringify(r.body)}`);
});
let jwtA, jwtB, idA, idB;
await step("DB: a user sees only their own profile row", async () => {
  const a = await token(A.email, A.password);
  const b = await token(B.email, B.password);
  jwtA = a.body.access_token; idA = a.body.user.id;
  jwtB = b.body.access_token; idB = b.body.user.id;
  const r = await rest("profiles?select=*", { jwt: jwtA });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.map((x) => x.id), [idA]);
  assert.equal(r.body[0].plan, "free");
});
await step("DB: user A can't update user B's profile", async () => {
  const r = await rest(`profiles?id=eq.${idB}`, { jwt: jwtA, method: "PATCH", body: { display_name: "pwned" } });
  assert.ok(r.status === 200 && r.body.length === 0, `got ${r.status} ${JSON.stringify(r.body)}`);
  const own = await rest("profiles?select=display_name", { jwt: jwtB });
  assert.notEqual(own.body[0].display_name, "pwned");
});
await step("DB: a user can't give themselves a paid plan", async () => {
  const r = await rest(`profiles?id=eq.${idA}`, { jwt: jwtA, method: "PATCH", body: { plan: "pro" } });
  assert.ok(r.status === 401 || r.status === 403, `got ${r.status} ${JSON.stringify(r.body)}`);
  const own = await rest("profiles?select=plan", { jwt: jwtA });
  assert.equal(own.body[0].plan, "free");
});
await step("DB: a user can't insert or delete profile rows directly", async () => {
  const ins = await rest("profiles", { jwt: jwtA, method: "POST", body: { id: crypto.randomUUID(), display_name: "x" } });
  assert.ok(ins.status >= 400, `insert got ${ins.status}`);
  const del = await rest(`profiles?id=eq.${idA}`, { jwt: jwtA, method: "DELETE" });
  assert.ok(del.status >= 400 || (Array.isArray(del.body) && del.body.length === 0), `delete got ${del.status}`);
});
await step("DB: invalid values are refused by constraints", async () => {
  const r1 = await rest(`profiles?id=eq.${idA}`, { jwt: jwtA, method: "PATCH", body: { avatar: "../../etc" } });
  assert.ok(r1.status >= 400, `avatar got ${r1.status}`);
  const r2 = await rest(`profiles?id=eq.${idA}`, { jwt: jwtA, method: "PATCH", body: { display_name: "x".repeat(61) } });
  assert.ok(r2.status >= 400, `name got ${r2.status}`);
});
await step("DB: anonymous callers can't run delete_my_account", async () => {
  const r = await rest("rpc/delete_my_account", { method: "POST", body: {} });
  assert.ok(r.status >= 400, `got ${r.status}`);
});

// 12. Mobile
await step("12. mobile: sign-in, account page and the menu work on a phone", async () => {
  const { ctx: c, page: p } = await newPage({ ...devices["iPhone 13"] });
  await p.goto(`${SITE}/signin/`);
  await shot(p, "mobile-signin");
  await p.fill("#si-email", B.email);
  await p.fill("#si-password", B.password);
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.waitForURL(`${SITE}/account/`);
  await p.getByTestId("account-name").waitFor();
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 1, `horizontal overflow ${overflow}px`);
  await shot(p, "mobile-account");
  // Bottom tab bar reaches the sections without horizontal overflow on any of them
  const tabs = p.getByRole("navigation", { name: "Account" }).filter({ visible: true });
  for (const [label, path] of [["Chats", "/account/chats/"], ["Profile", "/account/profile/"], ["Plan", "/account/plan/"], ["Security", "/account/security/"], ["Settings", "/account/settings/"], ["Home", "/account/"]]) {
    await tabs.getByRole("link", { name: label }).click();
    await p.waitForURL(SITE + path);
    await p.getByRole("heading", { level: 1 }).waitFor();
    const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(o <= 1, `horizontal overflow ${o}px on ${path}`);
    if (label !== "Home") await shot(p, `mobile-dash-${label.toLowerCase()}`);
  }
  await p.getByRole("button", { name: /menu/i }).first().click();
  await p.locator("#mobile-menu").getByRole("link", { name: "Dashboard" }).waitFor();
  await p.waitForTimeout(600);
  await shot(p, "mobile-menu");
  await p.locator("#mobile-menu").getByRole("button", { name: "Sign out", exact: true }).click();
  await p.waitForURL(/notice=signed-out/);
  await c.close();
});
await step("12. mobile: sign-up page has no horizontal overflow", async () => {
  const { ctx: c, page: p } = await newPage({ ...devices["Pixel 7"] });
  for (const path of ["/signup/", "/forgot-password/", "/verify-email/"]) {
    await p.goto(SITE + path);
    const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(o <= 1, `${path} overflows ${o}px`);
  }
  await shot(p, "mobile-signup");
  await c.close();
});
await step("12. desktop screenshots of sign in / sign up", async () => {
  const { ctx: c, page: p } = await newPage();
  await p.goto(`${SITE}/signin/`);
  await shot(p, "desktop-signin");
  await p.goto(`${SITE}/signup/?plan=plus`);
  await p.getByText(/isn.t on sale/i).first().waitFor();
  await shot(p, "desktop-signup-plus");
  await p.goto(`${SITE}/`);
  await shot(p, "desktop-home-signed-out");
  await c.close();
});
await step("keyboard: sign-in form is usable with the keyboard only", async () => {
  const { ctx: c, page: p } = await newPage();
  await p.goto(`${SITE}/signin/`);
  await p.locator("#si-email").focus();
  await p.keyboard.type(B.email);
  await p.keyboard.press("Tab");
  await p.keyboard.type(B.password);
  await p.keyboard.press("Enter");
  await p.waitForURL(`${SITE}/account/`);
  await c.close();
});

// 11. Account deletion
await step("11. delete account: needs DELETE typed; removes auth user + profile; only for self", async () => {
  await page.goto(`${SITE}/account/security/`);
  await page.getByRole("button", { name: "Delete my account" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.waitFor();
  assert.ok(await dlg.getByRole("button", { name: "Delete forever" }).isDisabled());
  await page.fill("#del-confirm", "DELET");
  assert.ok(await dlg.getByRole("button", { name: "Delete forever" }).isDisabled());
  await page.fill("#del-confirm", "DELETE");
  await shot(page, "delete-dialog");
  await dlg.getByRole("button", { name: "Delete forever" }).click();
  await page.waitForURL(`${SITE}/goodbye/`);
  await shot(page, "goodbye");
  assert.equal(await page.evaluate(() => localStorage.getItem("mimo-auth")), null);
  assert.equal((await token(A.email, A.password)).status, 400, "deleted user can't sign in");
  const bRow = await rest("profiles?select=id", { jwt: (await token(B.email, B.password)).body.access_token });
  assert.equal(bRow.body.length, 1, "other user untouched");
});

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
