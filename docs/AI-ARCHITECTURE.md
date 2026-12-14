# MIMO architecture: one assistant, many models, every channel

## The goal

MIMO is meant to be a personal AI assistant with its own identity, not a wrapper around one company's chatbot.

What people should eventually be able to do:
- talk to MIMO naturally, by text or by voice: call it, interrupt it, switch between Dutch and English;
- have it research, write code, create things and solve problems;
- have it carry out real tasks, with their explicit permission.

Behind that sits **one MIMO**: one personality, one memory, one set of tools and one conversation history, whichever channel the person uses. Underneath, it routes each job to the most suitable AI model from several providers. No single provider is load-bearing.

This document describes the architecture that makes this possible, and what exists today. **Setup, limits and tests are in [AI.md](AI.md).**

## Status vocabulary

Nothing is called "working" unless it reached the last level.

| Status | Meaning |
| --- | --- |
| **Designed** | The architecture has a place for it; no code yet. |
| **Built** | Code exists and type-checks. |
| **Tested locally** | Automated tests pass against a local Supabase stack, using the local mock model. |
| **Verified with a real provider** | Tested end to end with a real model API (e.g. Anthropic). |
| **Verified deployed** | Tested on the hosted Supabase project and the live site. |

## Layers

```
 Channels (transport only)            MIMO core (shared by every channel)                 Providers (replaceable)
┌───────────────────────────┐     ┌──────────────────────────────────────────────┐     ┌────────────────────────┐
│ Text chat   /chat  (SSE)  │────▶│ context.ts  who, may they, limits, history   │     │ Anthropic (Claude)     │
│ Voice       /voice-llm *  │────▶│ persona.ts  identity, generated capabilities │     │ OpenAI                 │
│ Agent jobs  (queue) *     │────▶│ engine.ts   turn + tool loop, risk rules     │────▶│ Google (Gemini)        │
└───────────────────────────┘     │ router.ts   model choice per task, fallback  │     │ (more: one adapter)    │
                                  │ tools.ts    what MIMO can do, with risk      │     └────────────────────────┘
                                  │ store.ts    answers, steps, usage, titles    │
                                  │ memory *    facts the person lets MIMO keep  │     Voice provider (replaceable)
                                  └──────────────────────────────────────────────┘     ElevenLabs Agents *, later
                                                 Postgres + Storage (RLS)                OpenAI Realtime / Gemini Live
   * = designed, not built
```

Code: `supabase/functions/_shared/mimo/` (core), `_shared/ai/` (model layer), `chat/` (text channel).

### Rules that keep it open

1. **Channels are transport.**
   - A channel turns its protocol into a call to `runTurn()` and streams the events back.
   - It never talks to a model, decides which model to use, runs a tool or applies limits itself.
   - So adding voice is a new transport, not a second brain.
2. **MIMO's own vocabulary.**
   - The core speaks MIMO types: text, image, document, tool call, tool result.
   - Each provider adapter translates to and from its API, including the awkward parts: OpenAI's separate `tool` messages, Gemini's function responses, and replaying Anthropic and Gemini reasoning state within a tool loop.
   - Nothing outside `providers/` knows which company answered.
3. **Models are data.**
   - `ai_models` holds capabilities (images, PDFs, tools, context size) and prices; `ai_routes` lists models per task.
   - Today's tasks are `chat` and `title`; `voice` (fast) and `agent` (strong planning) come later.
   - The router filters by what the request needs and falls back across providers before any text has streamed.
   - Changing the best model for a job is a row update.
4. **Capabilities are generated, never hard-coded.**
   - The persona tells the model what it can and can't do, from the tools actually switched on.
   - Add a web tool and MIMO stops saying it can't browse; switch it off and MIMO says so again.
5. **Consequential actions need the person, every time.**
   - Tools declare a risk level: `read`, `draft` or `act`.
   - The engine refuses `act` calls outright today; this is enforced and unit-tested.
   - When the first `act` tool arrives, it will create a `pending_actions` record showing exactly what will happen. Only the person's own confirmation, verified on the server, executes it.
   - Completion is reported from the external service's response, never assumed.
6. **Secrets never reach a model.**
   - Provider keys are server secrets.
   - Future connected-account tokens will be stored encrypted and used only inside tool code.
   - The model sees tool *results*, never credentials.
