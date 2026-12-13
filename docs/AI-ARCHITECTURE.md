# MIMO AI: audit and proposed architecture

Status: the Phase 1 audit and proposal, kept for reference. **Built so far:** the Edge Function backend, the provider-independent intelligence layer, and MIMO Chat with usage tracking and limits. See [AI.md](AI.md) for what works, how to switch it on, and the tests.

**Decisions taken by the owner:**
- **Multi-model:** MIMO combines models from several providers. Each task is routed to the most suitable model by the database's routes, and MIMO is never tied to one provider.
- **Who can chat:** testers only for now (`profiles.ai_access`). `plan_limits` stays empty until allowances are decided.
- **Voice:** ElevenLabs Agents as the *voice interface* only, calling MIMO's own endpoint (custom LLM). Text and voice then share one brain, history, memory and tools. The voice provider stays replaceable, so OpenAI Realtime and Gemini Live can be evaluated later. ElevenLabs' current API, pricing and limits are to be verified before building.
- **Consequential actions** (orders, payments, messages, bookings) always need explicit user confirmation, shown exactly before execution.
- **Supabase plan:** Free.

## 1. Audit: what exists today

| Area | Today |
| --- | --- |
| Frontend | Next.js 16 App Router, **static export** (`output: "export"`), React 19, Tailwind v4, motion. Deployed to GitHub Pages under `/mimo`. |
| Backend | **None of our own.** No API routes, no server functions, no Edge Functions. Static export cannot run server code. |
| Auth | Supabase Auth (email/password, email codes and links, Google). Session in localStorage (`mimo-auth`), PKCE. |
| Database | Supabase Postgres (EU). One app table: `profiles` (RLS, users may only update `display_name`, `avatar`, `preferences`; `plan` is server-only). One RPC: `delete_my_account()`. |
| Storage | Supabase Storage is **not used** (disabled in local config, no buckets). |
| AI model / AI API | **None connected.** No SDK, no keys, no provider code anywhere in the repo. |
| Account dashboard | `/account/` overview, chats (honest empty state), profile, plan, security, settings. Usage and chats show "nothing yet" because nothing exists to measure. |
| Tests | `tests/auth.e2e.mjs`, 40 end-to-end checks against a local Supabase stack. |

### Hosting limitation

GitHub Pages only serves files. An AI product needs code that runs on a server, because:

- model and voice API keys must never reach the browser;
- usage has to be counted and allowances enforced where the user can't tamper with them;
- tools such as web research run on the server, and consequential actions need a server-side confirmation gate.

## 2. Recommendation: keep the site, add Supabase Edge Functions

There's no need for a new host. Supabase (already used for accounts) runs **Edge Functions**: server-side TypeScript (Deno) next to the database, with secrets stored on the server.

```
Browser (GitHub Pages, static)                     Supabase (EU)
┌──────────────────────────────┐   HTTPS + user JWT   ┌───────────────────────────────────────┐
│ /chat/  (chat UI, voice UI)  │ ───────────────────▶ │ Edge Function `chat` (SSE stream)     │
│ /account/ (dashboard)        │ ◀─── stream ──────── │  ├─ verify JWT → user id              │
└──────────────────────────────┘                      │  ├─ check allowance (usage ledger)    │
                                                      │  ├─ load conversation + files          │
                                                      │  ├─ MIMO intelligence layer            │
                                                      │  │    personality · routing · tools    │
                                                      │  │    provider adapters ───────────────┼──▶ model provider(s)
                                                      │  └─ save messages + usage (service)   │
                                                      │ Postgres: conversations, messages,     │
                                                      │   attachments, usage_events, plans,     │
                                                      │   pending_actions (all RLS)             │
                                                      │ Storage: private `attachments` bucket   │
                                                      └───────────────────────────────────────┘
```

- **Secrets** live in Supabase function secrets (`supabase secrets set ...`), never in the frontend or the repo.
- **Account isolation**: every table has RLS keyed on `auth.uid()`. Writes that matter (assistant messages, usage) are made only by the function with the service role, after it has verified the caller's JWT.
- **Streaming**: the function returns Server-Sent Events; the browser renders tokens as they arrive.
- **Limits to know**: Edge Functions have a wall-clock limit per request (150 s on the Free plan, longer on paid plans), so long agent tasks will need to be broken into steps (see §5).

If MIMO later outgrows Edge Functions (long-running agents, heavy file processing), the same intelligence layer can move to a container host (e.g. Fly.io or Cloud Run in the EU) without touching the frontend.

