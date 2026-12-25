import { PrepareResponse, VerifyResponse, type AnswerFilters, type ModelLine } from '@kazuist/contracts';
import { openRouterAdapter } from '../adapters/index.ts';
import { parseJsonLines } from '../jsonl.ts';
import { scrub, stripInvisible } from '../pii.ts';
import { ROUTES } from '../routing.ts';
import {
  ProviderError,
  ProviderTimeoutError,
  type FetchLike,
  type FinishReason,
  type ProviderAdapter,
  type ProviderCause,
} from '../types.ts';
import { outputBudget, reasoningEffortFor, type ByokSettings } from './settings.ts';

/**
 * BYOK istemci protocol in the browser (plan 8.1, K-08, ADR-0008):
 * 1. POST /v1/answers/prepare with the question, provider, model and the search filters. The key is never part of
 *    this request. The server retrieves with the same filters as platform mode, masks question and passages
 *    (plan 8.5) and returns a signed bundle (nonce, 10 min).
 * 2. The browser checks the masked prompt once more and calls the provider directly with the user's key.
 * 3. Model lines stream back as JSON Lines; the caller validates each with the casuist browser validator.
 * 4. POST /v1/answers/verify re-validates the lines on the server and burns the single use nonce.
 */

/**
 * Every kind has its own message under `ozetHata` in packages/i18n/tr/byok.json; the screens look it up by this name.
 * Provider codes read on 2026-12-25: https://openrouter.ai/docs/api_reference/errors-and-debugging and /limits.
 */
export const BYOK_ERROR_KINDS = [
  /** prepare or verify answered 401: not signed in. */
  'oturum',
  /** prepare answered 429. */
  'cok_fazla',
  /** prepare answered 503: signing secret or search not configured. */
  'hazirlik_yok',
  /** any other prepare failure or a malformed bundle. */
  'hazirlik',
  /** the prompt still holds structural personal data; nothing was sent to the provider. */
  'maskesiz_metin',
  /** provider 401 only: the key is unknown, disabled or expired. */
  'anahtar_gecersiz',
  /** provider 402: the balance does not cover the request. */
  'saglayici_bakiye',
  /** 402 or 403 with limit_source openrouter_key_limit: the key's own spending limit is used up. */
  'anahtar_siniri',
  /** 402 in-flight budget: earlier requests are still being settled; waiting is enough. */
  'bekleyen_istekler',
  /** 403 guardrail or workspace budget of the account. */
  'hesap_butcesi',
  /** 403 moderation or refusal, or an answer that ended with content_filter. */
  'icerik_engeli',
  /** any other 403: a permission or a guardrail; the key itself was accepted. */
  'izin_yok',
  /** provider 404: unknown model, or no endpoint that honours data_collection deny (and zdr when chosen). */
  'model_yok',
  /** 400, 413 or 422: this model does not take this request; asking again changes nothing. */
  'istek_reddedildi',
  /** provider 429. */
  'saglayici_sinir',
  /** 503: no provider of the model meets the routing (privacy) rules right now. */
  'saglayici_yok',
  /** 503 provider_overloaded or 529: busy, try later. */
  'saglayici_mesgul',
  /** a provider deadline fired. */
  'zaman_asimi',
  /** the provider failed inside a 200 stream. */
  'akis_hatasi',
  /** the answer is not whole: output limit, closed stream or a missing end line. */
  'yarim_cevap',
  /** any other provider status. */
  'saglayici',
  /** network or CORS failure. */
  'baglanti',
] as const;

export type ByokErrorKind = (typeof BYOK_ERROR_KINDS)[number];

/** Carries a kind and numbers only: never the key, the prompt or a provider message. */
export class ByokError extends Error {
  constructor(
    readonly kind: ByokErrorKind,
    readonly status?: number,
    /** Seconds the provider asked to wait. Nothing retries on its own: every attempt costs the student money. */
    readonly retryAfterSeconds?: number,
  ) {
    super(`byok ${kind}`);
    this.name = 'ByokError';
  }
}

