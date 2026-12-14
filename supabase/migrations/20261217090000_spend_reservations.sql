-- Spending protection that holds while requests are in flight, per-tester limits, admin-only access changes,
-- and monitoring.
--
-- How spending is controlled now
--   * Every paid request is a row in ai_requests. Before any model is called it RESERVES its worst-case cost:
--     measured input tokens at the highest input/cache-write price on the route, plus the full output allowance,
--     plus a small allowance for naming the conversation. Each extra tool step reserves its own worst case
--     before it runs.
--   * A request is admitted only if, counting every other request's reservation or final cost, both the global
--     daily cap and the tester's own daily cap still hold. So requests already in flight can't jointly exceed
--     either cap, as long as each reservation really is an upper bound (see docs/AI.md for what that rests on).
--   * When the request ends (answered, failed or stopped) it is SETTLED: the reservation is replaced by the actual
--     cost from the provider's usage. A request that never settles (the function was killed) keeps counting at its
--     full reservation, so an unknown cost is assumed to be the worst case.
--   * Simultaneous paid requests are capped globally and per tester.
--   * All of this runs in one transaction under one lock, so concurrent requests are admitted one at a time.
--   * When an account is deleted its request rows lose the user link but stay (cost and time only), so deleting an
--     account can't give back budget that was spent. Usage details (usage_events) still go with the account, as the
--     privacy policy says.
--
-- Access changes go through mimo_admin.set_tester(account_email, enabled, cap_usd), which only the database owner (the Supabase SQL
-- Editor) can run, touches exactly one account or fails, and writes an audit log. Monitoring views live in the
-- same schema, which the website's API can't reach.

-- ---------------------------------------------------------------------------------------------- requests ledger
alter table public.ai_requests
  alter column user_id drop not null,
  drop constraint ai_requests_user_id_fkey,
  add constraint ai_requests_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null,
  -- admitted, or why not: rate_limited, busy (too many at once), paused (global cap), user_cap (tester's cap)
  add column outcome text not null default 'admitted' check (outcome in ('admitted', 'rate_limited', 'busy', 'paused', 'user_cap')),
  add column reserved_usd numeric(12, 6) not null default 0 check (reserved_usd >= 0),
  add column actual_usd numeric(12, 6) check (actual_usd >= 0),
  add column result text check (result in ('complete', 'stopped', 'error')),
  add column error_code text check (char_length(error_code) <= 40),
  add column settled_at timestamptz;
-- Rows from before this ledger have no reservation: close them so they don't show up as dead requests. (When this was
-- applied no paid model had been connected, so they cost nothing; earlier costs, if any, are in usage_events.)
update public.ai_requests set settled_at = created_at, actual_usd = 0, error_code = 'before_ledger' where settled_at is null;
create index ai_requests_created on public.ai_requests (created_at);
create index ai_requests_open on public.ai_requests (created_at) where outcome = 'admitted' and settled_at is null;

alter table public.ai_settings
  add column max_concurrent_requests integer not null default 4 check (max_concurrent_requests >= 0),
  add column max_concurrent_per_user integer not null default 2 check (max_concurrent_per_user >= 0),
  -- Default daily limit per tester; profiles.ai_daily_cap_usd overrides it for one person.
  add column user_daily_cap_usd numeric not null default 2 check (user_daily_cap_usd >= 0),
  -- A request still unsettled after this long is treated as dead: its reservation stays charged in full.
  add column reservation_ttl_seconds integer not null default 600 check (reservation_ttl_seconds >= 60);

alter table public.profiles
  add column ai_daily_cap_usd numeric check (ai_daily_cap_usd >= 0);
