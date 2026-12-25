import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BYOK_ERROR_KINDS,
  ByokError,
  OPENROUTER_BYOK_MODELS,
  REASONING_RESERVE,
  outputBudget,
  reasoningEffortFor,
  runByokClient,
  scrubParts,
  streamByokText,
  stripInvisible,
  type ByokClientEvent,
  type ByokErrorKind,
  type ByokSettings,
  type FetchLike,
} from '../src/browser.ts';
import { ProviderError, openRouterAdapter, scrub, type StreamChunk } from '../src/index.ts';
import { sseBody } from './helpers.ts';

/** Reliable answer (roadmap 1.1): no half answer, the right reason for a failure, no hidden characters. */

/** A made up key for tests; real keys are never written anywhere (CLAUDE.md). */
const KEY = 'sk-or-v1-test-0000000000000000000000000000000000';
const AYAR: ByokSettings = {
  provider: 'openrouter',
  model: 'anthropic/claude-haiku-5.5',
  apiKey: KEY,
  zdr: false,
  persistence: 'oturum',
};
/** Stands for the student's text and provider messages: it must not reach any error. */
const CANARY = 'KANARYA-tez-metni';

interface Body {
  model: string;
  max_tokens: number;
  reasoning: unknown;
  messages: { content: string }[];
}

const message = (kind: ByokErrorKind): string =>
  (
    JSON.parse(readFileSync(new URL('../../i18n/tr/byok.json', import.meta.url), 'utf8')) as {
      ozetHata: Record<string, string>;
    }
  ).ozetHata[kind] ?? '';

const delta = (content: string, finish?: string) =>
  JSON.stringify({ choices: [{ delta: { content }, ...(finish ? { finish_reason: finish } : {}) }] });
const usage = (finish: string | null) =>
  JSON.stringify({
    choices: [{ delta: { content: '' }, finish_reason: finish }],
    usage: { prompt_tokens: 10, completion_tokens: 5 },
  });

function provider(answer: () => Response): { fetch: FetchLike; bodies: Body[] } {
  const bodies: Body[] = [];
  return {
    bodies,
    fetch: (_u, init) => {
      bodies.push(JSON.parse(String(init.body)) as Body);
      return Promise.resolve(answer());
    },
  };
}

async function ask(p: { fetch: FetchLike }, over: Partial<ByokSettings> = {}, prompt = CANARY) {
  let text = '';
  try {
    for await (const t of streamByokText(
      {
        settings: { ...AYAR, ...over },
        system: 'Kural.',
        prompt,
        maxOutputTokens: 400,
        timeoutMs: 30_000,
      },
      { fetch: p.fetch },
    ))
      text += t;
    return { text, error: undefined };
  } catch (e) {
    return { text, error: e as ByokError };
  }
}

const failing = (status: number, error: Record<string, unknown>, headers: Record<string, string> = {}) =>
  provider(() => new Response(JSON.stringify({ error: { message: CANARY, ...error } }), { status, headers }));

/** [status, metadata, kind]; statuses and metadata from the OpenRouter documentation, read 2026-12-25. */
const STATUSES: [number, Record<string, unknown> | undefined, ByokErrorKind][] = [
  [400, undefined, 'istek_reddedildi'],
  [401, undefined, 'anahtar_gecersiz'],
  [402, undefined, 'saglayici_bakiye'],
  [402, { limit_source: 'openrouter_credits', reason: 'weight_exceeds_budget' }, 'saglayici_bakiye'],
  [402, { limit_source: 'openrouter_key_limit' }, 'anahtar_siniri'],
  [402, { limit_source: 'openrouter_in_flight_budget' }, 'bekleyen_istekler'],
  [403, undefined, 'izin_yok'],
  [403, { error_type: 'permission_denied' }, 'izin_yok'],
  [403, { patterns: [CANARY] }, 'izin_yok'],
  [403, { limit_source: 'openrouter_key_limit' }, 'anahtar_siniri'],
  [403, { limit_source: 'openrouter_guardrail_budget' }, 'hesap_butcesi'],
  [403, { limit_source: 'openrouter_workspace_budget' }, 'hesap_butcesi'],
  [403, { reasons: ['violence'], flagged_input: CANARY, provider_name: 'x' }, 'icerik_engeli'],
  [403, { error_type: 'content_policy_violation' }, 'icerik_engeli'],
  [403, { error_type: 'refusal' }, 'icerik_engeli'],
  [404, undefined, 'model_yok'],
  [408, undefined, 'zaman_asimi'],
  [429, { limit_source: 'openrouter_new_account' }, 'saglayici_sinir'],
  [500, undefined, 'saglayici'],
  [502, undefined, 'saglayici'],
  [503, undefined, 'saglayici_yok'],
  [503, { error_type: 'provider_overloaded' }, 'saglayici_mesgul'],
  [529, undefined, 'saglayici_mesgul'],
];

