import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ByokSettings } from '@kazuist/ai-gateway/browser';
import tr from '@kazuist/i18n/tr/kazu.json';
import { GOREVLER, type GorevId } from '../istem.ts';
import { gonderimAcik, kapidanSor, KuralKapaliHatasi, modelAcik, UcretsizModelHatasi } from '../kural.ts';
import { hazirla } from '../yorum.ts';
import { KURAL_CEVAPLARI, kuralOku, kuralYaz, type KuralCevabi } from '../yz-kayit.ts';

const GOREV = Object.keys(GOREVLER) as GorevId[];
const AYAR: ByokSettings = {
  provider: 'openrouter',
  apiKey: 'sk-or-v1-test',
  model: 'anthropic/claude-haiku-5.5',
  zdr: false,
  persistence: 'oturum',
};
const bellek = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};
const cevapla = (cevap: KuralCevabi) => kuralYaz({ cevap, tarih: '2026-12-25' });
/** Counts requests on both roads out: the injected fetch and the global one. */
function ag() {
  const fetch = vi.fn(() =>
    Promise.resolve(
      new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content: '{"t":"son"}' } }] })}\n\ndata: [DONE]\n\n`,
        { headers: { 'content-type': 'text/event-stream' } },
      ),
    ),
  );
  vi.stubGlobal('fetch', fetch);
  return fetch;
}
const sorulan = (g: GorevId) =>
  hazirla(g, [{ ad: 'a', etiket: 'Alan', metin: 'Kamera özel hayatı hangi koşulda ihlal eder?' }], 'Tez');

afterEach(() => vi.unstubAllGlobals());

describe('the gate in front of every request', () => {
  it('sends nothing for any step when the university does not allow it, or was not asked about', async () => {
    vi.stubGlobal('localStorage', bellek());
    const fetch = ag();
    for (const g of GOREV)
      await expect(kapidanSor(await sorulan(g), AYAR)).rejects.toThrow(KuralKapaliHatasi);
    cevapla('yok');
    for (const g of GOREV)
      await expect(kapidanSor(await sorulan(g), AYAR)).rejects.toThrow(KuralKapaliHatasi);
    expect(fetch).toHaveBeenCalledTimes(0);
  });

  it.each(['bilinmiyor', 'taslak_yasak'] as const)(
    '%s keeps thesis text closed and preparation open',
    async (c) => {
      vi.stubGlobal('localStorage', bellek());
      const fetch = ag();
      cevapla(c);
      const acik: GorevId[] = [];
      for (const g of GOREV)
        await kapidanSor(await sorulan(g), AYAR).then(
          () => acik.push(g),
          (e: unknown) => expect(e).toBeInstanceOf(KuralKapaliHatasi),
        );
      expect(acik.sort()).toEqual(['konu', 'savunma', 'yeterlik']);
      expect(fetch).toHaveBeenCalledTimes(acik.length);
    },
  );

  it('asks when the rule allows it, and reads the answer again at the moment of sending', async () => {
    vi.stubGlobal('localStorage', bellek());
    const fetch = ag();
    for (const c of ['izin', 'beyan'] as const) {
      cevapla(c);
      expect(GOREV.every((g) => gonderimAcik(kuralOku(), g))).toBe(true);
    }
    const h = await sorulan('bolum1');
    await kapidanSor(h, AYAR);
    expect(fetch).toHaveBeenCalledTimes(1);
    // The answer changes in another tab after the page drew an open button.
    localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: 'yok', tarih: '2026-12-26' }));
    await expect(kapidanSor(h, AYAR)).rejects.toThrow(KuralKapaliHatasi);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each(['deneme/model:free', 'openrouter/free', ' Deneme/Model:FREE '])(
    'thesis text never goes to the free model %s, the question and the preparation may',
    async (model) => {
      vi.stubGlobal('localStorage', bellek());
      const fetch = ag();
      cevapla('izin');
      // A consent given before this rule existed opens nothing.
      localStorage.setItem('kazu.yz.izin.v1', JSON.stringify({ gonderim: '2026-12-01', ucretsiz: true }));
      const kapali = GOREV.filter((g) => !modelAcik(model, g));
      expect(kapali).toHaveLength(GOREV.length - 3);
      for (const g of kapali)
        await expect(kapidanSor(await sorulan(g), { ...AYAR, model })).rejects.toThrow(UcretsizModelHatasi);
      expect(fetch).toHaveBeenCalledTimes(0);
      for (const g of ['konu', 'yeterlik', 'savunma'] as const)
        await kapidanSor(await sorulan(g), { ...AYAR, model });
      expect(fetch).toHaveBeenCalledTimes(3);
      expect(GOREV.every((g) => modelAcik(AYAR.model, g))).toBe(true);
    },
  );

  it('is the only way out: no other file of /kazu calls the provider', () => {
    const kok = fileURLToPath(new URL('../../', import.meta.url));
    const dosyalar = readdirSync(kok, { recursive: true, encoding: 'utf8' }).filter(
      (f) => /\.tsx?$/.test(f) && !f.includes('__tests__'),
    );
    const iceren = (re: RegExp) => dosyalar.filter((f) => re.test(readFileSync(`${kok}/${f}`, 'utf8')));
    expect(dosyalar.length).toBeGreaterThan(10);
    expect(iceren(/import\s*\{[^}]*\bsor\b[^}]*\}\s*from\s*'[^']*yorum\.ts'/)).toEqual([
      '_cekirdek/kural.ts',
    ]);
    expect(iceren(/import\s*\*[^;]*yorum\.ts'/)).toEqual([]);
    expect(iceren(/streamByokText/)).toEqual(['_cekirdek/yorum.ts']);
  });
});

describe('the stored answer', () => {
  it('keeps the answer with its day, and treats anything else as not asked', () => {
    const d = bellek();
    expect(kuralOku(d)).toBeNull();
    for (const cevap of KURAL_CEVAPLARI) {
      expect(kuralYaz({ cevap, tarih: '2026-12-25' }, d)).toBe(true);
      expect(kuralOku(d)).toEqual({ cevap, tarih: '2026-12-25' });
    }
    for (const x of ['{', 'null', '"izin"', '{"cevap":"evet"}', '{"tarih":"2026-12-25"}']) {
      d.setItem('kazu.yz.kural.v1', x);
      expect(kuralOku(d)).toBeNull();
    }
  });

  it('never falls back to an older, looser answer when the browser refuses to store the new one', () => {
    const d = bellek();
    kuralYaz({ cevap: 'izin', tarih: '2026-12-01' }, d);
    const dolu = {
      ...d,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(kuralYaz({ cevap: 'yok', tarih: '2026-12-25' }, dolu)).toBe(false);
    expect(kuralOku(dolu)?.cevap).toBe('yok');
    expect(d.getItem('kazu.yz.kural.v1')).toBeNull();
    expect(kuralYaz({ cevap: 'beyan', tarih: '2026-12-25' }, d)).toBe(true);
    expect(kuralOku(d)?.cevap).toBe('beyan');
  });
});

it('has a fixed list of questions for every step, and hands over no thesis sentence', () => {
  expect(Object.keys(tr.kural.sorular).sort()).toEqual([...GOREV].sort());
  for (const liste of Object.values(tr.kural.sorular)) {
    const s = Object.values(liste);
    expect(s.length).toBeGreaterThanOrEqual(4);
    for (const x of s) expect(x).toContain('?');
  }
});
