-- MIMO AI: conversations, messages, attachments, usage, and the provider-independent model registry.
--
-- Security model
--   * Every user-owned table has RLS keyed on auth.uid(). Users can read their own rows.
--   * Users may rename and delete their own conversations. Everything else that matters (messages, usage,
--     model settings) is written only by the `chat` Edge Function with the service role, after it has checked the
--     caller's JWT. Users can't write messages or usage, and can't read or change the model registry or limits.
--   * AI access is opt-in per account (profiles.ai_access), and users can't grant it to themselves.

-- ---------------------------------------------------------------- access flag
alter table public.profiles add column if not exists ai_access boolean not null default false;
comment on column public.profiles.ai_access is 'May use MIMO AI. Set by the operator (testers). Not user-writable.';
-- (The existing column grant only lets users update display_name, avatar and preferences.)

-- ---------------------------------------------------------------- conversations
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text check (title is null or char_length(title) between 1 and 120),
  last_model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index conversations_user_updated on public.conversations (user_id, updated_at desc);
alter table public.conversations enable row level security;

create policy "Read own conversations" on public.conversations
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Rename own conversations" on public.conversations
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own conversations" on public.conversations
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, delete on table public.conversations to authenticated;
grant update (title) on table public.conversations to authenticated;
grant all on table public.conversations to service_role;

-- ---------------------------------------------------------------- messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  -- Plain text of the message (what the UI renders as markdown).
  text text not null default '' check (char_length(text) <= 200000),
  -- Attachment ids sent with a user message.
  attachment_ids uuid[] not null default '{}',
  status text not null default 'complete' check (status in ('complete', 'error', 'stopped')),
  error_code text,
  -- Which model actually answered (after routing / fallback).
  model text,
  created_at timestamptz not null default now()
);
create index messages_conversation_created on public.messages (conversation_id, created_at);
create index messages_user_created on public.messages (user_id, created_at desc);
alter table public.messages enable row level security;

create policy "Read own messages" on public.messages
  for select to authenticated using ((select auth.uid()) = user_id);
grant select on table public.messages to authenticated;
grant all on table public.messages to service_role;

-- ---------------------------------------------------------------- attachments (files live in Storage)
create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  storage_path text not null unique,
  name text not null check (char_length(name) between 1 and 255),
  mime_type text not null check (char_length(mime_type) <= 120),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  created_at timestamptz not null default now(),
  -- The file must sit in the uploader's own folder: attachments/<user id>/...
  constraint attachments_own_folder check (storage_path like (user_id::text || '/%'))
);
alter table public.attachments enable row level security;
create policy "Read own attachments" on public.attachments
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Register own attachments" on public.attachments
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Delete own attachments" on public.attachments
  for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, delete on table public.attachments to authenticated;
grant all on table public.attachments to service_role;

-- Private bucket; each user can only touch their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'attachments', 'attachments', false, 10485760,
  array[
    'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf',
    'text/plain', 'text/markdown', 'text/csv', 'application/json', 'text/html', 'text/css',
    'text/javascript', 'application/javascript', 'text/x-python', 'application/x-python-code', 'text/xml', 'application/xml',
    'application/x-yaml', 'text/yaml', 'application/octet-stream'
  ]
)
on conflict (id) do nothing;

create policy "Upload to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Read own files" on storage.objects
  for select to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Delete own files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------- usage ledger
create table public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete set null,
  -- chat: a model reply; title: naming a conversation; voice: seconds of a voice session; tool: one tool run.
  kind text not null check (kind in ('chat', 'title', 'voice', 'tool')),
  provider text,
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cache_read_tokens integer not null default 0,
  cache_write_tokens integer not null default 0,
  -- Seconds for voice, calls for tools.
  units numeric not null default 0,
  -- Our cost in US dollars, computed from the model registry's prices at the time.
  cost_usd numeric(12, 6) not null default 0,
  -- True when the provider didn't report usage (e.g. the reply was stopped mid-way) and tokens were estimated.
  estimated boolean not null default false,
  created_at timestamptz not null default now()
);
create index usage_events_user_created on public.usage_events (user_id, created_at desc);
create index usage_events_created on public.usage_events (created_at);
alter table public.usage_events enable row level security;
create policy "Read own usage" on public.usage_events
  for select to authenticated using ((select auth.uid()) = user_id);
grant select on table public.usage_events to authenticated;
grant all on table public.usage_events to service_role;

-- The signed-in user's own totals since a date (for the dashboard).
create or replace function public.my_usage(since timestamptz)
returns table (
  conversations bigint, messages bigint, input_tokens bigint, output_tokens bigint,
  voice_seconds numeric, tool_calls numeric, cost_usd numeric
)
language sql stable security invoker set search_path = ''
as $$
  select
    (select count(*) from public.conversations c where c.user_id = auth.uid() and c.created_at >= since),
    (select count(*) from public.messages m where m.user_id = auth.uid() and m.role = 'user' and m.created_at >= since),
    coalesce(sum(u.input_tokens + u.cache_read_tokens + u.cache_write_tokens), 0)::bigint,
    coalesce(sum(u.output_tokens), 0)::bigint,
    coalesce(sum(u.units) filter (where u.kind = 'voice'), 0),
    coalesce(sum(u.units) filter (where u.kind = 'tool'), 0),
    coalesce(sum(u.cost_usd), 0)
  from public.usage_events u
  where u.user_id = auth.uid() and u.created_at >= since;