describe('every provider failure has its own reason', () => {
  it.each(STATUSES)('%i with %j becomes %s, in one request', async (status, metadata, kind) => {
    const p = failing(status, { code: status, ...(metadata ? { metadata } : {}) });
    const { text, error } = await ask(p);
    expect(error).toBeInstanceOf(ByokError);
    expect(error).toMatchObject({ kind, status });
    expect(text).toBe('');
    expect(p.bodies).toHaveLength(1);
  });

  it('403 is never explained as an invalid key', () => {
    for (const [status, , kind] of STATUSES) if (status === 403) expect(kind).not.toBe('anahtar_gecersiz');
  });

  it('a body that is not the documented one leaves the status to speak', async () => {
    for (const body of [
      '<html>',
      '[]',
      'null',
      '{"error":"x"}',
      `{"error":{"metadata":"${'x'.repeat(40_000)}"}}`,
    ]) {
      const { error } = await ask(provider(() => new Response(body, { status: 402 })));
      expect(error, body.slice(0, 12)).toMatchObject({ kind: 'saglayici_bakiye' });
    }
  });

  it('the wait time is passed on as a number and nothing is asked again', async () => {
    const p = failing(429, { code: 429 }, { 'retry-after': '7' });
    expect((await ask(p)).error).toMatchObject({ kind: 'saglayici_sinir', retryAfterSeconds: 7 });
    expect(p.bodies).toHaveLength(1);
  });

  it('neither the student text, the key nor a provider message reaches an error', async () => {
    const metadata = {
      limit_source: CANARY,
      error_type: CANARY,
      flagged_input: CANARY,
      patterns: [CANARY],
      raw: CANARY,
      remedy_hint: CANARY,
    };
    const error = { code: 403, message: CANARY, metadata };
    const before = () => new Response(JSON.stringify({ error }), { status: 403 });
    const inside = () => sseBody([JSON.stringify({ error, choices: [{ finish_reason: 'error' }] })]);
    for (const answer of [before, inside]) {
      const byok = (await ask(provider(answer))).error;
      const raw = await collect(
        openRouterAdapter({ fetch: () => Promise.resolve(answer()) }).stream(
          { provider: 'openrouter', model: 'a/b', system: '', prompt: CANARY, maxOutputTokens: 10 },
          { apiKey: KEY },
        ),
      ).catch((e: unknown) => e);
      expect(raw).toBeInstanceOf(ProviderError);
      for (const e of [byok, raw] as Error[]) {
        const dump = JSON.stringify([e, e.message, e.stack, Object.entries(e), String(e.cause)]);
        expect(dump).not.toContain(CANARY);
        expect(dump).not.toContain(KEY);
      }
    }
  });
});

describe('messages (packages/i18n/tr/byok.json)', () => {
  it('every kind has its own non-empty message', () => {
    const all = BYOK_ERROR_KINDS.map(message);
    expect(all.filter((m) => !m.trim())).toEqual([]);
    expect(new Set(all).size).toBe(BYOK_ERROR_KINDS.length);
  });

  it('401, 402, 403, 404, 429, 503, a mid-stream error and a cut answer read differently', async () => {
    const kinds = await Promise.all([
      ...[401, 402, 403, 404, 429, 503].map(async (s) => (await ask(failing(s, { code: s }))).error?.kind),
      ask(provider(() => sseBody([delta('a'), JSON.stringify({ error: { code: 502 } })]))).then(
        (r) => r.error?.kind,
      ),
      ask(provider(() => sseBody([delta('a', 'length'), '[DONE]']))).then((r) => r.error?.kind),
    ]);
    const texts = kinds.map((k) => message(k as ByokErrorKind));
    expect(new Set(texts).size).toBe(8);
    expect(texts[0]).toContain('kabul etmedi');
    for (const t of texts.slice(1)) expect(t).not.toMatch(/geçersiz|anahtarınızı kabul etmedi/);
    expect(texts.at(-1)).toMatch(/yarıda kesildi/);
  });
});

async function collect<T>(it: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const e of it) out.push(e);
  return out;
}