export interface PrepareBody {
  q: string;
  provider: ByokSettings['provider'];
  model: string;
  depth: 'standart' | 'derin';
  /** PrepareRequest.filters (contract v1.6, ADR-0038); sent only when at least one filter is set. */
  filters?: AnswerFilters;
}

export interface VerifyBody {
  nonce: string;
  signature: string;
  lines: string[];
  save: false;
}

export interface ByokClientDeps {
  /** POST /api/v1/answers/prepare on Kazuist; receives no key. */
  prepare(body: PrepareBody, signal?: AbortSignal): Promise<Response>;
  /** POST /api/v1/answers/verify on Kazuist; without it the nonce simply expires after 10 minutes. */
  verify?(body: VerifyBody, signal?: AbortSignal): Promise<Response>;
  /** Defaults to the OpenRouter adapter in browser mode. */
  adapter?: ProviderAdapter;
  fetch?: FetchLike;
}

export interface ByokRunInput {
  q: string;
  depth?: 'standart' | 'derin';
  /** Search filters of the results page; the summary picks its sources from the same records. */
  filters?: AnswerFilters;
  settings: ByokSettings;
  signal?: AbortSignal;
}

export type ByokClientEvent =
  | { t: 'hazir'; bundle: PrepareResponse }
  /** null: a line that is not valid Ek D.1 JSON. */
  | { t: 'satir'; line: ModelLine | null }
  /** Server verdict per line index; null when verify was unavailable (display already used the browser check). */
  | { t: 'dogrulama'; results: VerifyResponse['results'] | null };

/**
 * Defence in depth: the server masked question and passages before signing (plan 8.5). The browser runs the
 * structural recognisers over the whole prompt again and refuses to send it if anything is still found.
 */
export async function assertMasked(prompt: string): Promise<void> {
  const r = await scrub(prompt);
  r.mapping.clear();
  if (Object.keys(r.counts).length) throw new ByokError('maskesiz_metin');
}

const isAbort = (e: unknown, signal?: AbortSignal): boolean =>
  Boolean(signal?.aborted) || (e instanceof Error && e.name === 'AbortError');

function prepareKind(status: number): ByokErrorKind {
  if (status === 401) return 'oturum';
  if (status === 429) return 'cok_fazla';
  if (status === 503) return 'hazirlik_yok';
  return 'hazirlik';
}

const KIND_OF_CAUSE: Record<ProviderCause, ByokErrorKind> = {
  credits: 'saglayici_bakiye',
  key_limit: 'anahtar_siniri',
  in_flight: 'bekleyen_istekler',
  account_budget: 'hesap_butcesi',
  content_policy: 'icerik_engeli',
  overloaded: 'saglayici_mesgul',
  truncated: 'yarim_cevap',
};

const KIND_OF_STATUS: Partial<Record<number, ByokErrorKind>> = {
  400: 'istek_reddedildi',
  401: 'anahtar_gecersiz',
  402: 'saglayici_bakiye',
  403: 'izin_yok',
  404: 'model_yok',
  408: 'zaman_asimi',
  413: 'istek_reddedildi',
  422: 'istek_reddedildi',
  429: 'saglayici_sinir',
  503: 'saglayici_yok',
  504: 'zaman_asimi',
  524: 'zaman_asimi',
  529: 'saglayici_mesgul',
};
/** Inside a stream routing is over, so these two say no more than "the provider failed". */
const NOT_MID_STREAM = new Set([400, 503]);

/** The named cause first: a spent key limit answers 402 or 403, and 503 means two different things. */
function providerFailure(e: unknown): ByokError {
  if (e instanceof ProviderTimeoutError) return new ByokError('zaman_asimi', e.status);
  if (!(e instanceof ProviderError)) return new ByokError('baglanti');
  const { cause, midStream, retryAfterSeconds } = e.info;
  const byStatus = midStream && NOT_MID_STREAM.has(e.status) ? undefined : KIND_OF_STATUS[e.status];
  const kind = cause ? KIND_OF_CAUSE[cause] : (byStatus ?? (midStream ? 'akis_hatasi' : 'saglayici'));
  return new ByokError(kind, e.status, retryAfterSeconds);
}

