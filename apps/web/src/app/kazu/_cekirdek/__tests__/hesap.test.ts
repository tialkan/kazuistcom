import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bagi,
  hesaptakiler,
  hesaptanOku,
  imza,
  saklayici,
  yedekAnahtari,
  yerelKopya,
  type Belge,
  type BelgeTuru,
  type HesapDurumu,
} from '../hesap.ts';
import { kayitEkle, kayitlar } from '../yz-kayit.ts';

/** The contract's behaviour in memory (ADR-0042): versions, 409 with nothing written, one journey, 404 for others. */
function sunucu() {
  const belgeler = new Map<string, Belge>();
  const istekler: string[] = [];
  const s = {
    belgeler,
    istekler,
    durum: 0 as number,
    cevrimdisi: false,
    /** The write is done, its answer never arrives. */
    yanitKayip: false,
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
        const b = {
          id: `b${belgeler.size + 1}`,
          kind: g.kind,
          title: g.title,
          body: g.body,
          version: 1,
        } as Belge;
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
      const yeni = { ...eski, title: g.title, body, version: eski.version + 1 } as Belge;
      belgeler.set(eski.id, yeni);
      if (s.yanitKayip) throw new TypeError('network');
      return Response.json({ ...yeni, body: undefined });
    },
  };
  return s;
}
const bellek = () => {
  const m = new Map<string, string>();
  const d = {
    m,
    /** Longest value that still fits; a full storage refuses the long text but takes a short one. */
    sinir: Infinity,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (v.length > d.sinir) throw new Error('QuotaExceededError');
      m.set(k, v);
    },
  };
  return d;
};
const ANAHTAR = 'kazu.test';
const metni = (b: { body: unknown } | undefined) => (b?.body as { metin?: unknown } | undefined)?.metin;

/** Another browser that holds the same entry. */
const ayniKayit = (d: ReturnType<typeof bellek>) => {
  const y = bellek();
  y.setItem(ANAHTAR, d.getItem(ANAHTAR) ?? '');
  return y;
};