describe('an answer that is not whole is an error', () => {
  const cases: [string, string[], ByokErrorKind][] = [
    ['the output limit', [delta('yarım'), delta('', 'length'), usage('length'), '[DONE]'], 'yarim_cevap'],
    [
      'a limit eaten by reasoning, empty text',
      [delta('', 'length'), usage('length'), '[DONE]'],
      'yarim_cevap',
    ],
    ['a stream closed without a reason', [delta('yarım')], 'yarim_cevap'],
    ['an empty stream', [], 'yarim_cevap'],
    ['a content filter', [delta('yarım'), delta('', 'content_filter'), '[DONE]'], 'icerik_engeli'],
    [
      'an error inside the stream',
      [
        delta('yarım'),
        JSON.stringify({ error: { code: 502, message: CANARY }, choices: [{ finish_reason: 'error' }] }),
      ],
      'akis_hatasi',
    ],
    [
      'an error on the choice',
      [delta('yarım'), JSON.stringify({ choices: [{ error: { code: 500 } }] })],
      'akis_hatasi',
    ],
    ['an error reason without a body', [delta('yarım'), delta('', 'error')], 'akis_hatasi'],
    ['a first event that is an error', [JSON.stringify({ error: { code: 'server_error' } })], 'akis_hatasi'],
    [
      'no routing cause for a 503 inside the stream',
      [JSON.stringify({ error: { code: 503 } })],
      'akis_hatasi',
    ],
    [
      'an overloaded provider inside the stream',
      [JSON.stringify({ error: { code: 503, metadata: { error_type: 'provider_overloaded' } } })],
      'saglayici_mesgul',
    ],
    ['a rate limit inside the stream', [JSON.stringify({ error: { code: 429 } })], 'saglayici_sinir'],
    [
      'a length error inside the stream',
      [
        delta('yarım'),
        JSON.stringify({ error: { code: 400, metadata: { error_type: 'max_tokens_exceeded' } } }),
      ],
      'yarim_cevap',
    ],
  ];
  it.each(cases)('%s', async (_name, events, kind) => {
    const p = provider(() => sseBody(events));
    expect((await ask(p)).error).toMatchObject({ kind });
    expect(p.bodies).toHaveLength(1);
  });

  it('a finished answer passes, also from a provider that gives no reason but closes with [DONE]', async () => {
    for (const events of [
      [delta('tam', 'stop'), usage('stop'), '[DONE]'],
      [delta('tam'), '[DONE]'],
    ])
      expect(await ask(provider(() => sseBody(events)))).toEqual({ text: 'tam', error: undefined });
  });

  it('the adapter reports the reason before the usage', async () => {
    const chunks = await collect<StreamChunk>(
      openRouterAdapter({
        fetch: () => Promise.resolve(sseBody([delta('a'), delta('', 'length'), usage('length'), '[DONE]'])),
      }).stream(
        { provider: 'openrouter', model: 'a/b', system: '', prompt: 'x', maxOutputTokens: 10 },
        { apiKey: KEY },
      ),
    );
    expect(chunks.slice(1)).toEqual([
      { type: 'finish', reason: 'length' },
      { type: 'usage', inputTokens: 10, outputTokens: 5 },
    ]);
  });
});

describe('the sourced summary (/ara) never verifies half an answer', () => {
  const CUMLE =
    '{"t":"cumle","metin":"Kira bedeli tespit edilir.","kaynaklar":["K1"],"alinti":{"K1":"kira bedelinin tespiti"}}\n';
  const run = async (events: string[]) => {
    const p = provider(() => sseBody(events));
    const out: ByokClientEvent['t'][] = [];
    let verified = 0;
    let error: unknown;
    try {
      for await (const e of runByokClient(
        { q: 'Kira?', settings: AYAR },
        {
          fetch: p.fetch,
          prepare: () =>
            Promise.resolve(
              Response.json({
                nonce: 'n'.repeat(32),
                expiresAt: new Date(Date.now() + 600_000).toISOString(),
                signature: 'sig',
                system: 'Kural.',
                prompt: 'Maskeli soru.',
                sources: [
                  {
                    id: 'K1',
                    recordId: '00000000-0000-4000-8000-000000000001',
                    title: 'Karar',
                    authorityClass: 'yuksek_emsal',
                    status: 'kesinlesti',
                  },
                ],
                passages: { K1: 'kira bedelinin tespiti' },
                limits: { maxInputTokens: 12_000, maxOutputTokens: 400 },
              }),
            ),
          verify: (b) => {
            verified++;
            return Promise.resolve(
              Response.json({ results: b.lines.map((_, index) => ({ index, ok: true })), abstained: false }),
            );
          },
        },
      ))
        out.push(e.t);
    } catch (e) {
      error = e;
    }
    return { out, verified, error, bodies: p.bodies };
  };

  it.each([
    ['cut by the limit', [delta(CUMLE), delta('{"t":"cu', 'length'), '[DONE]']],
    ['stopped without the end line', [delta(CUMLE, 'stop'), '[DONE]']],
    ['closed without a reason', [delta(CUMLE)]],
  ])('%s: yarim_cevap and no verify call', async (_name, events) => {
    const r = await run(events);
    expect(r.error).toMatchObject({ kind: 'yarim_cevap' });
    expect(r.verified).toBe(0);
    expect(r.out).not.toContain('dogrulama');
    expect(r.bodies).toHaveLength(1);
  });

  it('`son` and a lone `yetersiz` are whole answers (Ek D.1 rule 9)', async () => {
    for (const text of [`${CUMLE}{"t":"son"}\n`, '{"t":"yetersiz","neden":"kaynak yok"}\n']) {
      const r = await run([delta(text, 'stop'), '[DONE]']);
      expect(r.error).toBeUndefined();
      expect(r.verified).toBe(1);
    }
  });

  it('the 400 token limit from the server still leaves room for reasoning', async () => {
    const r = await run([delta(`${CUMLE}{"t":"son"}\n`, 'stop'), '[DONE]']);
    expect(r.bodies[0]?.max_tokens).toBe(400 + REASONING_RESERVE.tokens);
  });
});

