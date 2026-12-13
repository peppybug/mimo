-- MIMO accounts: one profile row per Supabase Auth user.
--
-- Security model
--   * Row-level security: a signed-in user can read and update only their own row. Anonymous visitors see nothing.
--   * Column privileges: users may change display_name, avatar and preferences. The plan column can only be
--     changed by the backend (service role), so nobody can give themselves Plus or Pro from the browser.
--   * Rows are created by a trigger when the auth user is created, and removed by ON DELETE CASCADE
--     when the auth user is deleted.
--   * The email address is not copied here: Supabase Auth (auth.users) stays the single source of truth for it.
--
-- Future tables (conversations, memories, projects, voice settings, subscriptions) should follow the same
-- pattern: user_id uuid not null references public.profiles (id) on delete cascade, RLS on, policies on auth.uid().

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 1 and 60),
  -- One of the MIMO characters, used as the avatar. Null means "use the default (Mimo)".
  avatar text check (avatar is null or avatar in (
    'mimo', 'pebble', 'flick', 'moon', 'boot',
    'nib', 'wedge', 'bean', 'drip', 'puddle', 'lemon', 'peanut', 'scoop', 'tofu'
  )),
  plan text not null default 'free' check (plan in ('free', 'plus', 'pro')),
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object' and pg_column_size(preferences) < 16384),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public-schema profile for each MIMO account. Private to its owner (RLS).';
comment on column public.profiles.plan is 'free | plus | pro. Written only by the backend (billing), never by the client.';

alter table public.profiles enable row level security;

-- Only signed-in users, only their own row
create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert or delete policies: rows come from the trigger below and go with the auth user.

-- Table and column privileges. Start from nothing, then allow exactly what the app needs.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name, avatar, preferences) on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

-- Keep updated_at honest
create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Create the profile when an auth user is created (email sign-up or Google).
-- Display name and avatar come from the sign-up metadata when present, trimmed and bounded.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  name text := nullif(btrim(coalesce(
    new.raw_user_meta_data ->> 'display_name',
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name'
  )), '');
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(name, 60));
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Delete your own account. Runs as the function owner so it can remove the auth user;
-- it only ever touches the caller's own id, taken from the verified JWT (auth.uid()), never from an argument.
-- The profile (and every future table that cascades from it) goes with it; sessions and identities are
-- removed by Supabase Auth's own foreign keys.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