$$;
revoke execute on function public.my_usage(timestamptz) from public, anon;
grant execute on function public.my_usage(timestamptz) to authenticated;

-- Total AI cost today (UTC), across everyone. Used by the chat function for the global spend cap.
create or replace function public.ai_spend_today()
returns numeric
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(cost_usd), 0) from public.usage_events where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
$$;
revoke execute on function public.ai_spend_today() from public, anon, authenticated;
grant execute on function public.ai_spend_today() to service_role;

-- A user's AI cost since a date (server side, for plan allowances).
create or replace function public.ai_user_spend(uid uuid, since timestamptz)
returns numeric
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(cost_usd), 0) from public.usage_events where user_id = uid and created_at >= since;
$$;
revoke execute on function public.ai_user_spend(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.ai_user_spend(uuid, timestamptz) to service_role;

-- ---------------------------------------------------------------- model registry (operator-managed, server-only)
create table public.ai_models (
  id text primary key,                      -- MIMO's own id, e.g. 'claude-opus-5-5'
  provider text not null check (provider in ('anthropic', 'openai', 'google', 'mock')),
  api_model text not null,                  -- the id the provider's API expects
  label text not null,
  enabled boolean not null default true,
  -- Prices in US dollars per million tokens. Keep them current: they drive cost tracking and the spend cap.
  input_usd_per_mtok numeric not null,
  output_usd_per_mtok numeric not null,
  cache_read_usd_per_mtok numeric not null default 0,
  cache_write_usd_per_mtok numeric not null default 0,
  context_tokens integer not null,
  max_output_tokens integer not null,
  supports_images boolean not null default false,
  supports_pdf boolean not null default false,
  supports_tools boolean not null default false,
  -- Provider-specific request options (e.g. effort, server-side fallbacks).
  options jsonb not null default '{}'::jsonb,
  notes text,
  updated_at timestamptz not null default now()
);

-- Which models serve which task, in order of preference. The router uses the first one that is enabled, has its
-- provider's key configured and supports what the request needs; on failure it moves to the next.
create table public.ai_routes (
  task text not null check (task in ('chat', 'title', 'voice', 'agent')),
  position integer not null,
  model_id text not null references public.ai_models (id) on delete cascade,
  primary key (task, position)
);

-- One row of global settings. Change with SQL in the Supabase dashboard.
create table public.ai_settings (
  id boolean primary key default true check (id),
  -- Pauses AI for everyone once today's total model cost (UTC day) reaches this. Protects the bill.
  daily_spend_cap_usd numeric not null default 5,
  -- Per user.
  requests_per_minute integer not null default 8,
  max_input_chars integer not null default 40000,
  max_output_tokens integer not null default 8000,
  max_attachments_per_message integer not null default 5,
  -- How much earlier conversation is sent with each request (characters, newest first).
  history_char_budget integer not null default 120000
);
insert into public.ai_settings (id) values (true);

-- Per-plan allowances. Intentionally empty: only testers (profiles.ai_access) can use AI until the owner sets these.
create table public.plan_limits (
  plan text primary key check (plan in ('free', 'plus', 'pro')),
  monthly_cost_usd numeric,        -- null = no allowance set
  monthly_voice_seconds integer,
  monthly_tool_calls integer,
  max_file_mb integer
);

alter table public.ai_models enable row level security;
alter table public.ai_routes enable row level security;
alter table public.ai_settings enable row level security;
alter table public.plan_limits enable row level security;
-- No policies and no grants for anon/authenticated: only the service role (Edge Functions) reads these.
grant all on table public.ai_models, public.ai_routes, public.ai_settings, public.plan_limits to service_role;

-- Anthropic models (prices from Anthropic's published list, December 2026). OpenAI and Google models are added the
-- same way once their keys are configured; see docs/AI-ARCHITECTURE.md.
insert into public.ai_models
  (id, provider, api_model, label, input_usd_per_mtok, output_usd_per_mtok, cache_read_usd_per_mtok, cache_write_usd_per_mtok,
   context_tokens, max_output_tokens, supports_images, supports_pdf, supports_tools, options, notes)
values
  ('claude-opus-5-5', 'anthropic', 'claude-opus-5-5', 'Claude Opus 5.5', 4, 20, 0.20, 5,
   1000000, 128000, true, true, true, '{"effort": "medium", "fallbacks": "default"}',
   'Main chat model. Thinking is always on; effort controls depth and cost.'),
  ('claude-sonnet-5-5', 'anthropic', 'claude-sonnet-5-5', 'Claude Sonnet 5.5', 2, 10, 0.10, 2.5,
   1000000, 128000, true, true, true, '{"effort": "low", "fallbacks": "default"}',
   'Fallback when Opus is unavailable.'),
  ('claude-haiku-5-5', 'anthropic', 'claude-haiku-5-5', 'Claude Haiku 5.5', 0.10, 0.50, 0.01, 0.125,
   1000000, 128000, true, true, true, '{"effort": "low"}',
   'Short jobs such as naming conversations. Input price applies to prompts up to 100K tokens.');

insert into public.ai_routes (task, position, model_id) values
  ('chat', 1, 'claude-opus-5-5'),
  ('chat', 2, 'claude-sonnet-5-5'),
  ('title', 1, 'claude-haiku-5-5'),
  ('title', 2, 'claude-sonnet-5-5');