export type KeyCheck =
  | {
      ok: true;
      /** OpenRouter account without purchased credits: free models only, with a daily request limit. */
      freeTier: boolean;
      /** The key has its own credit limit; OpenRouter advises keeping keys without one out of client code. */
      limited: boolean;
    }
  | { ok: false; kind: 'anahtar_gecersiz' | 'izin_yok' | 'saglayici' | 'zaman_asimi' | 'baglanti' };

/**
 * Checks a key against GET https://openrouter.ai/api/v1/key (checked 2026-11-15: answers 401 without a valid
 * key, returns data.is_free_tier and data.limit, preflight allows GET with Authorization from any origin). Only
 * the two flags are read; the response is not stored. Called from the browser, so the key stays on the device.
 */
export async function checkOpenRouterKey(
  apiKey: string,
  opts: { fetch?: FetchLike; signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<KeyCheck> {
  const f = opts.fetch ?? ((i: string, init: RequestInit) => fetch(i, init));
  const ctl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctl.abort();
  }, opts.timeoutMs ?? 10_000);
  const onAbort = (): void => ctl.abort(opts.signal?.reason);
  opts.signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const res = await f('https://openrouter.ai/api/v1/key', {
      method: 'GET',
      headers: { authorization: `Bearer ${apiKey.trim()}` },
      signal: ctl.signal,
    });
    if (res.status === 401) return { ok: false, kind: 'anahtar_gecersiz' };
    if (res.status === 403) return { ok: false, kind: 'izin_yok' };
    if (!res.ok) return { ok: false, kind: 'saglayici' };
    const body = (await res.json().catch(() => null)) as { data?: Record<string, unknown> } | null;
    const d = body?.data ?? {};
    return { ok: true, freeTier: d.is_free_tier === true, limited: typeof d.limit === 'number' };
  } catch (e) {
    if (opts.signal?.aborted) throw e;
    return { ok: false, kind: timedOut ? 'zaman_asimi' : 'baglanti' };
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', onAbort);
  }
}

/**
 * The filters that are actually set: an empty form field arrives as "" or undefined and must not become a filter
 * (an empty date would also fail the contract's date check). Undefined when none is set, so the body stays as before.
 */
export function setFilters(f: AnswerFilters | undefined): AnswerFilters | undefined {
  if (!f) return undefined;
  const set = Object.fromEntries(Object.entries(f).filter(([, v]) => typeof v === 'string' && v !== ''));
  return Object.keys(set).length ? (set as AnswerFilters) : undefined;
}

export interface ByokTextInput {
  settings: ByokSettings;
  /** Fixed instruction; user text never goes in here. */
  system: string;
  /** Already masked; the structural recognisers run once more and stop the call when something is left. */
  prompt: string;
  /** What the visible answer needs; room for reasoning is added here when the model reasons (outputBudget). */
  maxOutputTokens: number;
  /** Time the visible answer needs; extended together with the tokens. */
  timeoutMs: number;
  signal?: AbortSignal;
}

/**
 * One direct provider call with the user's key: text deltas in, ByokError out. Shared by the sourced summary and by
 * features that need no server bundle because the browser masks the text itself (ADR-0041, /kazu feedback).
 *
 * It ends normally only when the provider finished. An answer cut by the output limit or by a closed stream ends in
 * `yarim_cevap`, one stopped by a filter in `icerik_engeli`, after the text that did arrive. A provider that reports
 * no reason is not caught here: the caller also has to see the end line its instruction asks for. Never retries.
 */
