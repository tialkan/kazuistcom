import type { ReasoningEffort } from '../types.ts';

/**
 * BYOK key settings in the browser (plan 8.3, FR-84, K-08). The key lives only in sessionStorage and is gone when the
 * tab closes. "Remember on this device" (localStorage) was removed on 2026-12-25: OpenRouter asks not to keep keys in
 * browser storage (https://openrouter.ai/docs/guides/overview/auth/oauth), and the session copy stays only until the
 * PKCE connection replaces pasting (roadmap 4.3). Nothing in this module talks to a server, logs or reports the key.
 */
export const BYOK_STORAGE_ITEM = 'kazuist.byok.v1';

/** The one place left; the field stays because callers outside this package still build settings with it. */
export type ByokPersistence = 'oturum';

/** Providers the browser client supports today; OpenRouter first (K-08), the CSP allows only its origin. */
export const BYOK_CLIENT_PROVIDERS = ['openrouter'] as const;
export type ByokClientProvider = (typeof BYOK_CLIENT_PROVIDERS)[number];

export interface ByokSettings {
  provider: ByokClientProvider;
  model: string;
  apiKey: string;
  /** plan 8.4/3 "gizlilik öncelikli": OpenRouter zero data retention endpoints only (provider.zdr). */
  zdr: boolean;
  persistence: ByokPersistence;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ByokStorages {
  session: StorageLike | null;
  /** Never written; read once to move a key that an older version remembered, then emptied. */
  local: StorageLike | null;
}

export interface ByokModel {
  id: string;
  name: string;
  /** Sent as OpenRouter reasoning.effort; always explicit, because the default of all three is `medium`. */
  reasoningEffort: ReasoningEffort;
}

/**
 * Suggested OpenRouter models (plan 8.6 "hızlı sınıf"). IDs, names and reasoning metadata checked against
 * https://openrouter.ai/api/v1/models on 2026-12-25; without a setting each of them reasons at `medium`:
 * - Claude Haiku 5.5: reasoning can be turned off; the migration guide says to try "low" first
 *   (https://openrouter.ai/docs/cookbook/evaluate-and-optimize/model-migrations/claude-5-5).
 * - GPT-5.6 Luna: effort "none" supported.
 * - Gemini 3.8 Flash: reasoning mandatory, lowest supported effort "low".
 * Which effort gives the better comment is for eval/danisman to measure (roadmap 1.5).
 */
export const OPENROUTER_BYOK_MODELS: readonly ByokModel[] = [
  { id: 'anthropic/claude-haiku-5.5', name: 'Claude Haiku 5.5', reasoningEffort: 'low' },
  { id: 'openai/gpt-5.6-luna', name: 'GPT-5.6 Luna', reasoningEffort: 'none' },
  { id: 'google/gemini-3.8-flash', name: 'Gemini 3.8 Flash', reasoningEffort: 'low' },
];

export const DEFAULT_BYOK_MODEL = 'anthropic/claude-haiku-5.5';

/** OpenRouter model ID shape (author/slug, optional :variant); PrepareRequest caps it at 120 characters. */
const MODEL_ID = /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._:-]*$/i;

export function isValidModelId(id: string): boolean {
  return id.length <= 120 && MODEL_ID.test(id);
}

/**
 * OpenRouter free variants end in ":free", and "openrouter/free" routes to one of them (model list read on
 * 2026-12-23); their limits and provider terms differ (FR-84 free tier warning).
 */
export function isFreeModel(id: string): boolean {
  const m = id.trim().toLowerCase();
  return m.endsWith(':free') || m === 'openrouter/free';
}

/**
 * A model the student typed gets "low" as well: OpenRouter maps an unsupported effort to the nearest supported one
 * (guides/best-practices/reasoning-tokens-providers) and providers ignore parameters they do not know
 * (guides/routing/provider-selection). "none" is not safe here, a model with mandatory reasoning rejects it.
 */
export function reasoningEffortFor(id: string): ReasoningEffort {
  return OPENROUTER_BYOK_MODELS.find((m) => m.id === id)?.reasoningEffort ?? 'low';
}

