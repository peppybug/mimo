-- MIMO Impact applications: MIMO for Good (organisations) and MIMO Grants (projects).
--
-- Security model (see docs/IMPACT.md)
--   * Applying needs a signed-in MIMO account with a confirmed email. The contact email on an application is
--     copied from that account inside the database, never taken from the browser.
--   * The browser can't insert or update any of these tables directly. Every write is a SECURITY DEFINER function
--     that takes the caller's id from their verified token (auth.uid()) and checks what it is allowed to do.
--   * Row-level security: an applicant reads only their own applications and messages. Reviewers read all of them.
--     Internal review data (shortlist, internal notes, status history) is readable by reviewers only.
--   * Reviewers are listed in mimo_admin.impact_reviewers, which the website's API can't reach. Only the database
--     owner (Supabase SQL Editor) can add or remove a reviewer, with mimo_admin.set_impact_reviewer(), which writes
--     an audit log.
--   * Each programme has an open/closed switch. Both start CLOSED. Only the database owner can open one.
--   * Nothing is approved automatically. Approving an application records a decision; it doesn't grant a plan,
--     money or anything else.

-- ---------------------------------------------------------------------------------------------- programmes
create table public.impact_programmes (
  programme text primary key check (programme in ('for_good', 'grants')),
  accepting boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.impact_programmes (programme) values ('for_good'), ('grants');

alter table public.impact_programmes enable row level security;
-- Whether a programme is open is public information: the apply pages show it to everyone.
create policy "Anyone can see whether a programme is open" on public.impact_programmes for select to anon, authenticated using (true);
revoke all on table public.impact_programmes from anon, authenticated;
grant select on table public.impact_programmes to anon, authenticated;

-- ---------------------------------------------------------------------------------------------- reviewers
create schema if not exists mimo_admin;
revoke all on schema mimo_admin from public, anon, authenticated, service_role;

create table mimo_admin.impact_reviewers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

create table mimo_admin.impact_admin_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  action text not null,
  detail text
);

-- True when the caller is an Impact reviewer. Callable from the website: it only ever answers about the caller.
create or replace function public.is_impact_reviewer()
returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from mimo_admin.impact_reviewers r where r.user_id = (select auth.uid())) $$;
revoke all on function public.is_impact_reviewer() from public, anon;
grant execute on function public.is_impact_reviewer() to authenticated;

-- ---------------------------------------------------------------------------------------------- applications
create table public.impact_applications (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^(FG|GR)-[A-Z2-9]{6}$'),
  programme text not null references public.impact_programmes (programme),
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'more_info', 'approved', 'rejected')),
  contact_name text not null check (char_length(contact_name) between 2 and 100),
  contact_email text not null check (char_length(contact_email) between 3 and 320),
  country text not null check (char_length(country) between 2 and 80),
  -- Organisation name (For Good) or project name (Grants): what reviewers see in the list.
  title text not null check (char_length(title) between 2 and 150),
  answers jsonb not null check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 65536),
  submission_key uuid not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  decided_at timestamptz
);
create index impact_applications_user on public.impact_applications (user_id);
create index impact_applications_list on public.impact_applications (programme, status, created_at desc);

comment on table public.impact_applications is 'MIMO Impact applications. Applicants see their own; reviewers see all. Written only through functions.';

alter table public.impact_applications enable row level security;
create policy "Applicants see their own applications" on public.impact_applications for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Reviewers see all applications" on public.impact_applications for select to authenticated
  using ((select public.is_impact_reviewer()));
revoke all on table public.impact_applications from anon, authenticated;
grant select on table public.impact_applications to authenticated;

