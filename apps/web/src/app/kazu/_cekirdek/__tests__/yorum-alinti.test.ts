import { describe, expect, it } from 'vitest';
import { hazirMetin } from '../yorum.ts';

const OGRENCI =
  'Hâkim, sözleşme boşluğunu tarafların farazi iradesine göre doldurur. Bu yetki sınırsız değildir.';

describe('a quote of the student after a colon', () => {
  it.each([
    'Şu cümleniz bir sınır vermiyor: "sözleşme boşluğunu tarafların farazi iradesine göre doldurur" ifadesi hangi hâlleri kapsıyor?',
    'Örneğin ikinci bölümde: “Hâkim, sözleşme boşluğunu tarafların farazi iradesine göre doldurur.” Bunun dayanağı nerede?',
  ])('is theirs and stays: %s', (m) => {
    expect(hazirMetin(m, OGRENCI)).toBe(false);
  });
  it.each([
    'Şöyle yazın: hâkim boşluğu dürüstlük kuralına göre ve iki tarafın çıkarını tartarak doldurur.',
    'Şu cümle daha açık: "hâkim boşluğu dürüstlük kuralına göre ve çıkarları tartarak doldurur" olabilir.',
    'Şöyle kurun: "farazi iradesine" hâkim boşluğu dürüstlük kuralına göre ve çıkarları tartarak doldurur.',
  ])('does not cover a sentence that is not theirs: %s', (m) => {
    expect(hazirMetin(m, OGRENCI)).toBe(true);
  });
});