## 3. The MIMO intelligence layer (provider-independent)

```
supabase/functions/_shared/ai/
  types.ts        // MIMO's own message, content-part, tool, usage and stream-event types
  providers/
    anthropic.ts  // adapter: MIMO types ⇄ provider API (official SDK), streaming, tool calls
    openai.ts     // later, same interface
    google.ts     // later, same interface
  models.ts       // registry: id, provider, capabilities (vision, pdf, tools, max context/output), prices
  router.ts       // picks a model per task + plan; falls back on errors / overload
  persona.ts      // MIMO's system instructions + the chosen crew personality
  tools/          // tool registry: schema, risk level, cost, handler
  usage.ts        // token + cost accounting, allowance checks
```

- **One interface** (`stream(request) → AsyncIterable<MimoEvent>`) for every provider. The UI and database only see MIMO's types.
- **Capabilities are declared, not assumed**: the UI only offers image/PDF upload, tools or voice when the selected model's registry entry says it supports them.
- **Personality**: one MIMO system prompt plus the user's crew member as tone (Friendly, Focused, Playful, Calm, Go-getter). It is the same on every model.
- **Fallback**: on overload or a provider error, the router retries on the next model in the list and records which model answered.
- **Usage**: every model call writes a `usage_events` row (input, output and cached tokens, model, cost computed from the registry's prices). Voice minutes and tool calls are written the same way.

## 4. Voice (Phase 4) options

| Option | How it works | Interruptions and turn detection | Dutch + English | Same brain as chat? | Complexity |
| --- | --- | --- | --- | --- | --- |
| **ElevenLabs Agents** with a custom LLM | ElevenLabs handles speech-to-text, turn-taking and voices; it calls **our** LLM endpoint for every reply | Yes, built in | Yes, many languages and voices | **Yes**: replies come from our intelligence layer, with the same history, memory and tools | Medium |
| OpenAI Realtime | One speech-to-speech model over WebRTC | Yes | Yes | Partly: the speech model *is* the brain, so personality and tools must be mirrored there | Medium |
| Google Gemini Live | Speech-to-speech over WebSocket | Yes | Yes | Partly (same as above) | Medium |
| Do it yourself (streaming STT + LLM + streaming TTS) | Our own pipeline | We build barge-in and turn detection | Depends on the parts | Yes | High |

Recommendation: **ElevenLabs Agents with MIMO's own LLM endpoint**. It's the only option where voice and chat share one brain, personality and tool system by construction. Pricing for all of these changes often and is per minute; confirm current prices before launch.

## 5. Agent (Phase 5)

- A **manual tool loop** in the intelligence layer: model → tool calls → results → model, with progress events streamed to the UI. It's manual, not hosted, because every consequential action must stop for the user.
- Each tool declares a **risk level**:
  - `read` (web search, fetch a page, read an uploaded file) runs automatically;
  - `draft` (write an email, create a file) runs and shows the result;
  - `act` (send, buy, book, post) never runs from the model. It creates a `pending_actions` row showing exactly what will happen. Only the user's own click on a server-verified confirmation executes it, and the result reported is the external service's response.
- Credentials for connected services stay in the database (encrypted) and are used only inside tool handlers. They never enter the model's context.
- Long tasks are stored as task records and steps, so a task can resume after a timeout or failure instead of starting over.
- First tools, all safe to test: web search and page reading, document Q&A over uploads, creating downloadable files, task lists, and email *drafts*.

## 6. Plans, allowances and cost (Phases 6–7)

- The `plan_limits` table holds per-plan allowances (per period: model cost or tokens, voice minutes, tool calls, file size). **It's empty until you decide the numbers.** Until then, only an operator-set safety cap applies.
- Each request is checked against the user's usage in the current period *before* calling a model, and the real cost is recorded *after*. The dashboard shows used/remaining from the same ledger, so the numbers are real.
- Abuse prevention:
  - a per-user rate limit (requests per minute);
  - a maximum input size and file size;
  - a maximum output per reply;
  - a global daily spend cap that pauses AI for everyone if exceeded, rather than running up an unbounded bill.

## 7. Open decisions (for the owner)

1. Which model provider to start with, and its API key (set as a Supabase secret).
2. Allowances for MIMO Free, and the global daily spend cap.
3. The voice stack (needed at Phase 4).
4. Supabase plan (Free vs Pro), which sets Edge Function time limits and storage size.
