import { describe, expect, it } from 'vitest';
import { kisiler, kisileriBul } from '../kisi.ts';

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

describe('somebody masked in one field', () => {
  const alanlar = (...m: string[]) => {
    const b = kisileriBul(m);
    return {
      acik: m.map((t, i) =>
        [...(b[i]?.gizle ?? [])]
          .reverse()
          .reduce((s, p) => `${s.slice(0, p.start)}[KİŞİ]${s.slice(p.end)}`, t),
      ),
      soru: b.flatMap((x) => x.soru),
    };
  };

  it('is masked in the others by the surname, at the start of a sentence and in capitals too', () => {
    const { acik, soru } = alanlar(
      'Tokgözlü yöntemi de beğenmedi.',
      'Danışmanım Nevzat Tokgözlü okudu. Tokgözlü kapsamı daralttı.',
      'TOKGÖZLÜ İLE GÖRÜŞME, Tokgözlünün notu',
    );
    expect(acik).toEqual([
      '[KİŞİ] yöntemi de beğenmedi.',
      'Danışmanım [KİŞİ] okudu. [KİŞİ] kapsamı daralttı.',
      '[KİŞİ] İLE GÖRÜŞME, [KİŞİ]nün notu',
    ]);
    expect(soru).toEqual([]);
  });

  it.each([
    ['Öğrencim Baran Demir okulu bıraktı.', 'Demir üretimi arttı.', 'Demir'],
    ['Danışmanım Selin Koç okudu.', 'Koç bana yazdı.', 'Koç'],
    ['Danışmanım Nevzat Tokgözlü okudu.', 'bunu tokgözlü de sordu', 'tokgözlü'],
    ['Görüştüğüm Ayşe Yılmaz köyde yaşıyor.', 'Yılmaz (2019) bunu reddeder.', 'Yılmaz'],
  ])('is asked about when the name may be a word or an author: %s %s', (a, b, ad) => {
    const r = alanlar(a, b);
    expect(r.acik[1]).toBe(b);
    expect(r.soru).toEqual([ad]);
  });

  it('does not take an author or an institution along that shares one of the names', () => {
    const digerleri = [
      'Ayşe Buğra (2008) yoksulluğu anlatır.',
      'Koç Üniversitesi verisi kullanıldı.',
      'Bölgede kaya düşmesi sıktır.',
    ];
    const r = alanlar('Görüştüğüm Ayşe Kaya ve danışmanım Selin Koç okudu.', ...digerleri);
    expect(r.acik.slice(1)).toEqual(digerleri);
    expect(r.soru).toEqual([]);
  });
});

describe('a year behind a name', () => {
  it.each([
    ['Katılımcı Rukiye, 2015 yılında boşanmış.', 'Katılımcı [KİŞİ], 2015 yılında boşanmış.'],
    ['Katılımcı Özer, 2015 yılında işten çıkmış.', 'Katılımcı [KİŞİ], 2015 yılında işten çıkmış.'],
    ['Rukiye (2023) bunu bana anlattı.', '[KİŞİ] (2023) bunu bana anlattı.'],
  ])('does not make an author of a given name: %s', (t, m) => {
    expect(maskeli(t)).toBe(m);
  });

  it('is asked about when no sign decides, or when the sentence tells a life', () => {
    expect(kisiler('Rukiye (2023) ikinci kez geldi.').soru).toEqual(['Rukiye']);
    expect(kisiler('Rukiye Zorbey (2023) evinde konuştu.').soru).toEqual(['Rukiye Zorbey']);
  });

  it.each([
    'Özer (2018) ölçeği kısaltmıştır.',
    'Bu görüş tartışmalıdır (Erdoğan, 2015: 42).',
    'KAYA, Mehmet (2015) ve sonraki baskılar',
    'Mehmet Kaya, 2015, s. 12’de bunu tartışır.',
  ])('still cites: %s', (t) => {
    expect(kisiler(t)).toEqual({ gizle: [], soru: [] });
  });
});

it('a surname that begins like the noun of an institution is a surname', () => {
  expect(maskeli('Görüşmeyi Rukiye Dağdelen ile yaptım.')).toBe('Görüşmeyi [KİŞİ] ile yaptım.');
  expect(kisiler('Umut Köyü ve Deniz Parkı incelendi.')).toEqual({ gizle: [], soru: [] });
});

describe('a surname that stands alone and is on no list', () => {
  it('is asked about everywhere it stands once a sentence shows that the student met the person', () => {
    const alanlar = ['Taşyolcu ile kahvede görüştüm.', 'Kayıt silinince Taşyolcu yeniden arandı.'];
    expect(kisileriBul(alanlar).map((b) => b.soru)).toEqual([['Taşyolcu'], ['Taşyolcu']]);
    expect(kisileriBul(alanlar, ['Taşyolcu']).map((b) => b.gizle.length)).toEqual([1, 1]);
  });

  it.each([
    'Taşyolcu’ya göre emek görünmezdir. Taşyolcu bunu iki yerde savunur.',
    'Taşyolcu (2019) ölçeği uyarladı. Taşyolcu ile Weber bu noktada ayrılır.',
    'Soma’da görüştüm; Soma ve Kınık ilçelerinde konuştum.',
    'Kadınlar bana pazarı anlattı.',
    'Anlatırken bana kayıtları gösterdi.',
    'Twitter üzerinden bana yazdılar.',
    'Bu çanakçı bana ocağı gösterdi. Çanakçı sonra sustu, beni uğurladı.',
  ])('needs no question: %s', (t) => {
    expect(kisiler(t)).toEqual({ gizle: [], soru: [] });
  });
});

it('a picked word is hidden wherever it begins, not inside another word', () => {
  expect(kisileriBul(['Ada, Ada’nın, Kanada'], ['Ada'])[0]?.gizle).toHaveLength(2);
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
  'Taşyolcu ',
  'Taşyolcu ile ',
  'Taşyolcu bana geldi, ',
])('a long run of "%s" does not freeze the page', (p) => {
  const t = performance.now();
  kisiler(p.repeat(Math.round(50_000 / p.length)));
  expect(performance.now() - t).toBeLessThan(1_500);
});