7. **Everything is accounted.**
   - Every model call and every tool run is a `usage_events` row with its real cost.
   - Every turn is an `ai_requests` row (rate limits).
   - Allowances, the daily spend cap and the dashboard all read the same ledger.

## Where the vision plugs in

| Capability | How it fits | Status |
| --- | --- | --- |
| Text chat (streaming, files, history, rename/delete, titles) | `chat` channel → engine | **Tested locally**. Awaiting a real-provider and deployed check (needs your API key and deploy, see AI.md). |
| Multi-provider routing and fallback | `router.ts` + `ai_models`/`ai_routes` | Anthropic: **built** (adapter written, no live call yet). OpenAI and Google: **built**, untested. Routing and fallback logic: **tested locally**. |
| Tool loop with risk levels | `engine.ts` + `tools.ts` | **Tested locally** (unit and E2E): tools run, results return to the model, tool steps are saved and replayed in later turns, act tools are refused, the step limit holds. |
| First tool: current date and time | `get_current_time` (read) | **Tested locally**. |
| Showing what MIMO did | tool events → "What MIMO did" trail in the chat | **Tested locally**. |
| Voice: ElevenLabs as the voice interface | A `voice-llm` channel: ElevenLabs handles speech, turn-taking and interruptions, and calls MIMO's endpoint as its "custom LLM" for every reply. Same engine, history, tools and persona (`channel: "voice"` switches to a spoken style). Voice turns are saved with `messages.channel = 'voice'` in the same conversations. | **Designed**. ElevenLabs' current custom-LLM format, pricing, limits and data-residency options still need checking from their docs. The docs site wasn't reachable from the build environment. |
| Replaceable voice provider | OpenAI Realtime and Gemini Live would be other voice transports. Where they run their own speech model, MIMO's persona and tools are given to them, and their tool calls route back to MIMO's tools. | **Designed** |
| Research (web search, reading pages) | `read` tools with a search API; results cited back to the person | **Designed** |
| Writing and running code | A `code` capability: a sandboxed execution tool (not in the Edge Function itself) | **Designed** |
| Creating files | `draft` tools that save to the person's Storage folder | **Designed** |
| Memory | A `memories` table the person can see and edit; a `read` tool to recall and a `draft` tool to propose saving; included in context per turn | **Designed** |
| Long tasks / agents | An `agent` route and a job runner calling `runTurn` repeatedly with saved progress (`tasks`, `task_steps`), resumable after failures; progress shown in the chat | **Designed** |
| Real-world actions | `act` tools + `pending_actions` + connected accounts with per-service permissions the person controls | **Designed**; refusal of act calls is enforced today |
| Plan allowances | `plan_limits` (monthly cost, voice seconds, tool calls) checked in `admit()` | Cost check **built**; voice and tool allowances **designed**; numbers to be decided |

## Hosting

- The website stays static on GitHub Pages.
- All server code runs as Supabase Edge Functions next to the database (EU), so keys stay on the server and every rule is enforced there.
- Long agent jobs and code execution will need a worker with longer run times than an Edge Function. That's a decision for when agents are built, and nothing in the core assumes Edge Functions.

## Decisions taken by the owner

- **Multi-model:** MIMO combines models from several providers, routing each task to the most suitable model. MIMO must never depend on one provider.
- **Who can chat:** testers only for now (`profiles.ai_access`). `plan_limits` stays empty until allowances are decided.
- **Voice:**
  - ElevenLabs Agents as the *voice interface* only; MIMO's own backend stays the intelligence.
  - Text and voice share history, memory, tools and personality.
  - Dutch and English with natural switching, interruptions and low latency.
  - The voice provider stays replaceable (OpenAI Realtime and Gemini Live to be evaluated later).
  - ElevenLabs' current API, pricing and limits are to be verified before building.
- **Consequential actions** (orders, payments, messages, bookings) always need explicit confirmation, shown exactly before execution.
- **Supabase plan:** Free.

## Phase 1 audit (for reference)

At the start there was no backend, AI provider, storage or API key. The site was a static export with Supabase Auth and one `profiles` table. That's why the backend was added as Supabase Edge Functions instead of a new host.
