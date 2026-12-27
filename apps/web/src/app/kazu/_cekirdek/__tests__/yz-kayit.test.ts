import { describe, expect, it } from 'vitest';
import {
  EN_COK_KAYIT,
  izinOku,
  izinYaz,
  kayitDolu,
  kayitEkle,
  kayitlar,
  kayitlariBirlestir,
  kullanimOzeti,
  kuralOku,
  type YzKaydi,
} from '../yz-kayit.ts';

const bellek = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

it('keeps consent, and treats a damaged record as no consent', () => {
  const d = bellek();
  expect(izinOku(d)).toBeNull();
  expect(izinYaz({ gonderim: '2026-12-23', ucretsiz: false }, d)).toBe(true);
  expect(izinOku(d)).toEqual({ gonderim: '2026-12-23', ucretsiz: false });
  d.setItem('kazu.yz.izin.v1', '{"gonderim":true}');
  expect(izinOku(d)).toBeNull();
  d.setItem('kazu.yz.izin.v1', '{');
  expect(izinOku(d)).toBeNull();
});

it('summarises use by step for the declaration', () => {
  const d = bellek();
  kayitEkle({ tarih: '2026-12-20', adim: 'konu', model: 'a/x' }, d);
  kayitEkle({ tarih: '2026-12-22', adim: 'konu', model: 'a/y' }, d);
  kayitEkle({ tarih: '2026-12-23', adim: 'oneri', model: 'a/x' }, d);
  expect(kullanimOzeti(kayitlar(d))).toEqual([
    { adim: 'konu', sayi: 2, ilk: '2026-12-20', son: '2026-12-22', modeller: ['a/x', 'a/y'] },
    { adim: 'oneri', sayi: 1, ilk: '2026-12-23', son: '2026-12-23', modeller: ['a/x'] },
  ]);
});

it('says when the browser refuses storage', () => {
  const dolu = {
    getItem: () => null,
    setItem: () => {
      throw new Error('quota');
    },
  };
  expect(kayitEkle({ tarih: '2026-12-23', adim: 'konu', model: 'a/x' }, dolu)).toBe(false);
  expect(izinYaz({ gonderim: '2026-12-23', ucretsiz: false }, null)).toBe(false);
});

it('joins the list of another device once', () => {
  const a = bellek();
  const b = bellek();
  kayitEkle({ tarih: '2026-12-22', adim: 'konu', model: 'a/x' }, a);
  kayitEkle({ tarih: '2026-12-20', adim: 'oneri', model: 'a/x' }, b);
  kayitlariBirlestir(kayitlar(b), a);
  kayitlariBirlestir(kayitlar(b), a);
  kayitlariBirlestir([{ no: 'x', tarih: '2026-12-21', adim: 'bilinmeyen', model: 'm' }, null], a);
  expect(kayitlar(a).map((k) => k.adim)).toEqual(['oneri', 'konu']);
});

describe('a text that was sent and an answer that came', () => {
  const k: YzKaydi = { no: '1', tarih: '2026-12-20', adim: 'konu', model: 'a/x', durum: 'gonderildi' };

  it('the answer closes the entry of its own request', () => {
    const d = bellek();
    kayitEkle(k, d);
    kayitEkle({ ...k, no: '2' }, d);
    expect(kullanimOzeti(kayitlar(d))).toMatchObject([{ sayi: 2, cevapsiz: 2 }]);
    kayitEkle({ ...k, durum: 'cevap' }, d);
    expect(kayitlar(d)).toHaveLength(2);
    expect(kullanimOzeti(kayitlar(d))).toMatchObject([{ sayi: 2, cevapsiz: 1 }]);
  });

  it('an answer whose request could not be stored is still recorded', () => {
    const d = bellek();
    kayitEkle({ ...k, durum: 'cevap' }, d);
    expect(kayitlar(d)).toEqual([{ ...k, durum: 'cevap' }]);
  });

  it('entries from before the two states were written with the answer and stay answered', () => {
    const d = bellek();
    d.setItem('kazu.yz.kayit.v1', '[{"no":"1","tarih":"2026-12-20","adim":"konu","model":"a/x"}]');
    expect(kullanimOzeti(kayitlar(d))).toEqual([
      { adim: 'konu', sayi: 1, ilk: '2026-12-20', son: '2026-12-20', modeller: ['a/x'] },
    ]);
  });

  it('an answer that came on one device closes the entry on the other, and is never opened again', () => {
    const a = bellek();
    kayitEkle(k, a);
    expect(kayitlariBirlestir([{ ...k, durum: 'cevap' }], a)).toBe(true);
    expect(kayitlar(a)).toEqual([{ ...k, durum: 'cevap' }]);
    kayitlariBirlestir([k], a);
    expect(kayitlar(a)).toEqual([{ ...k, durum: 'cevap' }]);
  });
});

describe('a list that came from a file', () => {
  const k: YzKaydi = { no: 'g', tarih: '2026-12-01', adim: 'konu', model: 'a/x', durum: 'gonderildi' };
  const gelen = (n: number, p: Partial<YzKaydi> = {}) =>
    Array.from({ length: n }, (_, i) => ({ ...k, no: `s${i}`, tarih: '2027-01-01', ...p }));

  it('pushes nothing out that this browser logged, and says that the record is full', () => {
    const d = bellek();
    kayitEkle(k, d);
    expect(kayitDolu(kayitlar(d))).toBe(false);
    expect(kayitlariBirlestir(gelen(EN_COK_KAYIT + 5), d)).toBe(true);
    expect(kayitlar(d)).toHaveLength(EN_COK_KAYIT);
    expect(kayitlar(d)).toContainEqual(k);
    expect(kayitDolu(kayitlar(d))).toBe(true);
    // The next use of Kazu here is logged all the same, and still nothing goes.
    kayitEkle({ ...k, no: 'yeni' }, d);
    kayitlariBirlestir([{ ...k, no: 'fazla' }], d);
    expect(kayitlar(d)).toHaveLength(EN_COK_KAYIT + 1);
    expect(kayitlar(d).filter((x) => ['g', 'yeni'].includes(x.no))).toHaveLength(2);
  });

  it('does not rewrite an entry that is here', () => {
    const d = bellek();
    kayitEkle(k, d);
    kayitlariBirlestir([{ ...k, model: 'b/y', tarih: '2020-01-01', durum: 'cevap' }], d);
    expect(kayitlar(d)).toEqual([{ ...k, durum: 'cevap' }]);
  });

  it('keeps a use with an unreadable day or model, without the text in their place', () => {
    const d = bellek();
    kayitlariBirlestir(
      [
        { ...k, no: '1', tarih: 'dün' },
        { ...k, no: '2', tarih: '2026-02-31' },
        { ...k, no: '3', model: 'Bu alan bir cümle taşıyor.' },
        { ...k, no: '4', adim: 'constructor' },
      ],
      d,
    );
    expect(kayitlar(d).map((x) => [x.no, x.tarih, x.model])).toEqual([
      ['1', '', 'a/x'],
      ['2', '', 'a/x'],
      ['3', '2026-12-01', ''],
    ]);
  });
});

it('a stored rule with a broken day is still the rule', () => {
  const d = bellek();
  d.setItem('kazu.yz.kural.v1', '{"cevap":"yok","tarih":"dün"}');
  expect(kuralOku(d)).toEqual({ cevap: 'yok', tarih: '' });
});
