import { describe, expect, it } from 'vitest';
import { gozdenGecirdi, soruDegisti, soruFarkli } from '../soru-degisti.ts';
import { alanYaz, SORU_DAYANAGI, yeniYolculuk, type Yolculuk } from '../yolculuk.ts';

const SORU = 'Lise öğretmenlerinin iş yükü 2019 sonrasında tükenmişliği nasıl etkiliyor?';
const yaz = (y: Yolculuk, s: string) => alanYaz(y, 'konu.soru', s);
const y0 = yaz(yeniYolculuk('yl', 2), SORU);

describe('a changed research question', () => {
  it('is not a corrected letter, letter case, punctuation or order', () => {
    for (const s of [
      'lise öğretmenlerinin iş yükü 2019 sonrasında tükenmişliği nasıl etkiliyor',
      'Lise öğretmenlerinin iş yükü 2019 sonrasında tükenmişligi nasıl etkiliyor?',
      'Lise öğretmenlerinin iş yükü, 2019 sonrasında, tükenmişliği nasıl etkiliyor?',
      '2019 sonrasında lise öğretmenlerinin iş yükü tükenmişliği nasıl etkiliyor?',
    ])
      expect(soruFarkli(SORU, s), s).toBe(false);
    expect(soruFarkli('IŞIK ne yapar?', 'ışık ne yapar?')).toBe(false);
  });

  it('is a word added, taken out or replaced, another year, or a negative', () => {
    for (const s of [
      SORU.replace('Lise', 'İlkokul'),
      SORU.replace('nasıl', 'neden'),
      SORU.replace('2019', '2018'),
      SORU.replace('Lise ', ''),
      SORU.replace('Lise', 'Özel lise'),
    ])
      expect(soruFarkli(SORU, s), s).toBe(true);
    expect(soruFarkli('Kim etkileniyor?', 'Kim etkilenmiyor?')).toBe(true);
  });

  it('is said once something rests on it, and once only', () => {
    const yeni = SORU.replace('Lise', 'İlkokul');
    expect(soruDegisti(yaz(y0, yeni))).toBeNull();
    expect(yaz(y0, yeni).alanlar[SORU_DAYANAGI]).toBeUndefined();
    const planli = alanYaz(y0, 'oneri.plan', 'Mart: veri.');
    // Typed letter by letter, by way of an empty field.
    const degisen = ['', 'İ', 'İlk', yeni].reduce(yaz, planli);
    expect(degisen.alanlar[SORU_DAYANAGI]).toBe(SORU);
    expect(soruDegisti(degisen)).toEqual({ eski: SORU, izin: false });
    // Taken back, there is nothing to say.
    expect(soruDegisti(yaz(degisen, SORU))).toBeNull();
    const tamam = gozdenGecirdi(degisen);
    expect(soruDegisti(tamam)).toBeNull();
    expect(tamam.alanlar['oneri.plan']).toBe('Mart: veri.');
    expect(soruDegisti(yaz(tamam, 'Bambaşka ne var?'))?.eski).toBe(yeni);
  });

  it('knows a permission, and adds nothing to a journey that is only read', () => {
    const izinli = alanYaz(y0, 'izinler.basvuru', '2026-11-02');
    expect(soruDegisti(izinli)).toBeNull();
    expect(soruDegisti(yaz(izinli, 'Bambaşka ne var?'))?.izin).toBe(true);
    const isaretli = { ...y0, isler: { 'izinler.hepsi': true as const } };
    expect(soruDegisti(yaz(isaretli, 'Bambaşka ne var?'))?.izin).toBe(true);
    expect(alanYaz(izinli, 'konu.soru', SORU).alanlar[SORU_DAYANAGI]).toBeUndefined();
  });
});