-- Messages between MIMO and the applicant, about one application. Both sides can read them.
create table public.impact_messages (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.impact_applications (id) on delete cascade,
  author text not null check (author in ('applicant', 'mimo')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index impact_messages_app on public.impact_messages (application_id, created_at);
alter table public.impact_messages enable row level security;
create policy "Applicants see messages on their own applications" on public.impact_messages for select to authenticated
  using (exists (select 1 from public.impact_applications a where a.id = application_id and a.user_id = (select auth.uid())));
create policy "Reviewers see all messages" on public.impact_messages for select to authenticated
  using ((select public.is_impact_reviewer()));
revoke all on table public.impact_messages from anon, authenticated;
grant select on table public.impact_messages to authenticated;

-- Reviewer-only: the shortlist flag.
create table public.impact_reviews (
  application_id uuid primary key references public.impact_applications (id) on delete cascade,
  shortlisted boolean not null default false,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.impact_reviews enable row level security;
create policy "Reviewers see review data" on public.impact_reviews for select to authenticated using ((select public.is_impact_reviewer()));
revoke all on table public.impact_reviews from anon, authenticated;
grant select on table public.impact_reviews to authenticated;

-- Reviewer-only: what happened to an application, by whom. Internal notes live here and are never shown to the
-- applicant. (The actor is kept as an id; when a reviewer's account is deleted it becomes null.)
create table public.impact_events (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.impact_applications (id) on delete cascade,
  actor uuid references auth.users (id) on delete set null,
  kind text not null check (kind in ('submitted', 'status', 'shortlist', 'note', 'message', 'applicant_reply')),
  from_status text,
  to_status text,
  note text check (note is null or char_length(note) <= 2000),
  created_at timestamptz not null default now()
);
create index impact_events_app on public.impact_events (application_id, created_at);
alter table public.impact_events enable row level security;
create policy "Reviewers see the history" on public.impact_events for select to authenticated using ((select public.is_impact_reviewer()));
revoke all on table public.impact_events from anon, authenticated;
grant select on table public.impact_events to authenticated;

-- ---------------------------------------------------------------------------------------------- validation helpers
-- A trimmed text answer, required or optional, within a length range. Raises a coded error the site can explain.
create or replace function public.impact_text(p jsonb, k text, min_len int, max_len int, required boolean default true)
returns text
language plpgsql immutable set search_path = ''
as $$
declare v text;
begin
  if p ? k and jsonb_typeof(p -> k) not in ('string', 'null') then raise exception 'invalid_field:%', k using errcode = '22023'; end if;
  v := nullif(btrim(regexp_replace(coalesce(p ->> k, ''), '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g')), '');
  if v is null then
    if required then raise exception 'missing_field:%', k using errcode = '22023'; end if;
    return null;
  end if;
  if char_length(v) < min_len or char_length(v) > max_len then raise exception 'invalid_length:%', k using errcode = '22023'; end if;
  return v;
end $$;
revoke all on function public.impact_text(jsonb, text, int, int, boolean) from public, anon, authenticated;

-- Up to five web links, one per line, each http(s).
create or replace function public.impact_links(v text, k text, max_links int)
returns text
language plpgsql immutable set search_path = ''
as $$
declare line text; n int := 0;
begin
  if v is null then return null; end if;
  foreach line in array regexp_split_to_array(v, '\s*\n\s*') loop
    continue when line = '';
    n := n + 1;
    if n > max_links or line !~* '^https?://[^\s/$.?#][^\s]*$' or char_length(line) > 300 then
      raise exception 'invalid_link:%', k using errcode = '22023';
    end if;
  end loop;
  return v;
end $$;
revoke all on function public.impact_links(text, text, int) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------- submit
-- Submits one application for the caller. Returns its reference. Safe to retry: the same submission_key returns
-- the application it already created instead of making a second one.
create or replace function public.impact_submit(p_programme text, p_submission_key uuid, p jsonb)
returns table (application_id uuid, reference text, created_at timestamptz, duplicate boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  u record;
  existing public.impact_applications;
  a jsonb;
  t text;
  name text;
  ctry text;
  ref text;
  new_id uuid;
  new_at timestamptz;
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  sup jsonb;
  i int;
begin
  if uid is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  if p_submission_key is null or p is null or jsonb_typeof(p) <> 'object' then raise exception 'bad_request' using errcode = '22023'; end if;

  -- Retry of a submission that already went through: return it.
  select * into existing from public.impact_applications x where x.submission_key = p_submission_key;
  if found then
    if existing.user_id <> uid then raise exception 'bad_request' using errcode = '22023'; end if;
    return query select existing.id, existing.reference, existing.created_at, true;
    return;
  end if;

  select au.email, au.email_confirmed_at into u from auth.users au where au.id = uid;
  if u.email is null or u.email_confirmed_at is null then raise exception 'email_not_confirmed' using errcode = '42501'; end if;

  if not exists (select 1 from public.impact_programmes g where g.programme = p_programme and g.accepting) then
    raise exception 'programme_closed' using errcode = '42501';
  end if;

  -- One at a time per person, so two quick clicks or two tabs can't race past the checks below.
  perform pg_advisory_xact_lock(hashtext('impact_submit'), hashtext(uid::text));

  -- Gentle rate limit.
  if (select count(*) from public.impact_applications x where x.user_id = uid and x.created_at > now() - interval '1 day') >= 5 then
    raise exception 'rate_limited' using errcode = '42501';
  end if;

  -- Everyone confirms the same three things.
  if coalesce(p ->> 'confirm_age', '') <> 'true' or coalesce(p ->> 'confirm_no_guarantee', '') <> 'true' or coalesce(p ->> 'confirm_data', '') <> 'true' then
    raise exception 'confirmations_missing' using errcode = '22023';
  end if;

  name := public.impact_text(p, 'contact_name', 2, 100);
  ctry := public.impact_text(p, 'country', 2, 80);

  if p_programme = 'for_good' then
    t := public.impact_text(p, 'org_name', 2, 150);
    if coalesce(p ->> 'org_type', '') not in ('charity', 'non_profit', 'community_group', 'social_enterprise', 'education', 'other') then
      raise exception 'invalid_field:org_type' using errcode = '22023';
    end if;
    if coalesce(p ->> 'plan', '') not in ('plus', 'pro') then raise exception 'invalid_field:plan' using errcode = '22023'; end if;
    a := jsonb_build_object(
      'org_name', t,
      'website', public.impact_links(public.impact_text(p, 'website', 4, 300, false), 'website', 1),
      'org_type', p ->> 'org_type',
      'org_type_other', case when p ->> 'org_type' = 'other' then public.impact_text(p, 'org_type_other', 2, 100) end,
      'what_you_do', public.impact_text(p, 'what_you_do', 20, 2000),
      'who_you_support', public.impact_text(p, 'who_you_support', 20, 2000),
      'why_mimo', public.impact_text(p, 'why_mimo', 20, 2000),
      'plan', p ->> 'plan',
      'plan_reason', public.impact_text(p, 'plan_reason', 20, 1000)
    );
    -- One open For Good application per account.
    if exists (select 1 from public.impact_applications x where x.user_id = uid and x.programme = 'for_good'
               and x.status in ('submitted', 'under_review', 'more_info')) then
      raise exception 'already_open' using errcode = '23505';
    end if;
  elsif p_programme = 'grants' then
    t := public.impact_text(p, 'project_name', 2, 150);
    if coalesce(p ->> 'applicant_type', '') not in ('individual', 'student', 'non_profit', 'community_org', 'other') then
      raise exception 'invalid_field:applicant_type' using errcode = '22023';
    end if;
    sup := p -> 'support';
    if sup is null or jsonb_typeof(sup) <> 'array' or jsonb_array_length(sup) = 0 or jsonb_array_length(sup) > 3 then
      raise exception 'invalid_field:support' using errcode = '22023';
    end if;
    for i in 0 .. jsonb_array_length(sup) - 1 loop
      if jsonb_typeof(sup -> i) <> 'string' or (sup ->> i) not in ('funding', 'mentorship', 'tools') then
        raise exception 'invalid_field:support' using errcode = '22023';
      end if;
    end loop;
    a := jsonb_build_object(
      'applicant_type', p ->> 'applicant_type',
      'project_name', t,
      'description', public.impact_text(p, 'description', 20, 3000),
      'problem', public.impact_text(p, 'problem', 20, 2000),
      'beneficiaries', public.impact_text(p, 'beneficiaries', 20, 2000),
      'impact', public.impact_text(p, 'impact', 20, 2000),
      'support', (select jsonb_agg(distinct s) from jsonb_array_elements_text(sup) s),
      'support_details', public.impact_text(p, 'support_details', 10, 1500),
      'funding_estimate', public.impact_text(p, 'funding_estimate', 1, 200, false),
      'links', public.impact_links(public.impact_text(p, 'links', 4, 1600, false), 'links', 5)
    );
    -- The same project can't be open twice, and three open projects per account is plenty.
    if exists (select 1 from public.impact_applications x where x.user_id = uid and x.programme = 'grants'
               and x.status in ('submitted', 'under_review', 'more_info') and lower(x.title) = lower(t)) then
      raise exception 'already_open' using errcode = '23505';
    end if;
    if (select count(*) from public.impact_applications x where x.user_id = uid and x.programme = 'grants'
        and x.status in ('submitted', 'under_review', 'more_info')) >= 3 then
      raise exception 'too_many_open' using errcode = '42501';
    end if;
  else
    raise exception 'bad_request' using errcode = '22023';
  end if;

  a := jsonb_strip_nulls(a);

  -- A short reference people can read out: FG-7KQ2MX / GR-…, without 0/O or 1/I/L.
  loop
    ref := case p_programme when 'for_good' then 'FG-' else 'GR-' end;
    for i in 1 .. 6 loop
      ref := ref || substr(alphabet, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % length(alphabet)), 1);
    end loop;
    exit when not exists (select 1 from public.impact_applications x where x.reference = ref);
  end loop;

  insert into public.impact_applications (reference, programme, user_id, contact_name, contact_email, country, title, answers, submission_key)
  values (ref, p_programme, uid, name, u.email, ctry, t, a, p_submission_key)
  returning id, impact_applications.created_at into new_id, new_at;

  insert into public.impact_reviews (application_id) values (new_id);
  insert into public.impact_events (application_id, actor, kind, to_status) values (new_id, uid, 'submitted', 'submitted');

  return query select new_id, ref, new_at, false;
end $$;
revoke all on function public.impact_submit(text, uuid, jsonb) from public, anon;
grant execute on function public.impact_submit(text, uuid, jsonb) to authenticated;

-- ---------------------------------------------------------------------------------------------- applicant actions
-- The applicant answers a question from MIMO (or adds something). Allowed while the application is open.
-- Answering a request for more information puts the application back under review.
create or replace function public.impact_reply(p_application uuid, p_body text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  app public.impact_applications;
  body text := btrim(coalesce(p_body, ''));
begin
  if uid is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  select * into app from public.impact_applications a where a.id = p_application and a.user_id = uid for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if app.status not in ('submitted', 'under_review', 'more_info') then raise exception 'closed' using errcode = '42501'; end if;
  if char_length(body) < 1 or char_length(body) > 2000 then raise exception 'invalid_length:body' using errcode = '22023'; end if;
  if (select count(*) from public.impact_messages m where m.application_id = app.id and m.author = 'applicant' and m.created_at > now() - interval '1 day') >= 10 then
    raise exception 'rate_limited' using errcode = '42501';
  end if;

  insert into public.impact_messages (application_id, author, body) values (app.id, 'applicant', body);
  insert into public.impact_events (application_id, actor, kind) values (app.id, uid, 'applicant_reply');
  if app.status = 'more_info' then
    update public.impact_applications set status = 'under_review', updated_at = now() where id = app.id;
    insert into public.impact_events (application_id, actor, kind, from_status, to_status) values (app.id, uid, 'status', 'more_info', 'under_review');
  end if;
end $$;
revoke all on function public.impact_reply(uuid, text) from public, anon;
grant execute on function public.impact_reply(uuid, text) to authenticated;

-- The applicant withdraws an application: it is deleted with its messages and review data, straight away.
create or replace function public.impact_withdraw(p_application uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  delete from public.impact_applications a where a.id = p_application and a.user_id = (select auth.uid());
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
end $$;
revoke all on function public.impact_withdraw(uuid) from public, anon;
grant execute on function public.impact_withdraw(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------- reviewer actions
-- One reviewer action on one application: change status, shortlist, write an internal note, message the
-- applicant. Any combination in one call; every change is logged. Reviewers can't act on their own applications.
create or replace function public.impact_review(
  p_application uuid,
  p_status text default null,
  p_shortlisted boolean default null,
  p_note text default null,
  p_message text default null
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  app public.impact_applications;
  rv public.impact_reviews;
  note text := nullif(btrim(coalesce(p_note, '')), '');
  msg text := nullif(btrim(coalesce(p_message, '')), '');
begin
  if uid is null or not exists (select 1 from mimo_admin.impact_reviewers r where r.user_id = uid) then
    raise exception 'not_reviewer' using errcode = '42501';
  end if;
  select * into app from public.impact_applications a where a.id = p_application for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if app.user_id = uid then raise exception 'own_application' using errcode = '42501'; end if;
  if note is not null and char_length(note) > 2000 then raise exception 'invalid_length:note' using errcode = '22023'; end if;
  if msg is not null and char_length(msg) > 2000 then raise exception 'invalid_length:message' using errcode = '22023'; end if;

  -- 'submitted' is only ever the starting point.
  if p_status is not null and p_status not in ('under_review', 'more_info', 'approved', 'rejected') then raise exception 'invalid_status' using errcode = '22023'; end if;
  if p_status is not null and p_status <> app.status then
    if p_status = 'more_info' and msg is null then raise exception 'message_required' using errcode = '22023'; end if;
    update public.impact_applications set
      status = p_status,
      updated_at = now(),
      decided_at = case when p_status in ('approved', 'rejected') then now() else null end
    where id = app.id;
    insert into public.impact_events (application_id, actor, kind, from_status, to_status) values (app.id, uid, 'status', app.status, p_status);
  end if;

  if p_shortlisted is not null then
    select * into rv from public.impact_reviews r where r.application_id = app.id;
    if not found or rv.shortlisted is distinct from p_shortlisted then
      insert into public.impact_reviews (application_id, shortlisted, updated_by, updated_at) values (app.id, p_shortlisted, uid, now())
      on conflict (application_id) do update set shortlisted = excluded.shortlisted, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
      insert into public.impact_events (application_id, actor, kind, note) values (app.id, uid, 'shortlist', case when p_shortlisted then 'added' else 'removed' end);
    end if;
  end if;

  if note is not null then
    insert into public.impact_events (application_id, actor, kind, note) values (app.id, uid, 'note', note);
  end if;

  if msg is not null then
    insert into public.impact_messages (application_id, author, body) values (app.id, 'mimo', msg);
    insert into public.impact_events (application_id, actor, kind) values (app.id, uid, 'message');
    update public.impact_applications set updated_at = now() where id = app.id;
  end if;
end $$;
revoke all on function public.impact_review(uuid, text, boolean, text, text) from public, anon;
grant execute on function public.impact_review(uuid, text, boolean, text, text) to authenticated;

-- ---------------------------------------------------------------------------------------------- owner-only admin
-- Add or remove an Impact reviewer by account email. Database owner only (Supabase SQL Editor).
create or replace function mimo_admin.set_impact_reviewer(account_email text, enabled boolean)
returns text
language plpgsql set search_path = ''
as $$
declare uid uuid; n int;
begin
  select count(*), min(id::text)::uuid into n, uid from auth.users where lower(email) = lower(btrim(account_email));
  if n <> 1 then raise exception 'No single account with that email (found %)', n; end if;
  if enabled then
    insert into mimo_admin.impact_reviewers (user_id) values (uid) on conflict do nothing;
  else
    delete from mimo_admin.impact_reviewers where user_id = uid;
  end if;
  insert into mimo_admin.impact_admin_log (action, detail) values (case when enabled then 'reviewer_added' else 'reviewer_removed' end, uid::text);
  return case when enabled then 'Reviewer added' else 'Reviewer removed' end;
end $$;
revoke all on function mimo_admin.set_impact_reviewer(text, boolean) from public, anon, authenticated, service_role;

-- Open or close a programme for new applications. Database owner only.
create or replace function mimo_admin.set_impact_programme(p_programme text, open boolean)
returns text
language plpgsql set search_path = ''
as $$
begin
  update public.impact_programmes set accepting = open, updated_at = now() where programme = p_programme;
  if not found then raise exception 'Unknown programme %', p_programme; end if;
  insert into mimo_admin.impact_admin_log (action, detail) values (case when open then 'programme_opened' else 'programme_closed' end, p_programme);
  return p_programme || case when open then ' is open' else ' is closed' end;
end $$;
revoke all on function mimo_admin.set_impact_programme(text, boolean) from public, anon, authenticated, service_role;

-- Retention: decided applications are deleted 12 months (rejected) or 24 months (approved) after the decision.
-- Open applications stay until decided, withdrawn, or the account is deleted.
create or replace function mimo_admin.purge_impact()
returns integer
language plpgsql set search_path = ''
as $$
declare n int;
begin
  delete from public.impact_applications
  where (status = 'rejected' and decided_at < now() - interval '12 months')
     or (status = 'approved' and decided_at < now() - interval '24 months');
  get diagnostics n = row_count;
  if n > 0 then insert into mimo_admin.impact_admin_log (action, detail) values ('purged', n::text); end if;
  return n;
end $$;
revoke all on function mimo_admin.purge_impact() from public, anon, authenticated, service_role;

revoke all on all tables in schema mimo_admin from public, anon, authenticated, service_role;

-- Run the retention rule every night (03:17 UTC). pg_cron runs as the database owner.
create extension if not exists pg_cron;
select cron.schedule('mimo-impact-retention', '17 3 * * *', $$select mimo_admin.purge_impact()$$);
