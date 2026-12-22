import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bagiKopar,
  hesaptakiler,
  hesaptanAc,
  imza,
  saklayici,
  yedekAnahtari,
  type Belge,
  type BelgeTuru,
  type HesapDurumu,
  type Icerik,
} from '../hesap.ts';

/** The contract's behaviour in memory (ADR-0042): versions, 409 with nothing written, one journey, 404 for others. */
function sunucu() {
  const belgeler = new Map<string, Belge>();
  const istekler: string[] = [];
  const s = {
    belgeler,
    istekler,
    durum: 0 as number,
    cevrimdisi: false,
    getir: async (yol: string, init: RequestInit = {}): Promise<Response> => {
      const m = init.method ?? 'GET';
      istekler.push(m);
      await Promise.resolve();
      if (s.cevrimdisi) throw new TypeError('Failed to fetch');
      if (s.durum) return Response.json({ code: 'x', message: 'Sınır.' }, { status: s.durum });
      const id = yol.split('/')[4];
      const g = init.body ? (JSON.parse(String(init.body)) as Belge & { baseVersion: number }) : null;
      const eski = id ? belgeler.get(id) : undefined;
      if (id && !eski) return Response.json({ code: 'not_found', message: '' }, { status: 404 });
      if (m === 'POST' && g) {
        if (g.kind === 'yolculuk' && [...belgeler.values()].some((b) => b.kind === 'yolculuk'))
          return Response.json({ code: 'conflict', message: 'Var.' }, { status: 409 });
        const b: Belge = {
          id: `b${belgeler.size + 1}`,
          kind: g.kind,
          title: g.title,
          body: g.body,
          version: 1,
          updatedAt: '',
        };
        belgeler.set(b.id, b);
        return Response.json({ ...b, body: undefined }, { status: 201 });
      }
      if (!eski) return Response.json([...belgeler.values()].map((b) => ({ ...b, body: undefined })));
      if (m === 'GET') return Response.json(eski);
      if (m === 'DELETE') {
        belgeler.delete(eski.id);
        return new Response(null, { status: 204 });
      }
      if (!g || g.baseVersion !== eski.version)
        return Response.json(
          { code: 'conflict', message: '', currentVersion: eski.version },
          { status: 409 },
        );
      // jsonb does not keep the key order
      const body = Object.fromEntries(Object.entries(g.body).reverse());
      const yeni = { ...eski, title: g.title, body, version: eski.version + 1 };
      belgeler.set(eski.id, yeni);
      return Response.json({ ...yeni, body: undefined });
    },
  };
  return s;
}
const bellek = () => {
  const m = new Map<string, string>();
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

/** One browser tab: its text, its storage and what the page was told. */
function sekme(s: ReturnType<typeof sunucu>, depo = bellek(), metin = 'bir', tur: BelgeTuru = 'taslak') {
  const t = {
    depo,
    metin,
    duyulan: [] as HesapDurumu[],
    get son() {
      return t.duyulan.at(-1)?.t;
    },
    k: null as unknown as ReturnType<typeof saklayici>,
    yaz(m: string) {
      t.metin = m;
      t.k.degisti();
    },
  };
  const icerik = (): Icerik => ({
    title: 'Ad',
    body: { tur: 'tez', govde: { type: 'doc' }, metin: t.metin },
  });
  t.k = saklayici({
    tur,
    icerik,
    uygula: (b) => void (t.metin = String(b.body.metin)),
    durum: (d) => t.duyulan.push(d),
    getir: s.getir,
    depo,
  });
  return t;
}
const tek = (s: ReturnType<typeof sunucu>) => [...s.belgeler.values()][0];

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('account copy of a document', () => {
  it('sends nothing until the student asks, then follows the browser copy', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.ac();
    a.yaz('iki');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(s.istekler).toEqual([]);
    expect(a.son).toBe('kapali');

    await a.k.basla();
    expect(tek(s)).toMatchObject({ version: 1, body: { metin: 'iki' } });
    a.yaz('üç');
    a.yaz('dört');
    await vi.advanceTimersByTimeAsync(5_000);
    expect(tek(s)).toMatchObject({ version: 2, body: { metin: 'dört' } });
    expect(a.son).toBe('kaydedildi');
    expect(s.istekler).toEqual(['POST', 'PUT']);
  });

  it('a second visit sends what was not sent, and takes over what another device wrote', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    a.metin = 'kapanırken yazılan';
    a.k.kapat();
    const a2 = sekme(s, a.depo, 'kapanırken yazılan');
    await a2.k.ac();
    expect(tek(s)).toMatchObject({ version: 2, body: { metin: 'kapanırken yazılan' } });

    const b = sekme(s);
    const acilan = await hesaptanAc('taslak', 'b1', s.getir, b.depo);
    expect(acilan).toMatchObject({ ok: true, belge: { body: { metin: 'kapanırken yazılan' } } });
    const b2 = sekme(s, b.depo, 'kapanırken yazılan');
    await b2.k.ac();
    b2.yaz('öbür cihaz');
    await vi.advanceTimersByTimeAsync(5_000);

    const a3 = sekme(s, a.depo, 'kapanırken yazılan');
    await a3.k.ac();
    expect(a3.metin).toBe('öbür cihaz');
    expect(a3.son).toBe('kaydedildi');
  });

  it('two tabs: the second save overwrites nothing and asks', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    const b = sekme(s, a.depo, 'bir');
    a.yaz('A sekmesi');
    await vi.advanceTimersByTimeAsync(5_000);
    b.yaz('B sekmesi');
    await vi.advanceTimersByTimeAsync(5_000);
    expect(b.son).toBe('cakisma');
    expect(tek(s)?.body.metin).toBe('A sekmesi');
    b.yaz('B yazmaya devam');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(tek(s)?.body.metin).toBe('A sekmesi');

    await b.k.buradakiniKoru();
    expect(tek(s)?.body.metin).toBe('B yazmaya devam');
    expect(b.son).toBe('kaydedildi');

    a.yaz('A yeniden');
    await vi.advanceTimersByTimeAsync(5_000);
    expect(a.son).toBe('cakisma');
    a.k.hesaptakiniAc();
    expect(a.metin).toBe('B yazmaya devam');
    expect(a.depo.m.get(yedekAnahtari('taslak'))).toContain('A yeniden');
  });

  it('without room for a backup the browser copy is not replaced', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    const b = tek(s);
    if (b) s.belgeler.set(b.id, { ...b, version: 5, body: { metin: 'başka' } });
    a.yaz('benimki');
    await vi.advanceTimersByTimeAsync(5_000);
    a.depo.setItem = () => {
      throw new Error('quota');
    };
    a.k.hesaptakiniAc();
    expect(a.metin).toBe('benimki');
    expect(a.duyulan.at(-1)).toMatchObject({ t: 'cakisma', yedeksiz: true });
  });

  it('a save whose answer was lost is recognised, not shown as a conflict', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    a.metin = 'gitti ama yanıt gelmedi';
    await s.getir('/api/v1/kazu-documents/b1', {
      method: 'PUT',
      body: JSON.stringify({
        kind: 'taslak',
        baseVersion: 1,
        title: 'Ad',
        body: { tur: 'tez', govde: { type: 'doc' }, metin: a.metin },
      }),
    });
    a.k.degisti();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(a.son).toBe('kaydedildi');
    expect(tek(s)?.version).toBe(2);
  });

  it('offline: says so, keeps trying, and stops when the page is gone', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    s.cevrimdisi = true;
    a.yaz('trende');
    await vi.advanceTimersByTimeAsync(5_000);
    expect(a.son).toBe('hata');
    s.cevrimdisi = false;
    await vi.advanceTimersByTimeAsync(30_000);
    expect(a.son).toBe('kaydedildi');
    expect(tek(s)?.body.metin).toBe('trende');
    a.yaz('son');
    a.k.kapat();
    const n = s.istekler.length;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(s.istekler).toHaveLength(n);
  });

  it('a second journey is compared with the one in the account instead of replacing it', async () => {
    const s = sunucu();
    await sekme(s, bellek(), 'eski cihaz', 'yolculuk').k.basla();
    const b = sekme(s, bellek(), 'yeni cihaz', 'yolculuk');
    await b.k.basla();
    expect(b.son).toBe('cakisma');
    b.k.hesaptakiniAc();
    expect(b.metin).toBe('eski cihaz');
    expect(s.belgeler.size).toBe(1);
  });

  it('deleted elsewhere or another account: stops, and stores a new copy only when asked', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    s.belgeler.clear();
    a.yaz('x');
    await vi.advanceTimersByTimeAsync(5_000);
    expect(a.son).toBe('yok');
    a.yaz('y');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(s.belgeler.size).toBe(0);
    await a.k.basla();
    expect(tek(s)?.body.metin).toBe('y');
  });

  it('delete removes the account copy and keeps the browser copy', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    await a.k.sil();
    expect(s.belgeler.size).toBe(0);
    expect(a.metin).toBe('bir');
    expect(a.son).toBe('kapali');
    a.yaz('z');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(s.belgeler.size).toBe(0);
  });

  it('a new draft in the browser never writes over the old account draft', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    a.k.kapat();
    bagiKopar('taslak', a.depo);
    const yeni = sekme(s, a.depo, 'yeni taslak');
    await yeni.k.ac();
    yeni.yaz('yeni taslak 2');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(tek(s)?.body.metin).toBe('bir');
  });

  it.each([
    [401, 'oturum'],
    [413, 'buyuk'],
    [409, 'sinir'],
    [500, 'hata'],
  ])('status %i on the first save becomes %s', async (durum, t) => {
    const s = sunucu();
    s.durum = durum;
    const a = sekme(s);
    await a.k.basla();
    expect(a.son).toBe(t);
    expect(await hesaptakiler('taslak', s.getir)).toMatchObject({ ok: false });
  });
});

it('the fingerprint ignores key order and the characters PostgreSQL cannot keep', () => {
  const a = imza({ title: 't', body: { a: 1, b: { c: 'x\u0000y', d: undefined } } });
  expect(imza({ title: 't', body: { b: { c: 'xy' }, a: 1 } })).toBe(a);
  expect(imza({ title: 't', body: { b: { c: 'xz' }, a: 1 } })).not.toBe(a);
  expect(imza({ title: '', body: { a: '\uD800' } })).toBe(imza({ title: '', body: { a: '\uFFFD' } }));
  expect(imza({ title: '', body: { a: '\u{1F600}' } })).not.toBe(
    imza({ title: '', body: { a: '\uFFFD\uFFFD' } }),
  );
});
