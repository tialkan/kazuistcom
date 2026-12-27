import { describe, expect, it } from 'vitest';
import { kisiler, secilenler } from '../kisi.ts';

/** Made-up people. The text as the model would see it, with a bare label for every mask. */
const maskeli = (t: string) =>
  [...kisiler(t).gizle]
    .reverse()
    .reduce((s, p) => `${s.slice(0, p.start)}[${p.label ?? 'KİŞİ'}]${s.slice(p.end)}`, t);

describe('people the student has met', () => {
  it.each([
    ['Görüşmeyi Şerafettin Kocabıyık ile yaptım.', 'Görüşmeyi [KİŞİ] ile yaptım.'],
    ['Nurgül Sarıkaya’nın cevabı kısaydı.', '[KİŞİ]’nın cevabı kısaydı.'],
    ['GÖRÜŞÜLEN: BERFİN AKDOĞAN', 'GÖRÜŞÜLEN: [KİŞİ]'],
    ['Danışmanım Xezal Demirtepe okudu.', 'Danışmanım [KİŞİ] okudu.'],
    ['Zilan Oruç adlı öğrenci gelmedi.', '[KİŞİ] adlı öğrenci gelmedi.'],
    ['Katılımcı Umut soruyu geçti.', 'Katılımcı [KİŞİ] soruyu geçti.'],
    ['Serpil Hoca kapsamı daralttı.', '[KİŞİ] Hoca kapsamı daralttı.'],
    ['Katılımcı R.T. soruyu geçti.', 'Katılımcı [KİŞİ] soruyu geçti.'],
    ['Rukiye bana iş yükünü anlattı.', '[KİŞİ] bana iş yükünü anlattı.'],
    ['Hamza Çetin ile görüştüm. Hamza sonra vazgeçti.', '[KİŞİ] ile görüştüm. [KİŞİ] sonra vazgeçti.'],
  ])('%s', (t, m) => {
    expect(maskeli(t)).toBe(m);
  });
});

describe('dates of birth, addresses and numbers', () => {
  it.each([
    ['Doğum tarihi: 04.11.1979', 'Doğum tarihi: [DOĞUM TARİHİ]'],
    ['7 Temmuz 1991 doğumlu bir hemşire', '[DOĞUM TARİHİ] doğumlu bir hemşire'],
    ['Hasta (d. 23.05.1966) iki kez yattı.', 'Hasta (d. [DOĞUM TARİHİ]) iki kez yattı.'],
    ['Lale Mahallesi Gül Sokak No: 14 Daire 5 adresi', '[ADRES] adresi'],
    ['Papatya Sokak’ta oturuyor.', '[ADRES]’ta oturuyor.'],
    ['Öğrenci no: 190204017', 'Öğrenci no: [NUMARA]'],
    ['ORCID: 0000-0003-1415-926X', 'ORCID: [NUMARA]'],
  ])('%s', (t, m) => {
    expect(maskeli(t)).toBe(m);
  });
});

it.each([
  'Ahmet Yılmaz (2019) bu görüşü reddeder.',
  'Fatma Demir ve Ali Çelik (2021) aynı sonuca varır.',
  'Tükenmişlik üç boyutludur (Mehmet Kaya, 2015: 42).',
  'Kemal Oğuzman, Borçlar Hukuku, İstanbul 2020, s. 45.',
  'Kadir Has Üniversitesi raporu yayımladı.',
  'Danışmanım Ankara Üniversitesi’nde çalışıyor.',
  'Deniz Hukuku Sözleşmesi 1982’de imzalandı.',
  'Adil Yargılanma Hakkı ikinci bölümdedir.',
  'Ahmet Yıldırım/Türkiye kararında ihlal bulundu.',
  'Mustafa Kemal Mahallesi örneklemde yer alır.',
  'Bağdat Caddesi tüketim mekânı olarak incelendi.',
  'Sözleşme 12 Mart 1984 tarihinde imzalandı.',
  'Cumhuriyet 29 Ekim 1923’te doğdu.',
  'Katılımcı Bilgi Formu ve Hasta Hakları Yönetmeliği',
  'Atıf Sistemi ve Kasım ayı takvimi',
  'Umut ve güven ölçeği kullanıldı.',
])('leaves "%s" alone', (t) => {
  expect(kisiler(t)).toEqual({ gizle: [], soru: [] });
});

it('asks about what no rule can decide', () => {
  expect(kisiler('Görüşmeler Yıldıztepe İlkokulu’nda yapıldı.')).toEqual({
    gizle: [],
    // The first word of the sentence goes along: no rule tells it from the name, and one word too many does no harm.
    soru: ['Görüşmeler Yıldıztepe İlkokulu'],
  });
  expect(kisiler('görüşmeci rukiye karaca işten ayrıldı').soru).toEqual(['karaca']);
});

it('a picked word is hidden wherever it begins, not inside another word', () => {
  expect(secilenler('Ada, Ada’nın, Kanada', ['Ada'])).toHaveLength(2);
});

it.each([
  'Ali ',
  'Ayşe Kaya, ',
  'Gül Sk. ',
  'Gül Sokak No 7 ',
  'A.',
  'Weber (2019) ',
  'katılımcı ',
  '[at] ',
  'a.b',
])('a long run of "%s" does not freeze the page', (p) => {
  const t = performance.now();
  kisiler(p.repeat(Math.round(50_000 / p.length)));
  expect(performance.now() - t).toBeLessThan(1_500);
});
