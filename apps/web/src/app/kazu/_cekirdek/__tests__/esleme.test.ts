import { describe, expect, it } from 'vitest';
import {
  altSorulariAl,
  bosHucreler,
  eslemeAnahtari,
  eslemeBosu,
  eslemeSatirlari,
  satirSil,
  yeniSatirNo,
} from '../esleme.ts';
import { cevaplandi, gonderilir, sorular } from '../yol-sorusu.ts';
import { alanYaz, coz, yeniYolculuk } from '../yolculuk.ts';

const y0 = alanYaz(yeniYolculuk('yl', 2), 'konu.alt', 'Önce ne değişti?\n\n  Sonra ne oldu?  ');

describe('which data answers which small question', () => {
  it('takes the student’s own lines, and only into an empty mapping', () => {
    const y = altSorulariAl(y0);
    expect(eslemeSatirlari(y).map((s) => [s.no, s.soru, s.veri])).toEqual([
      [1, 'Önce ne değişti?', ''],
      [2, 'Sonra ne oldu?', ''],
    ]);
    expect(altSorulariAl(alanYaz(y, 'konu.alt', 'Başka.'))).toEqual(alanYaz(y, 'konu.alt', 'Başka.'));
    // A new line above the others in the topic moves no cell.
    const dolu = alanYaz(y, eslemeAnahtari(2, 'veri'), 'Kayıtlar');
    expect(eslemeSatirlari(alanYaz(dolu, 'konu.alt', 'Yeni\nÖnce ne değişti?'))[1]).toMatchObject({
      soru: 'Sonra ne oldu?',
      veri: 'Kayıtlar',
    });
  });

  it('counts the empty cells of begun rows as open, and none where it is not used', () => {
    expect(eslemeBosu(y0)).toBe(0);
    const y = altSorulariAl(y0);
    expect(eslemeBosu(y)).toBe(6);
    const dolu = alanYaz(y, eslemeAnahtari(1, 'arac'), 'gerekmiyor');
    expect(eslemeBosu(dolu)).toBe(5);
    expect(eslemeSatirlari(dolu).map(bosHucreler)[0]).toEqual(['veri', 'cozum']);
  });

  it('keeps the question about the method open while a cell is empty', () => {
    const bitti = (y: typeof y0) =>
      sorular('oneri', y).some((s) => s.id === 'yontem' && cevaplandi('oneri', s, y));
    const yazili = alanYaz(y0, 'oneri.yontem', 'Karşılaştırma.');
    expect(bitti(yazili)).toBe(true);
    const yarim = altSorulariAl(yazili);
    expect(bitti(yarim)).toBe(false);
  });

  it('takes a row out without touching the others, and is kept by the journey as it is', () => {
    const y = satirSil(altSorulariAl(y0), 1);
    expect(eslemeSatirlari(y).map((s) => s.no)).toEqual([2]);
    expect(yeniSatirNo([2])).toBe(3);
    expect(yeniSatirNo([])).toBe(1);
    expect(coz(JSON.stringify(y))).toEqual(y);
    expect(gonderilir('oneri', 'esleme.1.soru')).toBe(false);
  });
});
