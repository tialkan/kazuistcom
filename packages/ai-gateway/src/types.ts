import type { ByokProvider } from '@kazuist/contracts';

export type GatewayMode = 'platform' | 'byok_istemci' | 'byok_aktarma';

/** Operation kinds routed by plan 8.6. */
export type Operation =
  | 'ozet'
  | 'derin_ozet'
  | 'kural_cikarma'
  | 'kisaltma_oneri'
  | 'kampus_ozet'
  | 'atif_cikarma'
  | 'kart_editor'
  | 'kart_akademisyen';

/**
 * Reasoning effort (checked 2026-11-15). OpenRouter `reasoning.effort`
 * (https://openrouter.ai/docs/guides/best-practices/reasoning-tokens) and Anthropic `output_config.effort`
 * (https://platform.claude.com/docs/en/build-with-claude/effort): thinking tokens count against the output
 * limit, so a reasoning model can spend the whole budget before the first JSON line. Only sent for models
 * whose supported efforts are known; Anthropic has no `none` or `minimal`, so only `low` reaches it.
 */
export type ReasoningEffort = 'none' | 'minimal' | 'low';

export interface CompletionRequest {
  provider: ByokProvider;
  model: string;
  /** Fixed system instruction; never derived from user or source text. */
  system: string;
  /** Already scrubbed user prompt. */
  prompt: string;
  maxOutputTokens: number;
  /** OpenRouter (`reasoning.effort`) and Anthropic (`output_config.effort`, `low` only); others ignore it. */
  reasoningEffort?: ReasoningEffort;
}

export interface OpenRouterOptions {
  /** plan 8.4/3: "gizlilik oncelikli" adds provider.zdr = true. */
  zdr?: boolean;
}

/**
 * Why the provider stopped (OpenRouter `finish_reason`, https://openrouter.ai/docs/api_reference/overview, read
 * 2026-12-25). `length`: the output limit cut the answer, or reasoning ate all of it and the text is empty.
 * `cut`: the stream closed without a finish reason and without `[DONE]`. Anything but `stop` is not a whole answer.
 */
export type FinishReason = 'stop' | 'length' | 'content_filter' | 'cut';

export type StreamChunk =
  | { type: 'text'; text: string }
  /** At most once, after the text and before `usage`; missing when the provider gives no known reason. */
  | { type: 'finish'; reason: FinishReason }
  | { type: 'usage'; inputTokens: number; outputTokens: number };

/** review.md P8.5: every provider call has a deadline. */
export const DEFAULT_PROVIDER_TIMEOUT_MS = 60_000;
/** Time allowed until the provider answers with response headers. */
export const DEFAULT_FIRST_BYTE_TIMEOUT_MS = 20_000;

export interface AdapterCallOptions {
  apiKey: string;
  signal?: AbortSignal;
  openRouter?: OpenRouterOptions;
  /** Overall deadline of the call, stream included. Default DEFAULT_PROVIDER_TIMEOUT_MS. */
  timeoutMs?: number;
  /** Deadline until response headers arrive. Default DEFAULT_FIRST_BYTE_TIMEOUT_MS. */
  firstByteTimeoutMs?: number;
}

/** Adapters stream raw text; content is never logged (plan 8.8). No tools are ever sent (plan 5.6/6). */
export interface ProviderAdapter {
  readonly provider: ByokProvider;
  stream(request: CompletionRequest, options: AdapterCallOptions): AsyncIterable<StreamChunk>;
}

export type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

/**
 * What a status code alone does not say, as a closed set: 402 and 403 both cover a spent key limit, 503 covers "no
 * provider fits the routing rules" and "the provider is overloaded". Provider text never becomes a cause.
 */
export type ProviderCause =
  /** The account balance does not cover the request. */
  | 'credits'
  /** The key's own spending limit is used up. */
  | 'key_limit'
  /** Earlier requests still hold the balance; waiting is enough. */
  | 'in_flight'
  /** A guardrail or workspace budget of the account is used up. */
  | 'account_budget'
  /** A filter or the model itself declined the text. */
  | 'content_policy'
  | 'overloaded'
  /** The output limit ended the answer, reported as an error. */
  | 'truncated';

export interface ProviderErrorInfo {
  cause?: ProviderCause;
  /** The error came inside a 200 stream, so part of the answer may have been produced and billed. */
  midStream?: boolean;
  /** `Retry-After` in seconds, when the provider sent it. */
  retryAfterSeconds?: number;
}

/** Carries codes only. The provider's message, the flagged text and the request never enter this object. */
export class ProviderError extends Error {
  constructor(
    readonly provider: ByokProvider,
    readonly status: number,
    readonly info: ProviderErrorInfo = {},
  ) {
    super(`provider ${provider} returned status ${status}`);
    this.name = 'ProviderError';
  }
}

/**
 * The provider missed a deadline: `ilk_bayt` before response headers, `akis` while streaming. Status 504, so
 * platform mode falls back to the next provider when nothing was streamed yet (plan 8.7/3).
 */
export class ProviderTimeoutError extends ProviderError {
  constructor(
    provider: ByokProvider,
    readonly phase: 'ilk_bayt' | 'akis',
  ) {
    super(provider, 504);
    this.message = `provider ${provider} timed out (${phase})`;
    this.name = 'ProviderTimeoutError';
  }
}
