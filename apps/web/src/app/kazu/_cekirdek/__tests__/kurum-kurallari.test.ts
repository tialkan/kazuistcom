import tr from '@kazuist/i18n/tr/kazu.json';
import { describe, expect, it } from 'vitest';
import { enstituler, KURALLAR, LISTE } from '../../../../../../../content/kurum/index.ts';
import type { Alan } from '../../../../../../../content/kurum/tipler.ts';
import {
  ASAMA_KURALLARI,
  asamaSiniri,
  eskidi,
  herYariyil,
  haritaKurallari,
  kuralGorunumu,
  kuralGruplari,
  kosulBol,
  sinir,
  ULUSAL,
  type KuralAlani,
  type KurumBilgisi,
} from '../kurum-kurallari.ts';
import {
  ikiyeAyir,
  type PaketDegeri as Deger,
  type PaketHucresi as Hucre,
  type PaketUniversitesi as Universite,
} from '../kurum-paketi.ts';

// The web image is built without `eval` (.dockerignore) while its type check covers this file, so the path is no literal.
const alanlarYolu = new URL('../../../../../../../eval/kurum/alanlar.ts', import.meta.url).href;
const { ALAN_ADLARI, YOK } = (await import(/* @vite-ignore */ alanlarYolu)) as {
  ALAN_ADLARI: readonly Alan[];
  YOK: typeof ULUSAL;
};

/** The rules of the data, with the one that may still be missing there. */
const HEPSI = new Set<KuralAlani>([...ALAN_ADLARI, 'herYariyil']);

/** An invented university: no test here depends on what a real one writes. */
const deger = (p: Partial<Deger>): Deger => ({
  katman: 'universite',
  birimler: null,
  ozet: 'Özet',
  sayi: null,
  birim: null,
  kod: null,
  yok: null,
  uygulanir: null,
  kaynak: 'k',
  madde: '1/1',
  soz: 0,
  ...p,
});
const yariyil = (n: number, p: Partial<Deger> = {}) => deger({ sayi: n, birim: 'yariyil', ...p });
const var_ = (...degerler: Deger[]): Hucre => ({ durum: 'var', degerler });
const bilgi = (h: Hucre, p: Partial<KurumBilgisi> = {}, alan: KuralAlani = 'azamiSure'): KurumBilgisi => ({
  tur: 'devlet',
  enstitu: null,
  u: {
    alanlar: Object.fromEntries(
      [...HEPSI].map((a) => {
        const x = a === alan ? h : ({ durum: 'metinde-yok' } as const);
        return [a, { yl: x, dr: x, drl: x }];
      }),
    ),
  } as unknown as Universite,
  ...p,
});
const eski = { kime: 'Önce kaydolanlar' };
const yeni = { kime: 'Sonra kaydolanlar' };

describe('which rule stands where', () => {
  it('gives every rule a stage or a place among all of them', () => {
    const toplu = (d: 'yl' | 'dr') => kuralGruplari(d).flatMap((g) => g.alanlar);
    // What comes back every semester has a card of its own.
    expect([...toplu('dr'), 'herYariyil'].sort()).toEqual([...HEPSI].sort());
    expect(toplu('yl')).not.toContain('yeterlikSuresi');
    for (const l of Object.values(ASAMA_KURALLARI))
      for (const a of l) {
        expect(ALAN_ADLARI).toContain(a);
        expect(a).not.toBe('herYariyil');
      }
  });
  it('says the long durations first and the publication long before its turn', () => {
    const ilk = haritaKurallari('danisman', {}, 'yl');
    expect(ilk.alanlar).toEqual(expect.arrayContaining(['azamiSure', 'dersSuresi', 'danismanAtama']));
    expect(ilk.erken).toBe(true);
    const son = haritaKurallari('teslim', { dersler: true }, 'yl');
    expect(son.alanlar).toContain('yayinSarti');
    expect(son.alanlar).not.toContain('dersSuresi');
    expect(son.erken).toBe(false);
  });
  it('has a sentence for every national number, and a question for every rule', () => {
    const alanlar: Record<string, { soru: string; ulusal?: string }> = tr.yol.kurum.alan;
    expect(Object.keys(alanlar).sort()).toEqual([...HEPSI].sort());
    for (const a of ALAN_ADLARI) {
      expect(alanlar[a]?.soru, a).toMatch(/\?$/);
      expect(alanlar[a]?.ulusal?.includes('{n}') ?? false, a).toBe(!!ULUSAL[a]);
    }
  });
  it('has the national numbers that were held against the regulation', () => expect(ULUSAL).toEqual(YOK));
});

