# MIMO AI: how it works, how to switch it on, how to test it

Status, 16 December 2026 (status levels are defined in [AI-ARCHITECTURE.md](AI-ARCHITECTURE.md#status-vocabulary)):
- **MIMO Chat (text), the engine and its tool loop:** *tested locally* with the mock model.
- **Deployed environment:** migrations applied and the `chat` function deployed on the hosted project. Sign-in, the tester gate, the rate limit and the "no model connected" path are checked against it.
- **Real models:** not verified yet. No `ANTHROPIC_API_KEY` is set, so no real model has answered. Next: add the key, then run `tests/live.e2e.mjs`.
- **Voice, research, memory, agents and real-world actions:** *designed*, not built (see [What's not built yet](#whats-not-built-yet)).

The architecture, the long-term vision and where each capability plugs in are in [AI-ARCHITECTURE.md](AI-ARCHITECTURE.md).

## How it fits together

```
Browser (GitHub Pages, static)                Supabase (EU)
┌────────────────────────────┐  JWT    ┌──────────────────────────────────────────────┐
│ /chat/  ChatApp            │───────▶ │ Edge Function `chat` (Deno, server-side)     │
│  - reads its own convos,   │  SSE    │  1. checks the user's session                │
│    messages, files (RLS)   │◀─────── │  2. checks access, rate limit, spend cap     │
│  - uploads files to its    │         │  3. builds history + files, MIMO persona     │
│    own Storage folder      │         │  4. router → provider adapter → model API    │
│ /account/  usage + chats   │         │  5. streams the reply, saves it, records cost│
└────────────────────────────┘         │ Postgres: conversations, messages,           │
                                       │   attachments, usage_events, ai_models,      │
                                       │   ai_routes, ai_settings, plan_limits        │
                                       │ Storage: private `attachments` bucket        │
                                       └──────────────────────────────────────────────┘
```

- **No model key ever reaches the browser.** Keys are Edge Function secrets. The browser only has the public Supabase URL and publishable key.
- **MIMO's brain doesn't belong to one provider.**
  - `supabase/functions/_shared/ai/` defines MIMO's own types: messages, files, usage and errors.
  - There's one small adapter per provider: Anthropic, OpenAI, Google, plus a local-only mock.
  - A router picks the model for each task from the database. Changing or adding a model is a database row, not a code change.
  - Future voice (ElevenLabs as the voice interface) and agent work will call this same layer, so text and voice share one brain, history and tool set.
- **Fallback:** if a model fails *before* it has written anything (overloaded, rate-limited, down), the router tries the next model on the route. Once text has streamed, it stops and shows an error with **Try again** instead of mixing two answers.

### Code map

| Path | What it does |
| --- | --- |
| `supabase/migrations/20261214120000_ai.sql` | Tables, row-level security, the Storage bucket and policies, usage functions, the model registry and safety settings |
| `supabase/migrations/20261215090000_mimo_engine.sql` | Tool steps and channel on messages, the request log for rate limits, tool settings |
| `supabase/functions/chat/index.ts` | The text channel: parses the request, streams engine events as SSE, saves the result |
| `supabase/functions/_shared/mimo/engine.ts` | One MIMO turn, for any channel: models, fallback, the tool loop and its risk rules |
| `supabase/functions/_shared/mimo/tools.ts` | MIMO's tools, each with a risk level (`read`, `draft`, `act`) |
| `supabase/functions/_shared/mimo/context.ts` | Who's asking, access and limits (`admit`), model routes, history (including earlier tool steps) |
| `supabase/functions/_shared/mimo/store.ts` | Saving answers with their steps, the usage ledger, titles |
| `supabase/functions/_shared/ai/types.ts` | Provider-independent types, `ProviderError`, cost calculation |
| `supabase/functions/_shared/ai/router.ts` | Picks models for a task (`chat`, `title`, later `voice`, `agent`), handles fallback |
| `supabase/functions/_shared/ai/persona.ts` | MIMO's system prompt: personality, Dutch/English, text or voice style; what MIMO can and can't do is generated from the enabled tools |
| `supabase/functions/_shared/ai/providers/*.ts` | One adapter per provider |
| `src/lib/chat.ts` | Browser side: list, rename and delete conversations, upload files, read the stream |
| `src/components/chat/` | The chat UI (`ChatApp.tsx`) and Markdown and code rendering (`Markdown.tsx`) |
| `src/components/dashboard/ChatData.tsx` | Recent conversations and this month's usage in the dashboard |
| `tests/chat.e2e.mjs` | 19 end-to-end checks (local) |
| `tests/live.e2e.mjs` | 17 checks of the deployed system with a real model (paid) |
| `supabase/migrations/20261216090000_cost_guards.sql` | Atomic rate limit, the request size limit, refusal fallback off |
| `supabase/functions/_tests/engine_test.ts` | 11 unit tests of the engine's rules |

## What the chat does today

- **Replies:** streaming, from the model the router picks.
- **Formatting:** Markdown with tables and highlighted code blocks with a copy button. Raw HTML from the model is never rendered.
- **Conversations:**
  - several conversations, saved per account and shown on every device;
  - rename and delete;
  - deleting a conversation also deletes its files;
  - automatic titles, made by a small, cheap model.
- **Files:**
  - images (PNG, JPEG, WebP, GIF), PDFs, and text or code files (txt, md, csv, json, html, css, js, ts, py, xml, yaml, sql);
  - up to 5 per message, 10 MB each;
  - attach by button, paste or drag and drop;
  - files go to a private bucket, in a folder only that user can read;
  - images and PDFs are only sent to models that declare support for them (`supports_images`, `supports_pdf`); otherwise the chat says no model can read that file.
- **Context:** earlier messages, newest first, up to a character budget. Files are re-sent for the 3 most recent messages that have files; older files are mentioned by name.
- **Stopping, errors and retries:**
  - **Stop:** the server saves what was written, marked "Stopped".
  - **Errors** show a clear message with **Try again**. A failed answer is saved as an error, never as an answer, and isn't sent back to the model as history.
  - If a message can't be sent at all (rate limit, network), the typed text and files go back into the composer.
- **Languages:** MIMO answers in the language you write in (Dutch or English) and switches when you do.
- **Honesty:** the persona tells the model what MIMO can't do yet (no web access, no memory across conversations, no actions), and every answer shows which model wrote it.

## Access, limits and cost

| Control | Where | Default |
| --- | --- | --- |
| Who can chat | `profiles.ai_access` (only the server or an operator can set it), or a row in `plan_limits` for their plan | Nobody (testers only) |
| Messages per minute, per user (every admitted request is logged in `ai_requests`, including ones that fail later; checking and logging are one locked step, so simultaneous requests can't all slip through) | `ai_settings.requests_per_minute` | 8 |
| Largest request (input tokens: message, history and files together; counted exactly by Anthropic when files are attached, estimated generously otherwise; checked before any model is called, and a refused message isn't kept) | `ai_settings.max_input_tokens` | 200 000 (≈ $0.80 on Opus 5.5) |
| Tools MIMO may use | `ai_settings.enabled_tools` | `{get_current_time}` |
| Model calls per turn (each tool round trip is one more; the last one gets no tools) | `ai_settings.max_tool_steps` | 6 |
| Longest message | `ai_settings.max_input_chars` | 40 000 characters |
| Longest answer | `ai_settings.max_output_tokens` (also capped per model) | 8 000 tokens |
| Files per message | `ai_settings.max_attachments_per_message` | 5 (10 MB each, enforced by the bucket) |
| History sent with each message | `ai_settings.history_char_budget` | 120 000 characters |
| **Daily spend cap, everyone together** | `ai_settings.daily_spend_cap_usd` | **$5/day**: once reached, chat pauses for everyone until midnight UTC. Checked when a request starts, so answers already running can take the day slightly past it (see below). If today's spend can't be read, chat pauses. |

**Usage tracking:**
- Every reply and title is recorded in `usage_events`, with tokens and the cost calculated from the prices in `ai_models`.
- If an answer is stopped or breaks off, Anthropic's own token counts from the stream so far are recorded. Only if the provider reported nothing is the row an `estimated` one, from the measured request size (never from raw file bytes).
- A request refused before reaching a model (no access, rate limit, spend cap, too large) records no cost. A provider error before any output records none either.
- Costs are priced on the model that actually answered.
- Users see their own monthly totals (conversations, messages, tokens) in the dashboard.
- No allowance is shown yet because none exists: MIMO Free limits are a decision you haven't made, and the dashboard says so.

**Rough cost (Claude Opus 5.5 at $4 input / $20 output per million tokens):**
- A short exchange with a little history (~3 000 tokens in, ~600 out, thinking included) costs about **$0.02–0.03**.
- So the $5 cap covers roughly 150–250 such messages a day across all testers.
- Long conversations and PDFs cost more, because history and files are re-sent each turn (prompt caching reduces repeat costs).
- Check current prices before changing the cap.

**Worst cases, and the hard ceiling:**
- One model call can cost at most about $1.16: 200 000 input tokens written to the prompt cache ($1.00) plus 8 000 output tokens ($0.16).
- A turn that uses tools makes up to `max_tool_steps` (6) calls, but later calls read the cache (about $0.20 each). So the worst single turn is about $2.20. With today's one tool, that's very unlikely.
- The daily cap stops new requests, not ones already running. A tester sending large requests as fast as the rate limit allows could take a day past $5 before the cap catches up.
- So also set a **monthly spend limit in the Anthropic Console** (Settings → Limits). It's the ceiling MIMO's own code can't overshoot.

**Refusal fallback (Anthropic): off.**
- Anthropic can re-run a declined request on another Claude model (`options.fallbacks = "default"`). That model may cost more, and the declined part is billed too.
- So it's switched off (migration `20261216090000_cost_guards.sql`): a declined request ends as a refusal, shown in the chat.
- MIMO's own fallback (Opus → Sonnet when Opus is down or overloaded, before any text) stays on. Sonnet is cheaper.
- To turn the refusal fallback back on, after checking its billing against real usage:

```sql
update public.ai_models set options = options || '{"fallbacks": "default"}' where id in ('claude-opus-5-5', 'claude-sonnet-5-5');
```

## Switch it on

You need: the Supabase project the site already uses (Free plan is fine), its database password, and an Anthropic API key. Nothing is ever pasted into the code or into a chat.

### 1. Get an Anthropic API key

1. Go to **console.anthropic.com** and sign in (or create an account).
2. Open **Settings → Billing** and add credit or a payment method. The API is paid per use and is separate from any Claude subscription.
3. Optional, recommended: in **Settings → Limits**, set a monthly spend limit you're comfortable with, as a second safety net next to MIMO's daily cap.
4. Open **Settings → API keys → Create key**, name it `mimo-edge`, and copy it. You'll paste it into Supabase in step 4. Don't save it anywhere else.

### 2. Link this repository to your Supabase project (one time, on your computer)

```bash
npx supabase login
```

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
```

`YOUR_PROJECT_REF` is in Supabase → **Project Settings → General → Project ID**. The CLI asks for your database password.

### 3. Add the database tables

```bash
npx supabase db push
```

- This applies any migrations in `supabase/migrations/` your project doesn't have yet, in order. (On the current project they are all applied already.)
- It only **adds** things: new tables, a column `profiles.ai_access` (default off), the private `attachments` Storage bucket and its policies, usage functions, and the Claude model rows.
- It doesn't change or delete existing data.
- `supabase/seed.sql` (the local test model) is **not** sent; `db push` doesn't run seeds.

To undo it later, you'd drop those tables, the column and the bucket. Ask before doing that on a project with real chats.

### 4. Store the key as a secret

In Supabase:
1. Open **Edge Functions → Secrets** (or **Project Settings → Edge Functions**).
2. Click **Add new secret**.
3. Set the name to `ANTHROPIC_API_KEY` and paste the key from step 1 as the value.
4. Click **Save**.

Optional secrets:
- `OPENAI_API_KEY` and `GEMINI_API_KEY`: only needed once you add OpenAI or Google models (see below).
- `MIMO_ALLOWED_ORIGINS`: a comma-separated list of sites allowed to call the function from a browser. The default is `https://peppybug.github.io` plus localhost. Set it if you move to a custom domain, for example `https://mimo.example.com`.

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to Edge Functions automatically. Don't add them.

**Never set `MIMO_ENABLE_MOCK_PROVIDER` on the hosted project.**

### 5. Deploy the function

```bash
npx supabase functions deploy chat --no-verify-jwt
```

`--no-verify-jwt` is intended. The function checks every request's session itself, with Supabase Auth, and refuses requests without a valid session (401). The gateway check is turned off because it doesn't support the newer API keys.

### 6. Give yourself (and testers) access

In Supabase:
1. Open **SQL Editor → New query**.
2. Run the following, with the tester's email:

```sql
update public.profiles set ai_access = true
where id = (select id from auth.users where email = 'tester@example.com');
```

The person may need to reload the site. **Chat with MIMO** then appears in their account menu, the dashboard's **Start a conversation** opens `/chat/`, and the chat page works.

To remove access, set it to `false`.

### 7. Try it

Open the live site, sign in as a tester and go to **/chat/**. If something fails, see **Edge Functions → chat → Logs** in Supabase. The logs never contain message text or keys.

No GitHub change is needed: the site finds the function at `NEXT_PUBLIC_SUPABASE_URL/functions/v1`. You only need the repository variable `NEXT_PUBLIC_FUNCTIONS_URL` if you host the function somewhere else.

## Change models, add OpenAI or Google

Models and routes are rows, edited in **SQL Editor**:

```sql
-- See what's configured
select id, provider, api_model, enabled, input_usd_per_mtok, output_usd_per_mtok from public.ai_models;
select * from public.ai_routes order by task, position;

-- Example: use Sonnet first for chat, Opus as fallback
update public.ai_routes set model_id = 'claude-sonnet-5-5' where task = 'chat' and position = 1;
update public.ai_routes set model_id = 'claude-opus-5-5'   where task = 'chat' and position = 2;

-- Example: add an OpenAI model (fill in the CURRENT model id and prices from OpenAI's pricing page)
insert into public.ai_models (id, provider, api_model, label, input_usd_per_mtok, output_usd_per_mtok,
  cache_read_usd_per_mtok, context_tokens, max_output_tokens, supports_images, supports_pdf, supports_tools)
values ('openai-main', 'openai', '<model id>', '<label shown to users>', <in>, <out>, <cached in>, <context>, <max out>, true, true, true);
insert into public.ai_routes (task, position, model_id) values ('chat', 3, 'openai-main');
```

- The OpenAI and Google adapters are written against their official SDKs but are **untested**: there were no keys to test them with. Test them with a tester account before routing real traffic to them.
- **Prices drive the cost figures and the spend cap, so they must be correct.** MIMO doesn't look them up itself.

## Testing

Two suites, both against the **local** stack (they create and delete accounts and change local settings):

| Suite | Checks |
| --- | --- |
| `tests/auth.e2e.mjs` | 40: accounts and dashboard |
| `supabase/functions/_tests/engine_test.ts` | 11 unit tests: a read tool runs and its result returns to the model; an `act` tool is never executed; a tool the model made up is refused; the step limit; no-model and provider errors; only registered tools can be enabled; the persona claims only abilities that tools provide; voice style; merging history turns |
| `tests/chat.e2e.mjs` | 19: the tester gate; 401 without a session; streaming, saving, titles and model label; history across turns; reload and a second (mobile) device; stop then retry; provider failure saved as an error; text and image upload; the 10 MB limit; rename and delete (files included); isolation (another user can't read, post into, retry, download, list or overwrite someone else's chats and files, or grant themselves access); the rate limit (429, typed text kept); the spend cap (503); oversized messages; tools (the time tool uses the browser's time zone, the "What MIMO did" trail shows while streaming and after reload, steps and tool usage are saved, and the next turn gets the tool step as history); usage rows and dashboard numbers; the data download includes chats and no tokens; no console errors; account deletion removes chats and files |

Local setup:

```bash
npx supabase start          # Postgres, Auth, Storage, Mailpit (needs Docker)
npx supabase db reset       # applies migrations + seed.sql (the local `mock-echo` model)
```

**Run the function.** `supabase/functions/.env` (gitignored) holds `MIMO_ENABLE_MOCK_PROVIDER=true`. Either:
- use the Supabase runtime:
  ```bash
  npx supabase functions serve chat --no-verify-jwt
  ```
- or run it with Deno directly:
  ```bash
  cd supabase/functions && SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=<local secret key from `supabase status`> MIMO_ENABLE_MOCK_PROVIDER=true deno run -A chat/index.ts
  ```
  This serves on :8000. Set `NEXT_PUBLIC_FUNCTIONS_URL=http://127.0.0.1:8000` in `.env.local`.

**Build and run the tests:**

```bash
npm run build && npx serve out -l 3100
```

```bash
SUPABASE_SECRET_KEY=<local secret key from `npx supabase status`> node tests/chat.e2e.mjs
```

Unit tests (from `supabase/functions`):

```bash
MIMO_ENABLE_MOCK_PROVIDER=true deno test -A _tests/
```

The mock model echoes what it receives.
- `#fail` in a message makes it fail.
- `#slow` makes it stream slowly.
- `#tool:<name>` makes it call a tool it was offered.
- `#rogue:<name>` makes it call one it wasn't offered, to check that MIMO refuses.

**Live check of the deployed system** (`tests/live.e2e.mjs`, 17 checks; costs real money, roughly $0.10–0.30 per run):
- **What it covers:**
  - a real answer, streamed through the hosted function;
  - history, saving, and a stopped answer's real token counts;
  - the live site in a browser: reopening a chat, the answer appearing as it's written, an image, a PDF and a text file read by the model, the time tool in Tokyo time, no console errors;
  - isolation between users, and the function's ownership checks;
  - every cost checked against tokens × prices;
  - the rate limit, the spend cap and the size limit.
- **Its inputs:** two existing test accounts (A a tester, B not), a Supabase access token, and the project URL and public key. The header of the file lists the variables.
- **What it leaves behind:**
  - It changes the limits only to make them stricter, for seconds, and restores them at the end, even on Ctrl-C.
  - It won't start if the limits already look like leftovers from an interrupted run.
  - It deletes the conversations and files it made. Their usage rows stay as the record of spending.

**What has *not* been tested:**
- A real model answering: no API key is configured yet.
- The OpenAI and Google adapters, including their tool-calling translation.
- Tool calling with a real model. The Anthropic tool format and the thinking-block replay follow the SDK's types, but haven't run against the live API.

## What's not built yet

- **More tools and agents (Phase 5):**
  - The tool loop is built, with one tool (`get_current_time`).
  - Web research, memory, file creation, code execution, long-running tasks and real-world actions are designed, not built.
  - The persona tells the model it can't do these, generated from the enabled tools.
  - The engine refuses any `act` tool until the confirmation flow exists.
  - Credentials will never be in the model's context.
- **Voice (Phase 4):**
  - Planned with ElevenLabs Agents as the voice interface, calling MIMO's own endpoint as a "custom LLM", so voice and text share history, persona and tools.
  - The engine, persona (spoken style) and schema (`messages.channel`) are ready for it.
  - ElevenLabs' current interface, pricing and limits still need checking. Their documentation site (elevenlabs.io) wasn't reachable from the build environment, so nothing about it has been verified.
- **Memory across conversations:** not built.
- **Plan allowances (Free/Plus/Pro):**
  - `plan_limits` is ready but empty until you decide the numbers.
  - When filled, the function checks each user's monthly cost against it before calling a model.
