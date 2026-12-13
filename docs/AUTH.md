# MIMO accounts: how they work and how to switch them on

MIMO accounts run on **[Supabase Auth](https://supabase.com/docs/guides/auth)**. The website is still a static site on GitHub
Pages: the browser talks to Supabase directly, and Supabase (not our frontend) decides who may read or change what.

Until the three GitHub variables in step 6 are set, the live site builds without accounts and shows "Accounts open soon"
on the account pages. Nothing breaks.

## How it fits together

| Piece | Where | What it does |
|---|---|---|
| Sign-up, sign-in, sessions, password hashing, emails, Google | Supabase Auth (GoTrue) | Passwords are hashed by Supabase (bcrypt). We never see or store them. |
| `public.profiles` | Supabase Postgres | One row per user: display name, avatar, plan, preferences. Row-level security. |
| `delete_my_account()` | Postgres function | Deletes the caller's own auth user (and, by cascade, their profile). |
| Pages: `/signup/`, `/signin/`, `/forgot-password/`, `/reset-password/`, `/verify-email/`, `/auth/confirm/`, `/auth/callback/`, `/account/` (dashboard: `/account/`, `chats/`, `profile/`, `plan/`, `security/`, `settings/`), `/goodbye/` | `src/app/…`, `src/components/auth/` | Static pages; all `noindex`. |
| Supabase client | `src/lib/supabase.ts` | PKCE flow, session in `localStorage` (`mimo-auth`), auto-refresh. |
| Redirect safety | `src/lib/auth/redirect.ts` | `?next=` only accepts same-site paths (no `//`, `\`, schemes, control characters or auth pages). |
| Error messages | `src/lib/auth/errors.ts` | Friendly, non-enumerating messages. Raw errors and tokens are never logged. |

### Security model

- **Only public values reach the browser**: the project URL and the *publishable* key. The publishable key identifies the
  project and grants nothing by itself. **Never** put the `service_role` / secret key in a `NEXT_PUBLIC_*` variable,
  the repo or a GitHub variable.
- **The database enforces access, not the UI.** `profiles` has RLS: a signed-in user can `select` and `update` only
  their own row (`auth.uid() = id`). Column grants mean they can update only `display_name`, `avatar` and
  `preferences`. `plan` can only be changed with the service role (i.e. by a future billing backend), so nobody can give
  themselves Plus or Pro. There are no insert/delete policies: rows are created by a trigger on sign-up and removed by
  cascade when the auth user is deleted. Check constraints bound every column.
- **Account deletion** is a `security definer` function that deletes `auth.users where id = auth.uid()`. It takes no
  arguments, so it can only ever delete the caller. Anonymous callers can't execute it.
- **Email links** use `token_hash` links to `/auth/confirm/`, so they work when opened on another device or browser. The
  token is stripped from the address bar immediately after use.
- **No account enumeration**: sign-up and "forgot password" show the same screen whether or not the email is registered;
  sign-in says "email and password don't match" either way.
- **Password changes** need the current password, checked by Supabase (`require_current_password`). If the session is
  older than 24 hours Supabase also emails a 6-digit code first (`secure_password_change`). Supabase's own rule: a
  session that began from an emailed link/code (confirmation or reset) has just proved control of the inbox, so the
  current password isn't checked there; the form says so instead of asking for it.
- **Password reset** ends by signing out every session (`signOut({ scope: "global" })`).
- Every `/account/` page re-validates the session with the server (`auth.getUser()`), on arrival and whenever the tab comes
  back into view, and signs out locally if the account or session is gone. Signed-out visitors are sent to
  `/signin/?next=<the page they asked for>`.
- **Preferences** (`profiles.preferences`, jsonb) hold `motion` (`system | reduce`) and `mascotFollow` (boolean). They're
  read through `readPrefs()` in `src/lib/preferences.ts`, which ignores unknown values, and saved by the user under RLS and
  the column grant. "Download my data" builds a JSON file in the browser from `auth.getUser()` and the profile row; no
  tokens are included.

Static hosting limits (be aware):
- GitHub Pages can't send custom HTTP headers, so there is no Content-Security-Policy header. Sessions live in
  `localStorage`, which an XSS bug could read. The site has no user-generated HTML and no third-party scripts, which
  keeps that risk low; moving to a host with headers (Cloudflare Pages, Netlify, Vercel) would let us add a CSP.
- Route protection on a static site is client-side; the **data** protection is server-side (RLS). The account page holds
  no data until Supabase hands it to a valid session.

## Switching it on in production (step by step)

You need: a Supabase account, access to this GitHub repo's settings, and (for real emails) an email-sending provider plus
DNS access for the domain you'll send from.

### 1. Create the Supabase project

1. <https://supabase.com/dashboard> → **New project**.
2. **Region: an EU region** (e.g. Frankfurt `eu-central-1` or Ireland `eu-west-1`). The Privacy Policy says account data
   is stored in an EU data centre. **The region can't be changed later** without creating a new project and migrating.
3. Save the database password somewhere safe (a password manager). It is not needed by the website.

### 2. Create the database table and functions

Either paste `supabase/migrations/20261213120000_profiles.sql` into **SQL Editor** and run it, or with the CLI:

```bash
npx supabase login
```

```bash
npx supabase link --project-ref <your-project-ref>
```

```bash
npx supabase db push
```

### 3. Auth settings (Dashboard → Authentication)

**URL Configuration**
- Site URL: `https://peppybug.github.io/mimo`
- Redirect URLs: `https://peppybug.github.io/mimo/**` (add `http://localhost:3000/**` too if you develop against this project)

**Sign In / Providers → Email**
- Enable Email provider: **on**
- Confirm email: **on**
- Secure password change: **on**
- Require current password when updating: **on**
- Minimum password length: **8**; Password requirements: **Letters and digits**
- (Optional) Leaked password protection: on (paid plans)

**Sign In / Providers → Phone**: leave disabled. If the dashboard shows "Enable phone confirmations", leave it **on**.
(With phone auto-confirm, Supabase answers sign-ups for an existing email with "User already registered", which reveals
who has an account. Step 8 includes a check for this.)

**Emails → Templates** — paste each file from `supabase/templates/` and set the subject:

| Template | File | Subject |
|---|---|---|
| Confirm signup | `confirmation.html` | Confirm your MIMO account |
| Reset password | `recovery.html` | Reset your MIMO password |
| Change email address | `email_change.html` | Confirm your new MIMO email |
| Reauthentication | `reauthentication.html` | Your MIMO security code |
| Security notification: password changed (enable it) | `password_changed_notification.html` | Your MIMO password was changed |

The templates link to `{{ .SiteURL }}/auth/confirm/?token_hash=…`, which is why the Site URL must be exactly
`https://peppybug.github.io/mimo` (no trailing slash).

**Rate Limits / Attack Protection**: defaults are fine to start. Consider enabling CAPTCHA (hCaptcha or Turnstile) before
launch; it needs a small frontend change (`captchaToken`) that isn't built yet.

### 4. Real email delivery (required before real users)

Supabase's built-in mailer is for testing only: it only delivers to addresses of your Supabase team members and is
heavily rate-limited. For real sign-ups:

1. Pick an SMTP provider (e.g. Brevo or Mailjet, both EU-based, or Postmark/Resend).
2. Verify a sending domain with them. **This needs DNS changes** on that domain: SPF, DKIM (and ideally DMARC) records.
   Use a domain you control; Cloudflare already manages your `historycheck.net` mail routing, so a subdomain such as
   `mail.historycheck.net` or a future MIMO domain works.
3. Dashboard → **Authentication → Emails → SMTP Settings**: enable custom SMTP, enter host/port/user/password from the
   provider, sender name `MIMO`, sender address e.g. `hello@<your domain>`. The SMTP password stays in Supabase, never in
   this repo.
4. Raise **Rate Limits → emails per hour** to something sensible (e.g. 100).

### 5. Google sign-in (optional)

1. Google Cloud Console → APIs & Services → **OAuth consent screen**: External, app name MIMO, your support email,
   authorised domain `supabase.co` (and your own domain later). Scopes: `openid`, `email`, `profile`.
2. **Credentials → Create OAuth client ID** → Web application.
   - Authorised JavaScript origins: `https://peppybug.github.io`
   - Authorised redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback` (copy it from the Supabase Google
     provider page)
3. Supabase → **Sign In / Providers → Google**: enable, paste Client ID and Client Secret (the secret stays in Supabase).
4. Set `NEXT_PUBLIC_AUTH_GOOGLE=true` in step 6. Until then the Google button is hidden.

Google sign-in has **not** been tested end to end (it needs real Google credentials). Test it once configured.

### 6. Tell the website about the project (GitHub)

GitHub → repo **Settings → Secrets and variables → Actions → Variables** tab → **New repository variable**:

| Name | Value | Where to find it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` | Supabase → Project Settings → API (Data API) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` | Supabase → Project Settings → API Keys → Publishable key |
| `NEXT_PUBLIC_AUTH_GOOGLE` | `true` or `false` | `true` only after step 5 |

Use *Variables*, not *Secrets*: these values are public by design and end up in the built JavaScript. (A legacy `anon`
JWT key also works in the publishable-key slot, but prefer the publishable key.) Never add the secret key here.

Then re-run the **Deploy to GitHub Pages** workflow (Actions tab → Run workflow), or push a commit.

### 7. Local development (optional)

```bash
cp .env.example .env.local   # then fill in the values
npm run dev
```

Or run the whole stack locally with Docker: `npx supabase start` prints a local URL and publishable key. Emails land in
Mailpit at <http://127.0.0.1:54324>. `supabase/config.jsonc` mirrors the production settings above.

### 8. Check production after switching on

- Sign up with a real address → you get the MIMO-styled email → the link opens `/auth/confirm/` and lands on `/account/`.
- Sign up again with the same address → same "Check your inbox" screen, no error.
  Also from a terminal: `curl -s -X POST https://<ref>.supabase.co/auth/v1/signup -H "apikey: <publishable key>" -H "content-type: application/json" -d '{"email":"<that address>","password":"Another123"}'`
  should return a user object with `"identities":[]`, **not** `user_already_exists`. If it says `user_already_exists`,
  revisit the phone-confirmation note in step 3.
- Forgot password → email → new password → sign in.
- Delete the test account from `/account/`, and confirm it disappears from Authentication → Users.

## Environment variables

| Variable | Public? | Used by | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | browser | Supabase project URL. Empty = accounts off. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | browser | Publishable (client) key. Empty = accounts off. |
| `NEXT_PUBLIC_AUTH_GOOGLE` | yes | browser | `"true"` shows "Continue with Google". |
| `NEXT_PUBLIC_BASE_PATH` | yes | build | Already set by the workflow (`/mimo`). |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` / `_SECRET` | **no** | local Supabase CLI only | Only if you test Google against the local stack. Keep in your shell/`.env` for the CLI, never `NEXT_PUBLIC_`. |

`NEXT_PUBLIC_*` values are baked into the static files at build time (see the Next.js environment variables guide), so
changing them needs a rebuild.

## Plans and billing

Every account is **MIMO Free**. `profiles.plan` exists (`free | plus | pro`) so a future billing integration can set it
with the service role, but there is **no payment system**: "Get Plus" / "Get Pro" lead to a free sign-up with a note
that paid plans aren't on sale yet, and the account page says the same. When billing is built (e.g. Stripe), it must run
on a server (Supabase Edge Function + Stripe webhook) that writes `plan` with the service role.

## Testing

`tests/auth.e2e.mjs` drives a real browser against the local stack and reads emails from Mailpit. It creates and
deletes throw-away accounts, so **only point it at the local stack**.

```bash
npx supabase start
```

```bash
npm run build   # with .env.local pointing at the local stack
```

```bash
(cd out && python3 -m http.server 3100 --bind 127.0.0.1)
```

```bash
node tests/auth.e2e.mjs /tmp/mimo-auth-shots
```

It needs Playwright with Chromium available (`npm i -D playwright && npx playwright install chromium` if you don't have
it). The local `site_url` in `supabase/config.jsonc` is `http://127.0.0.1:3100`, matching the command above.

What it covers (36 checks): registration and validation; existing-email neutrality; sign-in blocked until confirmed;
confirming by link and by 6-digit code; reused/expired links; the desktop avatar menu; session survives reload; profile
name/avatar save; password change (current password checked, wrong one rejected, old password stops working); sign out;
sign out on all devices (other device's refresh token revoked); `/account/` redirects when signed out; wrong password
and unknown email give the same message; safe and unsafe `?next=`; forgot password (unknown email sends nothing);
the full reset flow opened in a second browser, then the reused reset link fails; `/reset-password/` refused for a normal
session; RLS (anonymous read, cross-user read/update, self-upgrade of `plan`, direct insert/delete, constraint checks,
anonymous `delete_my_account`); mobile sign-in, account page and menu; no horizontal overflow on phones; keyboard-only
sign-in; and account deletion (requires typing DELETE, removes auth user and profile, leaves other users alone).

## The dashboard (`/account/`)

| Section | What's real today | Waiting for |
| --- | --- | --- |
| Overview | Greeting, crew member, plan, member-since date, setup checklist (name, crew member), quick links | Usage numbers and recent chats need the chat backend |
| My chats | Honest empty state | A `conversations` table (RLS: owner only) and the chat app |
| My profile | Name and crew member, saved to `profiles`, shown on every device | — |
| My plan | Current plan from `profiles.plan`, its features, Plus/Pro marked "not on sale" | Billing (server-side, sets `profiles.plan`); no buy buttons exist |
| Security | Sign-in methods (email/password, Google), session method, last sign-in, change/set password, sign out (here / everywhere), delete | A per-device session list needs a server function (Supabase doesn't expose other sessions to the browser) |
| Settings | Reduce motion, mascot eye-tracking (saved to the account), cookie settings (this browser), download my data | — |
