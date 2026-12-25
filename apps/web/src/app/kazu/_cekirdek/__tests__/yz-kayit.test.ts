import { describe, expect, it } from 'vitest';
import {
  izinOku,
  izinYaz,
  kayitEkle,
  kayitlar,
  kayitlariBirlestir,
  kullanimOzeti,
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