/**
 * Reasoning tokens count against `max_tokens` (guides/best-practices/reasoning-tokens). "low" is not a cap: Haiku 5.5
 * reasons adaptively and Google decides the amount for Gemini, "several hundred" tokens at `low`. So the call reserves
 * room for reasoning on top of the answer, and time to produce it. Measured on 330 Haiku 5.5 calls at `low` (December 2026):
 * reasoning averaged about 1,000 tokens and reached 3,092, the answer reached 1,295, both together 3,982 of 4,400.
 */
export const REASONING_RESERVE = { tokens: 2_000, ms: 45_000 } as const;

/** Limits to send when the visible answer needs `tokens` output tokens and `ms` of time. */
export function outputBudget(
  effort: ReasoningEffort,
  answer: { tokens: number; ms: number },
): { tokens: number; ms: number } {
  if (effort === 'none') return answer;
  return { tokens: answer.tokens + REASONING_RESERVE.tokens, ms: answer.ms + REASONING_RESERVE.ms };
}

export type KeyProblem = 'bos' | 'bicim';

/** Shape check only; whether the key works is up to the provider. The contract caps keys at 400 characters. */
export function keyProblem(raw: string): KeyProblem | null {
  const key = raw.trim();
  if (!key) return 'bos';
  if (key.length < 20 || key.length > 400 || /\s/.test(key)) return 'bicim';
  return null;
}

/** Shows the user which key is stored without showing the key: first 6 and last 4 characters. */
export function maskKey(key: string): string {
  return key.length <= 12 ? '…' : `${key.slice(0, 6)}…${key.slice(-4)}`;
}

function parse(raw: string | null): ByokSettings | null {
  if (!raw) return null;
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (o.v !== 1 || o.provider !== 'openrouter') return null;
  if (typeof o.model !== 'string' || !isValidModelId(o.model)) return null;
  if (typeof o.apiKey !== 'string' || keyProblem(o.apiKey)) return null;
  return {
    provider: 'openrouter',
    model: o.model,
    apiKey: o.apiKey,
    zdr: o.zdr === true,
    persistence: 'oturum',
  };
}

const tryGet = (s: StorageLike | null): string | null => {
  try {
    return s?.getItem(BYOK_STORAGE_ITEM) ?? null;
  } catch {
    return null;
  }
};

const trySet = (s: StorageLike | null, v: ByokSettings): boolean => {
  if (!s) return false;
  try {
    s.setItem(
      BYOK_STORAGE_ITEM,
      JSON.stringify({ v: 1, provider: v.provider, model: v.model, apiKey: v.apiKey.trim(), zdr: v.zdr }),
    );
    return true;
  } catch {
    return false;
  }
};

const tryRemove = (s: StorageLike | null): void => {
  try {
    s?.removeItem(BYOK_STORAGE_ITEM);
  } catch {
    // Storage blocked: nothing to remove.
  }
};

/**
 * Reads the key of this tab. A key that an older version left in localStorage moves into the session on the first
 * read, unless this tab already has one, and the permanent copy goes in every case, also when it is damaged or when
 * the session refuses to store it: then the key works for this read and has to be entered again later.
 */
export function readByokSettings(st: ByokStorages): ByokSettings | null {
  const kept = parse(tryGet(st.session));
  const remembered = tryGet(st.local);
  if (remembered === null) return kept;
  const old = kept ? null : parse(remembered);
  if (old) trySet(st.session, old);
  tryRemove(st.local);
  return kept ?? old;
}

/** Stores the settings for this tab. Returns false when the browser refuses storage or the input is malformed. */
export function saveByokSettings(st: ByokStorages, s: ByokSettings): boolean {
  if (keyProblem(s.apiKey) || !isValidModelId(s.model)) return false;
  if (!trySet(st.session, s)) return false;
  tryRemove(st.local);
  return true;
}

/** Removes the key from both storages. */
export function clearByokSettings(st: ByokStorages): void {
  tryRemove(st.session);
  tryRemove(st.local);
}

/** The page's Web Storage; either one may be blocked (private mode, storage disabled), then it is null. */
export function browserStorages(): ByokStorages {
  const pick = (name: 'sessionStorage' | 'localStorage'): StorageLike | null => {
    try {
      const g = globalThis as unknown as Partial<Record<typeof name, StorageLike>>;
      return g[name] ?? null;
    } catch {
      return null;
    }
  };
  return { session: pick('sessionStorage'), local: pick('localStorage') };
}
