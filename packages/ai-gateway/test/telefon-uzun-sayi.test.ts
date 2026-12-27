import { describe, expect, it } from 'vitest';
import { assertMasked } from '../src/browser.ts';
import { longNumbers, scrub, scrubParts } from '../src/index.ts';

/** Phone numbers in the forms other than "0 5xx", and what must not be taken for one. Every number is made up. */
describe('phone numbers written the international way or without the leading zero', () => {
  it.each([
    '+49 151 23456789',
    '+49 (0)151 23456789',
    '+4915123456789',
    '+49-151-2345-6789',
    '0049 151 23456789',
    '00 49 151 23456789',
    '+1 (415) 555-2671',
    '+1 555 123 45 67',
    '+44 20 7946 0958',
    '+34 612 345 678',
    '+994 50 123 45 67',
    '+357 99 123456',
    '+90 532 123 45 67',
    '+90 (312) 444 55 66',
    '312 444 55 66',
    '(312) 444 55 66',
    '312-444-55-66',
    '312.444.55.66',
    '(212) 555 1234',
  ])('%s', async (no) => {
    const r = await scrub(`Görüşmeciye ${no} üzerinden ulaştım.`);
    expect(r.text).toBe('Görüşmeciye [TELEFON-1] üzerinden ulaştım.');
    expect([...r.mapping.values()]).toEqual([no]);
  });

  it('the same number is hidden next to a bracket, a comma and another number', async () => {
    const r = await scrub('Tel. (+49 151 23456789), 312 444 55 66, dahili 12.');
    expect(r.text).toBe('Tel. ([TELEFON-1]), [TELEFON-2], dahili 12.');
  });

  /** A wrong mask changes what the student wrote, and nobody sees it. */
  it.each([
    'E. 2019/12345, K. 2021/34567, T. 12.03.2021',
    'E. 2019/123456 K. 2021/345678',
    'Esas No: 2019/312 Karar No: 2020/444',
    'Başvuru No: 2014/12345',
    'https://doi.org/10.1016/0049151234567890',
    '10.1000/312-444-55-66',
    'doi:10.1234/abc.2019.0012345678',
    'ISBN 978-605-312-444-5',
    'ISBN 9786053124445',
    'ISBN 975-312-444-5',
    'ISSN 1303-0094',
    '12.03.2019 ile 15.06.2021 arasında',
    '2019-03-12',
    '30.06.2024 tarihli ve 32588 sayılı Resmî Gazete',
    'nüfus 85.372.377 kişi',
    'nüfus 85 372 377 kişi',
    'artış +12 345 678 kişi',
    'bütçe 1 250 000 000 TL',
    'n = 312, ort. = 44,55, ss = 6,6',
    't(312) = 4.44, p < .055',
    'F(3, 212) = 44.55, p = .066',
    'χ²(2, N = 312) = 444.55',
    '%95 GA [+0.312, +0.444]',
    'β = +0.312, SH = 0.044',
    'Kadın 312 444 55 66 78',
    '12 312 444 55 66',
    '250\t300\t45\t67',
    '312 298 45',
    '212 555 1234',
    's. 312-444',
    'C. 312, S. 44, s. 55-66',
    '2018 2019 2020 2021',
    'TBK m. 312, 344 ve 355',
  ])('leaves %s as it is', async (t) => {
    expect((await scrub(`Metin: ${t}`)).text).toBe(`Metin: ${t}`);
  });

  it('what the masker leaves also passes the last check, alone and between other parts', async () => {
    const parts = ['Kadın 312 444 55 66 78', '+49 151 23456789', '312 444', '55 66'];
    const { parts: m } = await scrubParts(parts);
    expect(m).toEqual(['Kadın 312 444 55 66 78', '[TELEFON-1]', '312 444', '55 66']);
    await expect(assertMasked(m.map((p) => `<alan>\n${p}\n</alan>`).join('\n'))).resolves.toBeUndefined();
  });

  it('long runs of digits and separators cost no more than their length', async () => {
    for (const s of [
      '+1 ',
      '+123456789 ',
      '312 ',
      '312 444 ',
      '0',
      '00 1',
      '(312) ',
      '+',
      '1-',
      'öğrenci no ',
      '12-',
      '12-34-5678 ',
    ]) {
      const t = performance.now();
      const uzun = s.repeat(Math.ceil(100_000 / s.length));
      await scrub(uzun);
      longNumbers(uzun);
      expect(performance.now() - t, s).toBeLessThan(1_500);
    }
  });
});

describe('a long number that may be a student number', () => {
  it.each([
    ['Öğrenci no 20214567123 ile kayıtlı', ['20214567123']],
    ['Öğrenci numaram 190512.', ['190512']],
    ['Katılımcı 2021456712 görüşmeden çekildi', ['2021456712']],
    ['Hasta protokol no: 4471823', ['4471823']],
    ['ÖĞRENCİ NO: 190512', ['190512']],
    ['SİCİL NUMARASI 19051', ['19051']],
    ['20214567123 ve yine 20214567123', ['20214567123']],
    ['Okul no: 2018-4471-23', ['2018-4471-23']],
    ['Öğrenci numaram 18.4471.236', ['18.4471.236']],
    ['Katılımcı 2018-4471-23 çekildi', ['2018-4471-23']],
  ])('%s', (t, beklenen) => {
    expect(longNumbers(t)).toEqual(beklenen);
  });

  it.each([
    'E. 2019/12345678 K. 2021/34567890',
    '2019/123456789 sayılı dosya',
    'https://doi.org/10.1016/20214567123',
    'doi:10.1000/12345678',
    'https://ornek.org/kayit/20214567123',
    'ISBN 9786053124445',
    'ISBN 9753124445',
    'ISBN: 6053124445',
    '20240315 tarihli tutanak',
    'oran 0.12345678 çıktı',
    'p = 0,00012345',
    'nüfus 85.372.377',
    'toplam 12500000 TL',
    'yaklaşık 45000000 kişi',
    'TOPLAM 45000000 KİŞİ',
    '[KİMLİK NO-1] ve [TELEFON-1]',
    'n = 1250, 2019 yılı',
    '2018-2019 öğretim yılı',
    '2024-03-15 ve 15-03-2024 günleri',
    'PISA 2015-2018-2022',
    's. 1234-1256',
    'ISBN 978-605-312-444-5',
    'ORCID 0000-0002-1825-0097',
    'doi.org/10.1016/2018-4471-23',
  ])('says nothing about %s', (t) => {
    expect(longNumbers(t)).toEqual([]);
  });
});
