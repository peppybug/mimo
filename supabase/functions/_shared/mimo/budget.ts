/**
 * Worst-case costs, used to RESERVE budget before a model is called (see migration 20261217090000).
 *
 * A reservation is only a real limit if it is never less than what the call can cost, so every number here rounds up:
 *   - input: the measured token count (exact from the provider where it can count; otherwise one token per UTF-8 byte,
 *     which a tokenizer can't exceed for text) priced at the highest per-token input rate the model has (fresh input,
 *     cache write or cache read), since we can't know in advance how much of it will hit the cache;
 *   - output: the full output allowance sent as max_tokens (thinking included: it counts towards max_tokens).
 */
import type { ModelSpec } from "../ai/types.ts";

/** Fixed per-call overhead the token count may not include (message framing, the provider's tool-use preamble). */
export const CALL_OVERHEAD_TOKENS = 1000;

/** A model other than the one whose tokens were counted may tokenize differently: allow for it. */
export const OTHER_MODEL_FACTOR = 1.25;

/** The most one call to `model` can cost, in USD, given an upper bound on its input tokens. */
export function callBoundUsd(model: ModelSpec, inputTokens: number, maxOutputTokens: number): number {
  const inPrice = Math.max(model.input_usd_per_mtok, model.cache_write_usd_per_mtok, model.cache_read_usd_per_mtok);
  const out = Math.min(maxOutputTokens, model.max_output_tokens);
  return ((inputTokens + CALL_OVERHEAD_TOKENS) * inPrice + out * model.output_usd_per_mtok) / 1e6;
}

/** UTF-8 bytes: an upper bound on the tokens any text can become. */
export const bytes = (s: string) => new TextEncoder().encode(s).length;