describe('reasoning is always set', () => {
  it.each([...OPENROUTER_BYOK_MODELS.map((m) => [m.id, m.reasoningEffort]), ['yazar/baska-model', 'low']])(
    '%s sends effort %s and leaves the visible answer its own room',
    async (model, effort) => {
      const p = provider(() => sseBody([delta('a', 'stop'), '[DONE]']));
      await ask(p, { model });
      expect(p.bodies[0]?.reasoning).toEqual({ effort });
      expect(p.bodies[0]?.max_tokens).toBe(effort === 'none' ? 400 : 400 + REASONING_RESERVE.tokens);
    },
  );

  it('time grows together with the tokens, and not without reasoning', () => {
    const answer = { tokens: 1000, ms: 10_000 };
    expect(outputBudget('none', answer)).toEqual(answer);
    expect(outputBudget('low', answer)).toEqual({
      tokens: 1000 + REASONING_RESERVE.tokens,
      ms: 10_000 + REASONING_RESERVE.ms,
    });
    expect(reasoningEffortFor('yazar/baska-model')).toBe('low');
  });
});

/** The five ranges of docs/uzmanlik/yz-gecidi.md and the soft hyphen that comes with text copied from a PDF. */
const RANGES: [string, number, number][] = [
  ['U+200B to U+200F', 0x200b, 0x200f],
  ['U+202A to U+202E', 0x202a, 0x202e],
  ['U+2060 to U+2069', 0x2060, 0x2069],
  ['U+FEFF', 0xfeff, 0xfeff],
  ['U+E0000 to U+E007F', 0xe0000, 0xe007f],
  ['U+00AD', 0xad, 0xad],
];
const points = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i));

describe('invisible characters never reach the model', () => {
  it.each(RANGES)('%s is removed by the masker and once more before sending', async (_name, from, to) => {
    const all = points(from, to);
    const dirty = all.map((c) => `a${c}b`).join(' ');
    const clean = all.map(() => 'ab').join(' ');
    expect(stripInvisible(dirty)).toBe(clean);
    expect((await scrub(dirty)).text).toBe(clean);
    expect((await scrubParts([dirty, dirty])).parts).toEqual([clean, clean]);
    const p = provider(() => sseBody([delta('a', 'stop'), '[DONE]']));
    await ask(p, {}, dirty);
    const sent = p.bodies[0]?.messages[1]?.content ?? '';
    expect(sent).toBe(clean);
    for (const c of all) expect(sent.includes(c)).toBe(false);
  });

  it('they go before masking, so they cannot hide a number or a name', async () => {
    for (const [, from] of RANGES) {
      const c = String.fromCodePoint(from);
      const r = await scrub(`T.C. 10000${c}000146, 0532 12${c}3 45 67, 34 A${c}BC 123`);
      expect(r.text).toBe('T.C. [KİMLİK NO-1], [TELEFON-1], [PLAKA-1]');
      const ner = {
        find: (t: string) => {
          const at = t.indexOf('Ayşe Demir');
          return at < 0 ? [] : [{ start: at, end: at + 10 }];
        },
      };
      expect((await scrubParts([`Tanık Ay${c}şe Demir`], ner)).parts).toEqual(['Tanık [KİŞİ-1]']);
      // A label split by such a character would otherwise arrive as unmasked text at the last check.
      const p = provider(() => sseBody([delta('a', 'stop'), '[DONE]']));
      expect((await ask(p, {}, `T.C. 10000${c}000146`)).error).toMatchObject({ kind: 'maskesiz_metin' });
      expect(p.bodies).toHaveLength(0);
    }
  });

  it('the number of removed characters is not counted as personal data', async () => {
    expect((await scrub('a\u200bb')).counts).toEqual({});
  });

  it('visible Turkish text, emoji and line breaks stay as they are', () => {
    const text = 'İşçi, ığdır; “şöyle” dedi…\n\tğüşöçİ \u{1F4DA} 5\u00a0%';
    expect(stripInvisible(text)).toBe(text);
  });
});
