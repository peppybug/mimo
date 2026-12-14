-- MIMO engine foundation: structured answers (tool steps), channels (text now, voice later), per-request rate limiting,
-- and operator control over tools. Additive only: existing rows keep working (steps default to none, channel to text).

-- ---------------------------------------------------------------- messages: what happened while answering
-- steps: one entry per model call in the turn, e.g.
--   [{"model": "claude-opus-5-5", "text": "Let me check.", "calls": [{"id": "...", "name": "get_current_time", "input": {}}],
--     "results": [{"callId": "...", "name": "get_current_time", "label": "Checking the time", "content": "...", "isError": false}]},
--    {"model": "claude-opus-5-5", "text": "It's Monday.", "calls": [], "results": []}]
-- Used to show the person what MIMO did, and to give the model the same context in later turns.
alter table public.messages
  add column steps jsonb not null default '[]'::jsonb,
  add column channel text not null default 'text' check (channel in ('text', 'voice'));

-- ---------------------------------------------------------------- requests: one row per turn, for rate limiting
-- A turn can make several model calls (tools), so usage_events can't be used to count requests.
create table public.ai_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  channel text not null default 'text' check (channel in ('text', 'voice')),
  created_at timestamptz not null default now()
);
create index ai_requests_user_created on public.ai_requests (user_id, created_at desc);
alter table public.ai_requests enable row level security;
-- No policies: only the server (service role) reads or writes it.
revoke all on table public.ai_requests from anon, authenticated;
grant all on table public.ai_requests to service_role;

-- ---------------------------------------------------------------- settings: tools
alter table public.ai_settings
  -- Tools MIMO may use (names from supabase/functions/_shared/mimo/tools.ts). Remove a name to switch it off.
  add column enabled_tools text[] not null default array['get_current_time'],
  -- Most model calls in one turn (each tool round trip is one more). The last one is offered no tools.
  add column max_tool_steps integer not null default 6 check (max_tool_steps between 1 and 20);