/** One browser tab. It opens what the browser holds, like the page does. */
function sekme(
  s: ReturnType<typeof sunucu>,
  depo = bellek(),
  ilk = 'bir',
  tur: BelgeTuru = 'taslak',
  acilabilir?: (i: { body: unknown }) => boolean,
) {
  const yerel = yerelKopya(ANAHTAR, depo);
  const t = {
    depo,
    yerel,
    metin: String(yerel.oku()?.metin ?? ilk),
    duyulan: [] as HesapDurumu[],
    get son() {
      return t.duyulan.at(-1)?.t;
    },
    k: null as unknown as ReturnType<typeof saklayici>,
    yaz(m: string) {
      t.metin = m;
      yerel.yaz({ metin: m });
      t.k.degisti();
    },
    /** What the student sees after closing this tab and coming back. */
    async yenidenAc() {
      t.k.kapat();
      const y = sekme(s, depo, '', tur);
      await y.k.ac();
      return y;
    },
  };
  t.k = saklayici({
    tur,
    yerel,
    govde: () => ({ metin: t.metin }),
    icerik: () => ({ title: 'Ad', body: { tur: 'tez', govde: { type: 'doc' }, metin: t.metin } }),
    ...(acilabilir ? { acilabilir } : {}),
    uygula: (i, bag) => {
      const metin = String(i.body.metin);
      if (!yerel.yaz({ metin }, bag)) return false;
      t.metin = metin;
      return true;
    },
    durum: (d) => t.duyulan.push(d),
    getir: s.getir,
    depo,
  });
  return t;
}
const tek = (s: ReturnType<typeof sunucu>) => [...s.belgeler.values()][0];
const hesapta = (s: ReturnType<typeof sunucu>) => metni(tek(s));
/** Another device saved. */
const baskaCihaz = (s: ReturnType<typeof sunucu>, metin: string) => {
  const b = tek(s);
  if (b) s.belgeler.set(b.id, { ...b, version: b.version + 1, body: { ...b.body, metin } } as Belge);
};
const sure = (ms = 5_000) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('account copy of a document', () => {
  it('sends nothing until the student asks, then follows the browser copy', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.ac();
    a.yaz('iki');
    await sure(60_000);
    expect(s.istekler).toEqual([]);
    expect(a.son).toBe('kapali');

    await a.k.basla();
    expect(tek(s)?.version).toBe(1);
    a.yaz('üç');
    a.yaz('dört');
    await sure();
    expect(hesapta(s)).toBe('dört');
    expect(a.son).toBe('kaydedildi');
    expect(s.istekler).toEqual(['POST', 'PUT']);
  });

  it('the next visit sends what was not sent, and takes over what another device wrote', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    a.yaz('kapanırken yazılan');
    const a2 = await a.yenidenAc();
    expect(hesapta(s)).toBe('kapanırken yazılan');

    baskaCihaz(s, 'öbür cihaz');
    const a3 = await a2.yenidenAc();
    expect(a3.metin).toBe('öbür cihaz');
    expect(a3.son).toBe('kaydedildi');
    expect(tek(s)?.version).toBe(3);
  });

  it('two devices: the second save overwrites nothing and asks; both texts can be reached afterwards', async () => {
    const s = sunucu();
    const a = sekme(s);
    a.yaz('bir');
    await a.k.basla();
    const b = sekme(s, ayniKayit(a.depo));
    a.yaz('A sekmesi');
    await sure();
    b.yaz('B sekmesi');
    await sure();
    expect(b.son).toBe('cakisma');
    b.yaz('B yazmaya devam');
    await sure(60_000);
    expect(hesapta(s)).toBe('A sekmesi');

    await b.k.buradakiniKoru();
    expect(hesapta(s)).toBe('B yazmaya devam');
    expect(b.duyulan.at(-1)).toEqual({ t: 'kaydedildi', yedek: true });
    b.k.yedegeDon();
    await sure();
    expect(b.metin).toBe('A sekmesi');
    expect(hesapta(s)).toBe('A sekmesi');
    b.k.yedegeDon();
    await sure();
    expect(hesapta(s)).toBe('B yazmaya devam');
  });

  it('leaving the page with the question open does not answer it', async () => {
    const s = sunucu();
    const a = sekme(s);
    a.yaz('bir');
    await a.k.basla();
    const b = sekme(s, ayniKayit(a.depo));
    a.yaz('A sekmesi');
    await sure();
    b.yaz('B sekmesi');
    await sure();
    const b2 = await b.yenidenAc();
    await sure(60_000);
    expect(b2.metin).toBe('B sekmesi');
    expect(b2.son).toBe('cakisma');
    expect(hesapta(s)).toBe('A sekmesi');
  });

  it('a tab that fell behind stores nothing over the newer copy, and the account agrees with that copy', async () => {
    const s = sunucu();
    const a = sekme(s);
    a.yaz('bir');
    await a.k.basla();
    const b = sekme(s, a.depo);
    a.yaz('A sekmesi');
    b.yaz('B sekmesi');
    expect(b.yerel.eski).toBe(true);
    b.k.kapat();
    await a.k.simdi();
    const c = await a.yenidenAc();
    await sure(60_000);
    expect(c.metin).toBe('A sekmesi');
    expect(c.son).toBe('kaydedildi');
    expect(hesapta(s)).toBe('A sekmesi');
  });

  it('with a full browser storage the old browser copy never goes over the newer account copy', async () => {
    const s = sunucu();
    const a = sekme(s);
    a.yaz('eski metin');
    await a.k.basla();
    a.depo.sinir = (a.depo.m.get(ANAHTAR)?.length ?? 0) + 2;
    a.yaz('eski metin ve sığmayan uzun bir ek');
    await sure();
    expect(hesapta(s)).toBe('eski metin ve sığmayan uzun bir ek');
    a.depo.sinir = Infinity;
    const a2 = await a.yenidenAc();
    await sure(60_000);
    expect(hesapta(s)).toBe('eski metin ve sığmayan uzun bir ek');
    expect(a2.metin).toBe('eski metin ve sığmayan uzun bir ek');
  });

  it('a newer account copy that does not fit here is not half opened', async () => {
    const s = sunucu();
    const a = sekme(s);
    a.yaz('kısa');
    await a.k.basla();
    baskaCihaz(s, 'x'.repeat(500));
    a.depo.sinir = 200;
    const a2 = await a.yenidenAc();
    expect(a2.metin).toBe('kısa');
    expect(a2.duyulan.at(-1)).toMatchObject({ t: 'cakisma', yedeksiz: true });
    a2.yaz('kısa ek');
    const a3 = await a2.yenidenAc();
    await sure(60_000);
    expect(a3.son).toBe('cakisma');
    expect(hesapta(s)).toBe('x'.repeat(500));
  });

  it('without room for the other text it warns first and goes on only when asked again', async () => {
    const s = sunucu();
    const a = sekme(s);
    a.yaz('kısa');
    await a.k.basla();
    baskaCihaz(s, 'x'.repeat(500));
    a.yaz('benimki');
    await sure();
    a.depo.sinir = 200;
    await a.k.buradakiniKoru();
    expect(a.duyulan.at(-1)).toMatchObject({ t: 'cakisma', yedeksiz: true });
    expect(hesapta(s)).toBe('x'.repeat(500));
    await a.k.buradakiniKoru();
    expect(hesapta(s)).toBe('benimki');
    expect(a.duyulan.at(-1)).toEqual({ t: 'kaydedildi', yedek: false });
  });

  it('a save whose answer was lost is recognised, not shown as a conflict', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    s.yanitKayip = true;
    a.yaz('gitti ama yanıt gelmedi');
    await sure();
    expect(a.son).toBe('hata');
    s.yanitKayip = false;
    await sure(30_000);
    expect(a.duyulan.map((d) => d.t)).not.toContain('cakisma');
    expect(a.son).toBe('kaydedildi');
    expect(tek(s)?.version).toBe(2);
  });

  it('offline: says so, keeps trying, and stops when the page is gone', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    s.cevrimdisi = true;
    a.yaz('trende');
    await sure();
    expect(a.son).toBe('hata');
    s.cevrimdisi = false;
    await sure(30_000);
    expect(a.son).toBe('kaydedildi');
    expect(hesapta(s)).toBe('trende');
    a.yaz('son');
    a.k.kapat();
    const n = s.istekler.length;
    await sure(60_000);
    expect(s.istekler).toHaveLength(n);
  });

  it('what is typed while a save is on its way is sent next', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    a.yaz('ilk');
    const g = a.k.simdi();
    a.metin = 'ilk ve devamı';
    await g;
    expect(hesapta(s)).toBe('ilk');
    await sure();
    expect(hesapta(s)).toBe('ilk ve devamı');
  });

  it('a second journey is compared with the one in the account, also after leaving without an answer', async () => {
    const s = sunucu();
    await sekme(s, bellek(), 'eski cihaz', 'yolculuk').k.basla();
    const b = sekme(s, bellek(), '', 'yolculuk');
    b.yaz('yeni cihaz');
    await b.k.basla();
    expect(b.son).toBe('cakisma');
    const b2 = await b.yenidenAc();
    b2.yaz('yeni cihaz, devam');
    await sure(60_000);
    expect(hesapta(s)).toBe('eski cihaz');
    expect(b2.son).toBe('kapali');
    await b2.k.basla();
    b2.k.hesaptakiniAc();
    expect(b2.metin).toBe('eski cihaz');
    expect(b2.depo.m.get(yedekAnahtari('yolculuk'))).toContain('yeni cihaz, devam');
    expect(s.belgeler.size).toBe(1);
  });

  it('deleted elsewhere or another account: stops, and stores a new copy only when asked', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    s.belgeler.clear();
    a.yaz('x');
    await sure();
    expect(a.son).toBe('yok');
    a.yaz('y');
    await sure(60_000);
    expect(s.belgeler.size).toBe(0);
    await a.k.basla();
    expect(hesapta(s)).toBe('y');
  });

  it('delete removes the account copy, keeps the browser copy and stays off', async () => {
    const s = sunucu();
    const a = sekme(s);
    a.yaz('bir');
    await a.k.basla();
    await a.k.sil();
    expect(s.belgeler.size).toBe(0);
    expect(a.son).toBe('kapali');
    const a2 = await a.yenidenAc();
    expect(a2.metin).toBe('bir');
    a2.yaz('z');
    await sure(60_000);
    expect(s.belgeler.size).toBe(0);
  });

  it('a new draft in the browser never writes over the old account draft', async () => {
    const s = sunucu();
    const a = sekme(s);
    a.yaz('bir');
    await a.k.basla();
    a.yerel.yeni();
    a.yaz('yeni taslak');
    await sure(60_000);
    const a2 = await a.yenidenAc();
    a2.yaz('yeni taslak 2');
    await sure(60_000);
    expect(hesapta(s)).toBe('bir');
  });

  it('joins the AI usage lists of both devices without calling it a conflict', async () => {
    const s = sunucu();
    const a = sekme(s);
    kayitEkle({ tarih: '2026-12-20', adim: 'konu', model: 'm' }, a.depo);
    a.yaz('bir');
    await a.k.basla();
    const depo = bellek();
    kayitEkle({ tarih: '2026-12-21', adim: 'oneri', model: 'm' }, depo);
    const r = await hesaptanOku('b1', s.getir, depo);
    if (!r.ok) throw new Error('not read');
    expect(kayitlar(depo).map((k) => k.adim)).toEqual(['konu', 'oneri']);
    const b = sekme(s, depo);
    b.yerel.yaz({ metin: 'bir' }, bagi(r.belge));
    await b.k.ac();
    expect(b.son).toBe('kaydedildi');
    b.yaz('iki');
    await sure();
    await a.yenidenAc();
    expect(kayitlar(a.depo).map((k) => k.adim)).toEqual(['konu', 'oneri']);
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

  it('a refused save is not repeated by itself; a server fault is', async () => {
    const s = sunucu();
    const a = sekme(s);
    await a.k.basla();
    a.yaz('x');
    s.durum = 400;
    await sure(60_000);
    expect(s.istekler).toEqual(['POST', 'PUT']);
    a.yaz('y');
    s.durum = 503;
    await sure(40_000);
    expect(s.istekler).toEqual(['POST', 'PUT', 'PUT', 'PUT']);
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

describe('an account copy this page cannot open', () => {
  it('is not taken and not written over', async () => {
    const s = sunucu();
    const a = sekme(s, bellek(), 'bir', 'taslak', (i) => metni(i) !== 'yabancı');
    await a.k.basla();
    baskaCihaz(s, 'yabancı');
    a.yaz('buradaki');
    await sure();
    expect(a.duyulan.at(-1)).toMatchObject({ t: 'cakisma', yabanci: true });
    await a.k.buradakiniKoru();
    await a.k.hesaptakiniAc();
    await sure(60_000);
    expect(hesapta(s)).toBe('yabancı');
    expect(a.metin).toBe('buradaki');
    expect(s.istekler.filter((m) => m === 'PUT')).toHaveLength(1); // the refused one
  });
});

describe('block ids (a draft saved before they existed)', () => {
  const p = (text: string, id?: string) => ({
    type: 'paragraph',
    ...(id ? { attrs: { id } } : {}),
    content: [{ type: 'text', text }],
  });
  const belge = (...content: object[]) => ({ type: 'doc', content });
  const icerik = (govde: object) => ({ title: 'Ad', body: { tur: 'tez', govde } });
  const ESKI = belge({ type: 'heading', attrs: { level: 2 } }, p('metin'));

  /** A device that keeps the whole draft, as the writing desk does. */
  function cihaz(s: ReturnType<typeof sunucu>, depo = bellek()) {
    const yerel = yerelKopya(ANAHTAR, depo);
    const c = {
      depo,
      govde: (yerel.oku()?.govde ?? ESKI) as object,
      duyulan: [] as HesapDurumu['t'][],
      k: null as unknown as ReturnType<typeof saklayici>,
      yaz(govde: object) {
        c.govde = govde;
        yerel.yaz({ govde });
        c.k.degisti();
      },
    };
    c.k = saklayici({
      tur: 'taslak',
      yerel,
      govde: () => ({ govde: c.govde }),
      icerik: () => icerik(c.govde),
      uygula: (i, bag) => {
        if (!yerel.yaz({ govde: i.body.govde as object }, bag)) return false;
        c.govde = i.body.govde as object;
        return true;
      },
      durum: (d) => c.duyulan.push(d.t),
      getir: s.getir,
      depo,
    });
    return c;
  }
  /** Opening on the new desk: every block gets an id (here a different one on each device, the worst case). */
  const kimlikli = (ek: string, metin = 'metin') =>
    belge({ type: 'heading', attrs: { level: 2, id: `h${ek}` } }, p(metin, `p${ek}`));

  it('does not count ids: the same text is the same text', () => {
    expect(imza(icerik(kimlikli('a')))).toBe(imza(icerik(ESKI)));
    expect(imza(icerik(belge(p('metin', 'x'))))).toBe(imza(icerik(belge(p('metin')))));
    expect(imza(icerik(belge(p('başka', 'x'))))).not.toBe(imza(icerik(belge(p('metin', 'x')))));
    // the level of a heading and the text of a footnote still count
    expect(imza(icerik(belge({ type: 'heading', attrs: { level: 3, id: 'x' } })))).not.toBe(
      imza(icerik(belge({ type: 'heading', attrs: { level: 2, id: 'x' } }))),
    );
  });

  it('two devices open the old draft, one then writes: no question on either', async () => {
    const s = sunucu();
    const bir = cihaz(s);
    bir.yaz(ESKI);
    await bir.k.basla();
    // the second device holds the same account version
    const depoIki = bellek();
    depoIki.m.set(ANAHTAR, bir.depo.getItem(ANAHTAR) ?? '');
    const b = cihaz(s, depoIki);

    bir.yaz(kimlikli('a'));
    b.yaz(kimlikli('b'));
    await bir.k.ac();
    await b.k.ac();
    await sure();
    expect(s.istekler.filter((m) => m === 'PUT')).toEqual([]);

    bir.yaz(kimlikli('a', 'yeni metin'));
    await sure();
    await b.k.ac();
    expect([...bir.duyulan, ...b.duyulan]).not.toContain('cakisma');
    // the second device took the newer text, with the first device's ids
    expect(b.govde).toEqual(kimlikli('a', 'yeni metin'));
  });

  it('a device left on an older version with only new ids takes the newer account copy', async () => {
    const s = sunucu();
    const bir = cihaz(s);
    bir.yaz(ESKI);
    await bir.k.basla();
    const depoIki = bellek();
    depoIki.m.set(ANAHTAR, bir.depo.getItem(ANAHTAR) ?? '');
    bir.yaz(belge({ type: 'heading', attrs: { level: 2 } }, p('sonradan yazılan')));
    await sure();

    const b = cihaz(s, depoIki);
    b.yaz(kimlikli('b'));
    await b.k.ac();
    expect(b.duyulan).not.toContain('cakisma');
    expect(JSON.stringify(b.govde)).toContain('sonradan yazılan');
  });
});

describe('a journey open in two tabs', () => {
  const ac = (depo = bellek()) => {
    const y = yerelKopya(ANAHTAR, depo);
    y.oku();
    return y;
  };
  const ham = (d: ReturnType<typeof bellek>) => d.getItem(ANAHTAR) ?? '';

  it('writes only over the entry it last saw, and again once it has read the newer one', () => {
    const depo = bellek();
    const a = ac(depo);
    expect(a.yaz({ metin: 'bir' })).toBe(true);
    const b = ac(depo);
    expect(b.yaz({ metin: 'iki' })).toBe(true);
    expect(a.yaz({ metin: 'geride' })).toBe(false);
    expect(a.eski).toBe(true);
    expect(ham(depo)).toContain('iki');
    // Once behind, a page never writes by luck.
    b.yaz({ metin: 'bir' });
    expect(a.yaz({ metin: 'geride' })).toBe(false);
    expect(a.oku()).toEqual({ metin: 'bir' });
    expect(a.yaz({ metin: 'güncel' })).toBe(true);
  });

  it('a page that never read the entry does not write over one that is there', () => {
    const depo = bellek();
    ac(depo).yaz({ metin: 'kurulan' });
    const form = yerelKopya(ANAHTAR, depo);
    expect(form.yaz({ metin: 'boş' })).toBe(false);
    expect(ham(depo)).toContain('kurulan');
  });

  it('follows a tab that went on from the same text, several writes at once included', () => {
    const depo = bellek();
    const a = ac(depo);
    a.yaz({ metin: 'bir' });
    const b = ac(depo);
    const adimlar = ['iki', 'üç'].map((metin) => {
      const once = ham(depo);
      b.yaz({ metin }, { id: 'x', surum: 2, imza: metin });
      return [once, ham(depo)] as const;
    });
    for (const [once, simdi] of adimlar) expect(a.baskaYazdi(once, simdi, true)).toBe('alindi');
    expect(a.bag?.imza).toBe('üç');
    expect(a.yaz({ metin: 'dört' })).toBe(true);
    // The mark is not part of the journey.
    expect(ac(depo).oku()).toEqual({ metin: 'dört' });
  });

  it('news of an entry it has already read changes nothing', () => {
    const depo = bellek();
    const b = ac(depo);
    b.yaz({ metin: 'bir' });
    const once = ham(depo);
    b.yaz({ metin: 'iki' });
    const ara = ham(depo);
    b.yaz({ metin: 'üç' });
    const a = ac(depo);
    expect(a.baskaYazdi(once, ara, true)).toBe('biliniyor');
    expect(a.baskaYazdi(ara, ham(depo), true)).toBe('biliniyor');
    expect(a.yaz({ metin: 'dört' })).toBe(true);
  });

  it('two tabs that write at the same moment: the one written over learns that its text was not seen', () => {
    const depo = bellek();
    const b = ac(depo);
    b.yaz({ metin: 'ortak' });
    const ortak = ham(depo);
    // `a` lives in another process, whose view of the storage is a moment old.
    const uzak = bellek();
    uzak.setItem(ANAHTAR, ortak);
    const a = ac(uzak);
    b.yaz({ metin: 'B yazdı' });
    const once = ham(depo);
    a.yaz({ metin: 'A yazdı' });
    depo.setItem(ANAHTAR, ham(uzak));
    expect(b.baskaYazdi(once, ham(depo), true)).toBe('geride');
    expect(b.yaz({ metin: 'B sürüyor' })).toBe(false);
  });

  it('is behind when the other tab had not seen its text, or wrote what this page cannot open', () => {
    const benim = JSON.stringify({ metin: 'benim' });
    const oteki = JSON.stringify({ metin: 'öteki' });
    for (const [once, acilir, ne] of [
      // A tab of an older version leaves no mark.
      [benim, true, 'alindi'],
      [JSON.stringify({ metin: 'daha eski' }), true, 'geride'],
      [null, true, 'geride'],
      [benim, false, 'geride'],
    ] as const) {
      const depo = bellek();
      depo.setItem(ANAHTAR, benim);
      const a = ac(depo);
      depo.setItem(ANAHTAR, oteki);
      expect(a.baskaYazdi(once, oteki, acilir)).toBe(ne);
      expect(a.eski).toBe(ne === 'geride');
    }
  });

  it('does not follow while it holds text that could not be stored', () => {
    const depo = bellek();
    const a = ac(depo);
    a.yaz({ metin: 'bir' });
    const once = ham(depo);
    const { setItem } = depo;
    depo.setItem = () => {
      throw new Error('full');
    };
    expect(a.yaz({ metin: 'sığmayan' })).toBe(false);
    expect(a.eski).toBe(false);
    depo.setItem = setItem;
    ac(depo).yaz({ metin: 'öteki' });
    expect(a.baskaYazdi(once, ham(depo), true)).toBe('geride');
  });
});
