-- LOCAL DEVELOPMENT ONLY (runs on `supabase db reset`, never on the hosted project).
-- A deterministic "mock" model lets the chat pipeline (auth, streaming, storage, usage, limits) be tested without
-- spending money. The Edge Function only registers the mock provider when MIMO_ENABLE_MOCK_PROVIDER=true.
insert into public.ai_models
  (id, provider, api_model, label, input_usd_per_mtok, output_usd_per_mtok, context_tokens, max_output_tokens,
   supports_images, supports_pdf, supports_tools, notes)
values ('mock-echo', 'mock', 'mock-echo', 'Local test model', 1, 2, 200000, 8000, true, true, false, 'Local tests only.')
on conflict (id) do nothing;

delete from public.ai_routes;
insert into public.ai_routes (task, position, model_id) values
  ('chat', 1, 'mock-echo'), ('chat', 2, 'claude-opus-5-5'),
  ('title', 1, 'mock-echo');