-- (Users still can't change it: their column grant covers only display_name, avatar and preferences.)

-- What a request counts for: its final cost once settled, its reservation until then (in flight or dead).
create or replace function public.ai_request_cost(r public.ai_requests)
returns numeric
language sql immutable set search_path = ''
as $$ select case when r.settled_at is not null then coalesce(r.actual_usd, 0) else r.reserved_usd end $$;

-- ---------------------------------------------------------------------------------------------- admission
-- Admits one paid request if every limit holds, reserving reserve_usd; otherwise logs why not.
-- Returns the request id (null when refused) and the outcome.
create or replace function public.ai_begin(uid uuid, channel text, reserve_usd numeric)
returns table (request_id bigint, outcome text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.ai_settings;
  day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  stale timestamptz;
  user_cap numeric;
  n integer;
  spent numeric;
  verdict text := 'admitted';
  new_id bigint;
begin
  if reserve_usd is null or reserve_usd < 0 then
    raise exception 'reserve_usd must be >= 0';
  end if;
  -- One lock for every admission and extension: limits are checked against a consistent picture.
  perform pg_advisory_xact_lock(hashtextextended('mimo:ai_spend', 0));
  select * into s from public.ai_settings;
  stale := now() - make_interval(secs => s.reservation_ttl_seconds);

  select count(*) into n from public.ai_requests r
  where r.user_id = uid and r.outcome = 'admitted' and r.created_at > now() - interval '1 minute';
  if n >= s.requests_per_minute then verdict := 'rate_limited'; end if;

  if verdict = 'admitted' then
    select count(*) into n from public.ai_requests r
    where r.user_id = uid and r.outcome = 'admitted' and r.settled_at is null and r.created_at > stale;
    if n >= s.max_concurrent_per_user then verdict := 'busy'; end if;
  end if;
  if verdict = 'admitted' then
    select count(*) into n from public.ai_requests r
    where r.outcome = 'admitted' and r.settled_at is null and r.created_at > stale;
    if n >= s.max_concurrent_requests then verdict := 'busy'; end if;
  end if;

  if verdict = 'admitted' then
    select coalesce(sum(public.ai_request_cost(r)), 0) into spent from public.ai_requests r
    where r.outcome = 'admitted' and r.created_at >= day_start;
    if spent >= s.daily_spend_cap_usd or spent + reserve_usd > s.daily_spend_cap_usd then verdict := 'paused'; end if;
  end if;
  if verdict = 'admitted' then
    select coalesce(p.ai_daily_cap_usd, s.user_daily_cap_usd) into user_cap from public.profiles p where p.id = uid;
    select coalesce(sum(public.ai_request_cost(r)), 0) into spent from public.ai_requests r
    where r.user_id = uid and r.outcome = 'admitted' and r.created_at >= day_start;
    if user_cap is null or spent >= user_cap or spent + reserve_usd > user_cap then verdict := 'user_cap'; end if;
  end if;

  insert into public.ai_requests (user_id, channel, outcome, reserved_usd)
  values (uid, channel, verdict, case when verdict = 'admitted' then reserve_usd else 0 end)
  returning id into new_id;
  return query select case when verdict = 'admitted' then new_id end, verdict;
end;
$$;

-- Reserves more for an admitted, unsettled request (the next tool step), if both caps still hold.
create or replace function public.ai_extend(request_id bigint, more_usd numeric)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.ai_settings;
  req public.ai_requests;
  day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  user_cap numeric;
  spent numeric;
begin
  if more_usd is null or more_usd < 0 then
    raise exception 'more_usd must be >= 0';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mimo:ai_spend', 0));
  select * into s from public.ai_settings;
  select * into req from public.ai_requests r where r.id = request_id for update;
  if req.id is null or req.outcome <> 'admitted' or req.settled_at is not null then
    return false;
  end if;
  select coalesce(sum(public.ai_request_cost(r)), 0) into spent from public.ai_requests r
  where r.outcome = 'admitted' and r.created_at >= day_start;
  if spent + more_usd > s.daily_spend_cap_usd then return false; end if;
  select coalesce(p.ai_daily_cap_usd, s.user_daily_cap_usd) into user_cap from public.profiles p where p.id = req.user_id;
  select coalesce(sum(public.ai_request_cost(r)), 0) into spent from public.ai_requests r
  where r.user_id = req.user_id and r.outcome = 'admitted' and r.created_at >= day_start;
  if user_cap is null or spent + more_usd > user_cap then return false; end if;
  update public.ai_requests r set reserved_usd = r.reserved_usd + more_usd where r.id = request_id;
  return true;
end;
$$;

-- Replaces a request's reservation with what it actually cost (null: unknown, so it stays charged at the reservation).
-- Settling twice changes nothing.
create or replace function public.ai_settle(request_id bigint, result text, error_code text, actual_usd numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.ai_requests r
  set settled_at = now(), result = ai_settle.result, error_code = left(ai_settle.error_code, 40),
      actual_usd = case when ai_settle.actual_usd is null then r.reserved_usd else greatest(ai_settle.actual_usd, 0) end
  where r.id = request_id and r.settled_at is null;
end;
$$;

revoke execute on function public.ai_begin(uuid, text, numeric) from public, anon, authenticated;
revoke execute on function public.ai_extend(bigint, numeric) from public, anon, authenticated;
revoke execute on function public.ai_settle(bigint, text, text, numeric) from public, anon, authenticated;
revoke execute on function public.ai_request_cost(public.ai_requests) from public, anon, authenticated;
grant execute on function public.ai_begin(uuid, text, numeric) to service_role;
grant execute on function public.ai_extend(bigint, numeric) to service_role;
grant execute on function public.ai_settle(bigint, text, text, numeric) to service_role;
grant execute on function public.ai_request_cost(public.ai_requests) to service_role;

-- Replaced by ai_begin.
drop function if exists public.ai_admit_request(uuid, text, integer);

-- ---------------------------------------------------------------------------------------------- admin schema
-- Not exposed by the website's API (only "public" is), and no API role may use it. The Supabase SQL Editor runs as
-- the database owner, which is the administrator here.
create schema if not exists mimo_admin;
revoke all on schema mimo_admin from public, anon, authenticated, service_role;

create table mimo_admin.access_log (
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  changed_by text not null default session_user,
  user_id uuid,
  email text,
  ai_access boolean not null,
  daily_cap_usd numeric
);

-- Grants or revokes MIMO Chat for exactly one account, by email (case-insensitive). Fails, changing nothing, if
-- no account or more than one matches. Optionally sets that tester's own daily limit (null keeps it as it is).
create or replace function mimo_admin.set_tester(account_email text, enabled boolean, cap_usd numeric default null)
returns table (account_id uuid, email_address text, has_access boolean, own_daily_cap_usd numeric, daily_cap_in_effect_usd numeric)
language plpgsql
set search_path = ''
as $$
declare
  matches integer;
  uid uuid;
  changed integer;
begin
  if account_email is null or trim(account_email) = '' then
    raise exception 'Give the account''s email address.';
  end if;
  if cap_usd is not null and cap_usd < 0 then
    raise exception 'cap_usd must be 0 or more.';
  end if;
  select count(*), min(u.id::text)::uuid into matches, uid from auth.users u where lower(u.email) = lower(trim(account_email));
  if matches = 0 then
    raise exception 'No account has the email %. Nothing was changed.', account_email;
  elsif matches > 1 then
    raise exception '% accounts match %. Nothing was changed.', matches, account_email;
  end if;
  update public.profiles p
  set ai_access = enabled, ai_daily_cap_usd = coalesce(cap_usd, p.ai_daily_cap_usd)
  where p.id = uid;
  get diagnostics changed = row_count;
  if changed <> 1 then
    raise exception 'Expected to change 1 profile, would have changed %. Nothing was changed.', changed;
  end if;
  insert into mimo_admin.access_log (user_id, email, ai_access, daily_cap_usd)
  select uid, u.email, enabled, p.ai_daily_cap_usd from auth.users u join public.profiles p on p.id = u.id where u.id = uid;
  return query
    select u.id, u.email::text, p.ai_access, p.ai_daily_cap_usd, coalesce(p.ai_daily_cap_usd, st.user_daily_cap_usd)
    from auth.users u join public.profiles p on p.id = u.id cross join public.ai_settings st
    where u.id = uid;
end;
$$;
revoke all on function mimo_admin.set_tester(text, boolean, numeric) from public, anon, authenticated, service_role;

-- ---------------------------------------------------------------------------------------------- monitoring
-- Costs, counts and outcomes only: no message text, file names or keys anywhere in these views.

-- Today and this month (UTC), across everyone.
create view mimo_admin.spend as
with d as (select date_trunc('day', now() at time zone 'utc') at time zone 'utc' as day_start,
                  date_trunc('month', now() at time zone 'utc') at time zone 'utc' as month_start),
     s as (select * from public.ai_settings)
select
  (select coalesce(sum(public.ai_request_cost(r)), 0) from public.ai_requests r, d where r.outcome = 'admitted' and r.created_at >= d.day_start) as today_usd,
  (select daily_spend_cap_usd from s) as daily_cap_usd,
  (select coalesce(sum(public.ai_request_cost(r)), 0) from public.ai_requests r, d where r.outcome = 'admitted' and r.created_at >= d.month_start) as month_usd,
  (select coalesce(sum(r.reserved_usd), 0) from public.ai_requests r, s where r.outcome = 'admitted' and r.settled_at is null and r.created_at > now() - make_interval(secs => s.reservation_ttl_seconds)) as in_flight_reserved_usd,
  (select count(*) from public.ai_requests r, s where r.outcome = 'admitted' and r.settled_at is null and r.created_at > now() - make_interval(secs => s.reservation_ttl_seconds)) as in_flight_requests,
  (select count(*) from public.ai_requests r, s, d where r.outcome = 'admitted' and r.settled_at is null and r.created_at <= now() - make_interval(secs => s.reservation_ttl_seconds) and r.created_at >= d.month_start) as never_settled_this_month,
  (select count(*) from public.ai_requests r, d where r.created_at >= d.day_start and r.outcome = 'admitted') as requests_today,
  (select count(*) from public.ai_requests r, d where r.created_at >= d.day_start and r.outcome <> 'admitted') as refused_today,
  (select count(*) from public.ai_requests r, d where r.created_at >= d.day_start and r.result = 'error') as failed_today;

-- Every tester (and anyone else who has used AI this month), with limits and activity.
create view mimo_admin.testers as
with d as (select date_trunc('day', now() at time zone 'utc') at time zone 'utc' as day_start,
                  date_trunc('month', now() at time zone 'utc') at time zone 'utc' as month_start)
select
  u.email::text as email,
  p.ai_access,
  coalesce(p.ai_daily_cap_usd, s.user_daily_cap_usd) as daily_cap_usd,
  coalesce(sum(public.ai_request_cost(r)) filter (where r.outcome = 'admitted' and r.created_at >= d.day_start), 0) as today_usd,
  coalesce(sum(public.ai_request_cost(r)) filter (where r.outcome = 'admitted'), 0) as month_usd,
  count(r.id) filter (where r.outcome = 'admitted' and r.created_at >= d.day_start) as requests_today,
  count(r.id) filter (where r.outcome = 'admitted') as requests_month,
  count(r.id) filter (where r.outcome <> 'admitted' and r.created_at >= d.day_start) as refused_today,
  count(r.id) filter (where r.result = 'error' and r.created_at >= d.day_start) as failed_today,
  max(r.created_at) as last_request_at
from public.profiles p
join auth.users u on u.id = p.id
cross join public.ai_settings s
cross join d
left join public.ai_requests r on r.user_id = p.id and r.created_at >= d.month_start
group by u.email, p.ai_access, p.ai_daily_cap_usd, s.user_daily_cap_usd
having p.ai_access or count(r.id) > 0;

-- Model calls per day and model (UTC).
create view mimo_admin.model_usage as
select
  (u.created_at at time zone 'utc')::date as day,
  u.kind,
  u.model,
  count(*) as calls,
  sum(u.input_tokens) as input_tokens,
  sum(u.output_tokens) as output_tokens,
  sum(u.cache_read_tokens) as cache_read_tokens,
  sum(u.cache_write_tokens) as cache_write_tokens,
  sum(u.cost_usd) as cost_usd,
  count(*) filter (where u.estimated) as estimated_rows
from public.usage_events u
group by 1, 2, 3;

-- Requests that were refused or failed, newest first: when, who, why. No content.
create view mimo_admin.problems as
select
  r.created_at,
  u.email::text as email,
  r.outcome,
  r.result,
  r.error_code,
  r.reserved_usd,
  r.actual_usd,
  r.settled_at is null and r.outcome = 'admitted' as unsettled
from public.ai_requests r
left join auth.users u on u.id = r.user_id
where r.outcome <> 'admitted' or r.result = 'error' or (r.settled_at is null and r.outcome = 'admitted')
order by r.created_at desc;

revoke all on all tables in schema mimo_admin from public, anon, authenticated, service_role;