export async function* streamByokText(
  input: ByokTextInput,
  deps: Pick<ByokClientDeps, 'adapter' | 'fetch'> = {},
): AsyncGenerator<string> {
  const prompt = stripInvisible(input.prompt);
  await assertMasked(prompt);
  const s = input.settings;
  const adapter =
    deps.adapter ?? openRouterAdapter({ browser: true, ...(deps.fetch ? { fetch: deps.fetch } : {}) });
  const effort = reasoningEffortFor(s.model);
  const budget = outputBudget(effort, { tokens: input.maxOutputTokens, ms: input.timeoutMs });
  let finish: FinishReason = 'stop';
  try {
    const stream = adapter.stream(
      {
        provider: s.provider,
        model: s.model,
        system: input.system,
        prompt,
        maxOutputTokens: budget.tokens,
        reasoningEffort: effort,
      },
      {
        apiKey: s.apiKey,
        timeoutMs: budget.ms,
        openRouter: { zdr: s.zdr },
        ...(input.signal ? { signal: input.signal } : {}),
      },
    );
    for await (const c of stream) {
      if (c.type === 'text') yield c.text;
      else if (c.type === 'finish') finish = c.reason;
    }
  } catch (e) {
    if (isAbort(e, input.signal)) throw e;
    throw providerFailure(e);
  }
  if (finish !== 'stop') throw new ByokError(finish === 'content_filter' ? 'icerik_engeli' : 'yarim_cevap');
}

/** VerifyRequest limits (contracts): at most 20 lines of at most 4000 characters. */
const VERIFY_MAX_LINES = 20;
const VERIFY_MAX_CHARS = 4000;

export async function* runByokClient(
  input: ByokRunInput,
  deps: ByokClientDeps,
): AsyncGenerator<ByokClientEvent> {
  const depth = input.depth ?? 'standart';
  const s = input.settings;
  const filters = setFilters(input.filters);

  let res: Response;
  try {
    res = await deps.prepare(
      { q: input.q, provider: s.provider, model: s.model, depth, ...(filters ? { filters } : {}) },
      input.signal,
    );
  } catch (e) {
    if (isAbort(e, input.signal)) throw e;
    throw new ByokError('baglanti');
  }
  if (!res.ok) throw new ByokError(prepareKind(res.status), res.status);
  const parsed = PrepareResponse.safeParse(await res.json().catch(() => null));
  if (!parsed.success) throw new ByokError('hazirlik');
  const bundle = parsed.data;
  yield { t: 'hazir', bundle };
  // No sources: the caller abstains; the provider is never called (plan 7.4/4).
  if (!bundle.sources.length) return;

  const route = ROUTES[depth === 'derin' ? 'derin_ozet' : 'ozet'];
  const lines: string[] = [];
  let whole = false;
  const texts = streamByokText(
    {
      settings: s,
      system: bundle.system,
      prompt: bundle.prompt,
      maxOutputTokens: bundle.limits.maxOutputTokens,
      timeoutMs: route.timeoutMs,
      ...(input.signal ? { signal: input.signal } : {}),
    },
    deps,
  );
  for await (const item of parseJsonLines(texts)) {
    if (item.ok) {
      lines.push(JSON.stringify(item.line));
      // `son` ends an answer; Ek D.1 rule 9 lets `yetersiz` stand alone.
      whole = item.line.t !== 'cumle';
      yield { t: 'satir', line: item.line };
    } else yield { t: 'satir', line: null };
  }

  if (!whole) throw new ByokError('yarim_cevap');

  if (!deps.verify) return;
  let results: VerifyResponse['results'] | null = null;
  try {
    const v = await deps.verify(
      {
        nonce: bundle.nonce,
        signature: bundle.signature,
        // Index i of the verdicts is line i of the stream: an over long line is sent empty (rejected), not dropped.
        lines: lines.slice(0, VERIFY_MAX_LINES).map((l) => (l.length <= VERIFY_MAX_CHARS ? l : '')),
        save: false,
      },
      input.signal,
    );
    if (v.ok) {
      const body = VerifyResponse.safeParse(await v.json().catch(() => null));
      if (body.success) results = body.data.results;
    }
  } catch (e) {
    if (isAbort(e, input.signal)) throw e;
  }
  yield { t: 'dogrulama', results };
}