describe('a rule as the student sees it', () => {
  const g = (h: Hucre, p: Partial<KurumBilgisi> = {}) => kuralGorunumu(bilgi(h, p), 'azamiSure', 'yl');
  it('shows every text where the text parts the students', () => {
    const r = g(var_(yariyil(5, { uygulanir: yeni }), yariyil(6, { uygulanir: eski })));
    expect(r.degerler.map((d) => d.uygulanir?.kime)).toEqual([yeni.kime, eski.kime]);
    expect(r).toMatchObject({ yok: null, ulusal: null, sor: false });
  });
  it('asks the institute about the students the texts leave out', () => {
    const h: Hucre = { durum: 'var', degerler: [yariyil(6)], eksikler: [{ kime: 'A', neden: 'B' }] };
    expect(g(h)).toMatchObject({ sor: true, eksikler: [{ kime: 'A' }] });
  });
  it('never turns a missing text into a missing rule', () => {
    expect(g({ durum: 'metinde-yok' })).toMatchObject({
      yok: { durum: 'metinde-yok' },
      ulusal: [6, '7/1'],
      sor: true,
    });
    for (const durum of ['belirsiz', 'okunmadi'] as const)
      expect(g({ durum, neden: 'Neden' })).toMatchObject({ yok: { durum, neden: 'Neden' }, sor: true });
    expect(kuralGorunumu({ tur: 'vakif', u: null, enstitu: null }, 'azamiSure', 'yl')).toMatchObject({
      yok: { durum: 'okunmamis' },
      ulusal: [6, '7/1'],
      sor: true,
    });
  });
  it('shows the rule of an institute to its students only, and names it to the others', () => {
    const h = var_(yariyil(5, { katman: 'enstitu', birimler: ['E1'] }));
    expect(g(h, { enstitu: 'E1' }).degerler).toHaveLength(1);
    for (const enstitu of [null, 'baska'])
      expect(g(h, { enstitu })).toMatchObject({
        degerler: [],
        yok: { durum: 'baska-enstitu', enstituler: ['E1'] },
        sor: true,
      });
  });
  it('says which institutes have a rule of their own until the student names one', () => {
    const h = var_(yariyil(5), yariyil(4, { katman: 'enstitu', birimler: ['E1'] }));
    expect(g(h)).toMatchObject({ ayri: ['E1'], degerler: [{ sayi: 5 }] });
    expect(g(h, { enstitu: 'baska' }).ayri).toEqual([]);
    expect(g(h, { enstitu: 'E1' })).toMatchObject({ ayri: [], degerler: { length: 2 } });
    // Nothing is calculated from the general number while a stricter one may hold.
    expect(sinir(bilgi(h), 'azamiSure', 'yl', 'yariyil')).toEqual({ t: 'metin' });
    expect(sinir(bilgi(h, { enstitu: 'baska' }), 'azamiSure', 'yl', 'yariyil')).toMatchObject({ n: 5 });
  });
  it('gives no national number where the regulation does not hold by itself', () => {
    for (const tur of ['kktc', 'vakif-myo'] as const) {
      const k: KurumBilgisi = { tur, u: null, enstitu: null };
      expect(kuralGorunumu(k, 'azamiSure', 'yl')).toMatchObject({ ulusal: null, sor: true });
      for (const a of ['danisman', 'dersler', 'savunma', 'oneri'] as const)
        expect(asamaSiniri(k, a, 'dr')).toEqual({ t: 'yok' });
    }
  });
});

