import { describe, expect, it, vi } from 'vitest';
import { yedekCoz, yedekOlustur } from '../../../_editor/yedek.ts';
import {
  AYRI_ANAHTARI,
  adayi,
  bosAday,
  bosKayit,
  cevapYaz,
  denetle,
  KONU_ANAHTARI,
  konuDeposu,
  yedektenEkle,
  type KonuKaydi,
} from '../konu.ts';
import { konuyuAl, konuYedegi } from '../konu-yedegi.ts';

const bellek = (ilk: Record<string, string> = {}) => {
  const m = new Map(Object.entries(ilk));
  const d = {
    m,
    sinir: Infinity,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (v.length > d.sinir) throw new Error('QuotaExceededError');
      m.set(k, v);
    },
  };
  return d;
};
const tek = (id: string, metin: string): KonuKaydi => cevapYaz(bosKayit(), id, 'soru', metin);
const evet = () => true;

describe('topic candidates in the backup', () => {
  it('go there and back, with a copy that could not be read, and without the note between tabs', () => {
    const kutu = bellek({ [AYRI_ANAHTARI]: '["{yarım"]' });
    const a = konuDeposu(kutu);
    a.degistir(() => tek('a', 'Bir?'));
    a.degistir((k) => cevapYaz(k, 'a', 'kim', 'Öğretmenin'));
    const ham = JSON.parse(kutu.m.get(KONU_ANAHTARI) ?? '') as object;
    expect(ham).toHaveProperty('gordugu');
    const dosya = yedekOlustur({ taslak: null, yolculuk: null, ...konuYedegi(konuDeposu(kutu)) });
    expect(dosya).not.toContain('gordugu');
    const r = yedekCoz(dosya);
    if (!r.ok) throw new Error(r.neden);
    const onay = vi.fn(evet);
    const bos = bellek();
    const b = konuDeposu(bos);
    expect(konuyuAl(r.yedek, onay, b)).toBe('eklendi');
    expect(onay).not.toHaveBeenCalled();
    expect(b.al()).toEqual({ kayit: a.al().kayit, sorun: null });
    expect(b.ayrilanlar()).toEqual(['{yarım']);
    // The same file again changes nothing and asks nothing.
    const once = bos.m.get(KONU_ANAHTARI);
    expect(konuyuAl(r.yedek, onay, b)).toBe('ayni');
    expect(onay).not.toHaveBeenCalled();
    expect(bos.m.get(KONU_ANAHTARI)).toBe(once);
  });

  it('an older file opens without them, and one whose candidates cannot be read is refused whole', () => {
    const eski = yedekOlustur({ taslak: null, yolculuk: null });
    expect(eski).not.toContain('konu');
    expect(yedekCoz(eski)).toEqual({
      ok: true,
      tarih: expect.any(String),
      yedek: { taslak: null, yolculuk: null },
    });
    const ile = (ek: object) => yedekCoz(JSON.stringify({ ...(JSON.parse(eski) as object), ...ek }));
    for (const konu of [null, 'x', { surum: 2, adaylar: [] }, { surum: 1, adaylar: [{ cevap: {} }] }])
      expect(ile({ konu })).toEqual({ ok: false, neden: 'surum' });
    expect(ile({ konuAyri: [{}] })).toEqual({ ok: false, neden: 'bicim' });
  });

  it('adds to candidates that are here only after a yes, and replaces no answer and no mark', () => {
    const kutu = bellek();
    const d = konuDeposu(kutu);
    d.degistir(() => denetle(cevapYaz(tek('a', 'Buradaki?'), 'a', 'kim', 'Buradaki kişi'), 'a', '1', true));
    const gelen = denetle(
      cevapYaz(cevapYaz(tek('a', 'Yedekteki?'), 'b', 'soru', 'Başka aday?'), 'a', 'sure', 'Altı ay'),
      'a',
      '2',
      true,
    );
    const once = kutu.m.get(KONU_ANAHTARI);
    expect(konuyuAl({ konu: gelen, konuAyri: ['x'] }, () => false, d)).toBe('istenmedi');
    expect(kutu.m.get(KONU_ANAHTARI)).toBe(once);
    expect(d.ayrilanlar()).toEqual([]);

    expect(konuyuAl({ konu: gelen }, evet, d)).toBe('eklendi');
    const { kayit } = d.al();
    expect(adayi(kayit, 'a')).toMatchObject({
      cevap: { soru: 'Buradaki?', kim: 'Buradaki kişi', sure: 'Altı ay' },
      denetim: { 1: true },
    });
    expect(adayi(kayit, 'a').denetim).not.toHaveProperty('2');
    expect(kayit.adaylar.map((a) => a.id)).toEqual(['a', 'b']);
    expect(kayit.kalanlar).toMatchObject([{ neden: 'yedek', aday: 'a', alan: 'soru', metin: 'Yedekteki?' }]);
    // Opened twice, the sentence is not set aside twice.
    expect(yedektenEkle(kayit, gelen)).toBe(kayit);
  });

  it('a record here that cannot be read is kept as a copy, and goes into the backup as it lies', () => {
    const kutu = bellek({ [KONU_ANAHTARI]: '{"surum":9}' });
    const d = konuDeposu(kutu);
    expect(konuYedegi(d)).toEqual({ konuAyri: ['{"surum":9}'] });
    expect(konuyuAl({ konu: tek('a', 'Yedekteki?') }, evet, d)).toBe('eklendi');
    expect(d.ayrilanlar()).toEqual(['{"surum":9}']);
    expect(adayi(d.al().kayit, 'a').cevap.soru).toBe('Yedekteki?');
  });

  it('without room it says so and leaves the record as it was', () => {
    const kutu = bellek();
    const d = konuDeposu(kutu);
    d.degistir(() => tek('a', 'Buradaki?'));
    const once = d.al().kayit;
    kutu.sinir = 400;
    expect(konuyuAl({ konu: tek('b', 'u'.repeat(500)) }, evet, d)).toBe('yazilamadi');
    expect(d.al()).toEqual({ kayit: once, sorun: null });
    expect(kutu.m.get(KONU_ANAHTARI)).toContain('Buradaki?');
    expect(kutu.m.get(KONU_ANAHTARI)).not.toContain('uuu');
    expect(konuyuAl({ konuAyri: ['u'.repeat(500)] }, evet, d)).toBe('yazilamadi');
  });

  it('an empty candidate is nothing to back up', () => {
    const d = konuDeposu(bellek());
    d.degistir((k) => ({ ...k, adaylar: [bosAday('a')] }));
    expect(konuYedegi(d)).toEqual({});
  });
});
