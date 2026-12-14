-- Cost guards, from the pre-launch security and cost review.
--
-- 1. The per-minute rate limit becomes atomic. Before, the chat function counted a user's recent requests and then
--    logged the new one in a second call, so a burst of simultaneous requests could all pass the check.
-- 2. A ceiling on the input of a single request (ai_settings.max_input_tokens), checked before a model is called.
--    Without it one message with large PDFs or text files could cost several dollars on its own.
-- 3. Anthropic's server-side refusal fallback is switched off for now. When a model declined, Anthropic re-ran the
--    request on another Claude model, which may be priced higher, and the declined part is billed too. A declined
--    request now simply ends as a refusal. Turn it back on (options.fallbacks = "default") once its billing has been
--    checked against real usage.

-- 1 ------------------------------------------------------------------------------------------------------------
-- Admits one request for a user if they've made fewer than per_minute in the last minute, and logs it. A per-user
-- transaction lock makes check-and-log one step, so simultaneous requests are counted one after another.
create or replace function public.ai_admit_request(uid uuid, channel text, per_minute integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('ai_admit:' || uid::text, 0));
  select count(*) into recent
  from public.ai_requests r
  where r.user_id = uid and r.created_at > now() - interval '1 minute';
  if recent >= per_minute then
    return false;
  end if;
  insert into public.ai_requests (user_id, channel) values (uid, channel);
  return true;
end;
$$;
revoke execute on function public.ai_admit_request(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.ai_admit_request(uuid, text, integer) to service_role;

-- 2 ------------------------------------------------------------------------------------------------------------
-- 200 000 input tokens is about $0.80 on Claude Opus 5.5 ($1.00 when first written to the prompt cache).
alter table public.ai_settings
  add column max_input_tokens integer not null default 200000 check (max_input_tokens > 0);

-- 3 ------------------------------------------------------------------------------------------------------------
update public.ai_models set options = options - 'fallbacks' where provider = 'anthropic';