describe('what has to be done every semester', () => {
  const k = (h: Hucre) => herYariyil(bilgi(h, {}, 'herYariyil'), 'yl');
  it('is shown where a text says it for this student, and only there', () => {
    expect(k(var_(deger({ ozet: 'Kaydınızı yenileyin.' })))?.degerler).toHaveLength(1);
    expect(k(var_(deger({ birimler: ['E1'] })))).toBeNull();
    expect(k({ durum: 'metinde-yok' })).toBeNull();
    expect(herYariyil({ tur: 'devlet', u: null, enstitu: null }, 'yl')).toBeNull();
    const { u } = bilgi(var_(yariyil(6)));
    const alanlar = { azamiSure: u?.alanlar.azamiSure };
    expect(
      herYariyil({ tur: 'devlet', u: u && ({ ...u, alanlar } as Universite), enstitu: null }, 'yl'),
    ).toBeNull();
  });
});

describe('the conditions seen at first sight', () => {
  const kosullar = ['A', 'B', 'C'];
  it('are those the data put first, on the map and at the question', () => {
    for (const kisa of [true, false]) {
      expect(kosulBol({ kosullar, oncelikli: 2 }, kisa)).toEqual({ acik: ['A', 'B'], kalan: ['C'], son: [] });
      expect(kosulBol({ kosullar, oncelikli: 0 }, kisa)).toEqual({ acik: [], kalan: kosullar, son: [] });
      expect(kosulBol({ kosullar, oncelikli: 5 }, kisa)).toEqual({ acik: kosullar, kalan: [], son: [] });
      expect(kosulBol({}, kisa)).toEqual({ acik: [], kalan: [], son: [] });
    }
  });
  it('are all or none while the data do not say', () => {
    expect(kosulBol({ kosullar }, false)).toEqual({ acik: kosullar, kalan: [], son: [] });
    expect(kosulBol({ kosullar }, true)).toEqual({ acik: [], kalan: kosullar, son: [] });
  });
});

describe('what a limit is calculated from', () => {
  const s = (h: Hucre, p?: Partial<KurumBilgisi>) => sinir(bilgi(h, p), 'azamiSure', 'yl', 'yariyil');
  it('is the number of the university only when it holds for every student', () => {
    expect(s(var_(yariyil(5)))).toEqual({ t: 'universite', n: 5, madde: '1/1' });
    expect(s(var_(yariyil(5, { uygulanir: yeni }), yariyil(5, { uygulanir: eski })))).toMatchObject({ n: 5 });
  });
  it('stays the national one when the university writes the same or nothing', () => {
    expect(s(var_(yariyil(6)))).toMatchObject({ t: 'ulusal', madde: expect.any(String) });
    expect(s({ durum: 'metinde-yok' })).toEqual({ t: 'ulusal' });
    expect(sinir(null, 'azamiSure', 'yl', 'yariyil')).toEqual({ t: 'ulusal' });
  });
  it('is said to be the national one when the text parts the students or gives no such number', () => {
    for (const h of [
      var_(yariyil(5, { uygulanir: yeni }), yariyil(6, { uygulanir: eski })),
      var_(yariyil(5, { uygulanir: yeni })),
      var_(deger({})),
      var_(deger({ sayi: 5, birim: 'ay' })),
      var_(yariyil(5, { kod: 'en-erken' })),
      { durum: 'var', degerler: [yariyil(5)], eksikler: [{ kime: 'A', neden: 'B' }] } satisfies Hucre,
      { durum: 'belirsiz', neden: 'Neden' } satisfies Hucre,
    ])
      expect(s(h)).toEqual({ t: 'metin' });
  });
});

it('a rule older than half a year is said to be old', () => {
  const bugun = new Date('2027-07-15');
  expect(eskidi('2027-02-01', bugun)).toBe(false);
  expect(eskidi('2026-12-30', bugun)).toBe(true);
  expect(eskidi('2026-12', bugun)).toBe(true);
});

it('every cell of the data can be shown at every institute', () => {
  const { paket, sozler } = ikiyeAyir(LISTE, KURALLAR, enstituler);
  for (const u of Object.values(paket.KURALLAR))
    for (const a of ALAN_ADLARI)
      for (const d of ['yl', 'dr', 'drl'] as const) {
        const g = kuralGorunumu({ tur: 'devlet', u, enstitu: null }, a, d);
        expect(g.degerler.length > 0 || g.yok !== null, `${u.id} ${a} ${d}`).toBe(true);
        for (const x of g.degerler) {
          expect(u.kaynaklar.some((k) => k.id === x.kaynak)).toBe(true);
          expect(sozler[x.soz]?.alinti).toBeTruthy();
        }
      }
});
