import type { ProviderCause, ProviderErrorInfo } from '../types.ts';
import { safeJson } from './sse.ts';

/*
 * OpenRouter error bodies, read on 2026-12-25 from https://openrouter.ai/docs/api_reference/errors-and-debugging and
 * https://openrouter.ai/docs/api_reference/limits: `error.metadata.limit_source` names the spent limit (the key's own
 * limit answers 402 or 403), `error.metadata.error_type` the kind of provider error, and moderation errors carry
 * `reasons` and `flagged_input`, up to 100 characters of the user's text. Only the two codes below are matched; the
 * body is dropped, never logged and never put into an error.
 */
const LIMIT_SOURCE = new Map<unknown, ProviderCause>([
  ['openrouter_credits', 'credits'],
  ['openrouter_key_limit', 'key_limit'],
  ['openrouter_in_flight_budget', 'in_flight'],
  ['openrouter_guardrail_budget', 'account_budget'],
  ['openrouter_workspace_budget', 'account_budget'],
]);
const ERROR_TYPE = new Map<unknown, ProviderCause>([
  ['content_policy_violation', 'content_policy'],
  ['refusal', 'content_policy'],
  ['provider_overloaded', 'overloaded'],
  ['max_tokens_exceeded', 'truncated'],
  ['token_limit_exceeded', 'truncated'],
]);

const rec = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' ? (v as Record<string, unknown>) : {};

/** `error` is the documented error object, from a body or from a stream chunk. */
export function causeOf(error: unknown): ProviderCause | undefined {
  const m = rec(rec(error).metadata);
  const cause = LIMIT_SOURCE.get(m.limit_source) ?? ERROR_TYPE.get(m.error_type);
  if (cause) return cause;
  return 'flagged_input' in m || Array.isArray(m.reasons) ? 'content_policy' : undefined;
}

/** HTTP status inside a stream error (`error.code`); 502 when it is missing or not a status. */
export function statusOf(error: unknown): number {
  const code = rec(error).code;
  return typeof code === 'number' && Number.isInteger(code) && code >= 400 && code <= 599 ? code : 502;
}

/** An error body is a few hundred bytes; anything longer is not one and is not read to the end. */
const MAX_BODY_BYTES = 32_768;

async function readBody(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  try {
    while (size <= MAX_BODY_BYTES) {
      const { value, done } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      text += decoder.decode(value, { stream: true });
    }
    return '';
  } catch {
    // Aborted or broken body: the status alone still says enough.
    return '';
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

export async function errorInfo(res: Response): Promise<ProviderErrorInfo> {
  const cause = causeOf(rec(safeJson(await readBody(res))).error);
  const wait = Number(res.headers.get('retry-after') ?? '');
  return {
    ...(cause ? { cause } : {}),
    ...(Number.isFinite(wait) && wait > 0 ? { retryAfterSeconds: wait } : {}),
  };
}
