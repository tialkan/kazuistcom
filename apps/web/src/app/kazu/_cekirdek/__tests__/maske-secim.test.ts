import { restore, stripInvisible } from '@kazuist/ai-gateway/browser';
import { describe, expect, it } from 'vitest';
import { hazirla, type Alan, type Hazir } from '../yorum.ts';

/** Made-up people. What the student has marked must not go out, wherever and however else it is written. */
const AD = ['Tahire', 'Xezal', 'Işıltan', 'İncedal', 'Rukiye', 'Nevzat'];
const SOYAD = ['Zorbey', 'Tokgözlü', 'Yalınkaya', 'Uçarsu', 'Dağdelen', 'Köyüstün', 'Gündoğdu', 'Satılmışlı'];
const HEPSI = [...AD, ...SOYAD];
const EKLER = ['’nin', "'e", '’den', 'nin', 'ye', 'lar'];
const buyuk = (s: string) => s.toLocaleUpperCase('tr-TR');
const kucuk = (s: string) => s.toLocaleLowerCase('tr-TR');

/** Small seeded generator (mulberry32), so that a failure can be repeated. */
const uretec = (n: number) => () => {
  n = (n + 0x6d2b79f5) | 0;
  let t = Math.imul(n ^ (n >>> 15), 1 | n);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The test's own look at the text: the word at the start of a word, in any case, whatever follows it. */
const acik = (metin: string, soz: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])(?:${soz}|${buyuk(soz)}|${kucuk(soz)})`, 'u').test(metin);

const CUMLELER: ((a: string, b: string, ek: string) => string)[] = [
  (a) => `Görüştüğüm ${a} işten çıkarıldığını anlattı.`,
  (a, b) => `Sonra ${a} ${b} bana belgeyi gösterdi.`,
  (a, b) => `${a} ${b} bana kızdı.`,
  (a, b) => `Bana ${a} ${b} anlattı. ${a} ${b} Bey sustu.`,
  (a, b) => `${b} ${a} listede var.`,
  (_a, b) => `${b} yöntemi de beğenmedi.`,
  (a, b, ek) => `Köyde ${b}${ek} evi uzaktı, ${a}${ek} sordum.`,
  (a, b) => `${buyuk(a)} ${buyuk(b)} İLE GÖRÜŞME`,
  (a, b) => `bir de ${kucuk(a)} ${kucuk(b)} vardı`,
  (a, b) => `${a} ${b} Lale Sokak No: 14 adresinde oturuyor.`,
  (a, b) => `Bana ${kucuk(a)}.${kucuk(b)}@ornek.com adresinden yazdı.`,
  (_a, b) => `${b} (2021) bunu yazdı.`,
  (a, b) => `${a}/${b}, ${a}-${b} ve ${a}\n${b} diye geçiyor.`,
  (a, b) => `Danışmanım ${a} ${b} okudu.`,
  () => 'Örneklem iki yıldan seçildi.',
];

const kur = (r: () => number) => {
  const sec = <T>(l: readonly T[]) => l[Math.floor(r() * l.length)] as T;
  const kisi = Array.from({ length: 1 + Math.floor(r() * 3) }, () => [sec(AD), sec(SOYAD)] as const);
  const cumle = () => {
    const [a, b] = sec(kisi);
    return sec(CUMLELER)(a, b, sec(EKLER));
  };
  const alanlar: Alan[] = Array.from({ length: 1 + Math.floor(r() * 4) }, (_, i) => ({
    ad: `a${i}`,
    etiket: r() < 0.3 ? `Bölüm: ${sec(kisi)[0]} ile görüşme` : 'Yöntem',
    metin: Array.from({ length: 1 + Math.floor(r() * 6) }, cumle).join(' '),
  }));
  const [a, b] = sec(kisi);
  return { alanlar, serbest: sec([`${a} ${b}`, `${b} ${a}`, a, b, `Sonra ${a} ${b}`]), r };
};

/** Which places of each field are hidden, read from what goes out and from the labels alone. */
const gizliler = (h: Hazir) =>
  h.gonderilen.map(({ metin }) => {
    const yerler = new Set<number>();
    let fark = 0;
    for (const m of metin.matchAll(/\[[^\]]+\]/gu)) {
      const asil = h.etiketler.get(m[0]);
      if (asil === undefined) continue;
      for (let n = 0; n < asil.length; n++) yerler.add(m.index + fark + n);
      fark += asil.length - m[0].length;
    }
    return yerler;
  });

describe('what the student marks', () => {
  it.each([
    [
      'Görüştüğüm Tahire işten çıkarıldığını anlattı. Sonra Tahire Zorbey bana belgeyi gösterdi.',
      ['Sonra Tahire Zorbey'],
      ['Tahire', 'Zorbey'],
    ],
    [
      'Bana Zorlu Dede anlattı. Zorlu Dede Bey bana kızdı.',
      ['Bana Zorlu Dede', 'Zorlu Dede', 'Dede'],
      ['Zorlu', 'Dede'],
    ],
    [
      'Gündoğdu Satı anlattı. Bana Satı Gündoğdu da yazdı. Gündoğdu sustu.',
      ['Gündoğdu Satı', 'Satı Gündoğdu'],
      ['Gündoğdu', 'Satı'],
    ],
  ])('leaves no word open in "%s"', async (metin, secilen, sozler) => {
    const h = await hazirla('konu', [{ ad: 'a', etiket: 'Sorun', metin }], 'Tez', undefined, secilen);
    for (const s of sozler) expect(acik(h.istem, s), h.istem).toBe(false);
    expect(restore(h.gonderilen[0]?.metin ?? '', h.etiketler)).toBe(metin);
  });

  it('is hidden in every field, case and form, or offered again; nothing stays open once all of it is marked', async () => {
    for (let tohum = 1; tohum <= 400; tohum++) {
      const { alanlar, serbest, r } = kur(uretec(tohum));
      const ilk = await hazirla('oneri', alanlar, 'Tez');
      const secilen = [serbest, ...ilk.adaBenzeyen.filter(() => r() < 0.6)];
      for (let tur = 0; ; tur++) {
        const h = await hazirla('oneri', alanlar, 'Tez', undefined, secilen);
        const bilgi = `tohum ${tohum}, seçilen ${JSON.stringify(secilen)}\n${h.istem}`;
        h.gonderilen.forEach((a, i) => {
          expect(restore(a.metin, h.etiketler), bilgi).toBe(stripInvisible(alanlar[i]?.metin ?? ''));
          expect(restore(a.etiket, h.etiketler), bilgi).toBe(alanlar[i]?.etiket);
        });
        const kalan = HEPSI.filter((s) => secilen.some((x) => acik(x, s)) && acik(h.istem, s));
        if (!kalan.length) break;
        const yeni = h.adaBenzeyen.filter((x) => !secilen.includes(x) && kalan.some((s) => acik(x, s)));
        for (const s of kalan)
          expect(
            yeni.some((x) => acik(x, s)),
            `${s} açık ve sorulmadı; ${bilgi}`,
          ).toBe(true);
        expect(tur, bilgi).toBeLessThan(3);
        secilen.push(...yeni);
      }
    }
  }, 60_000);

  it('is hidden from end to end where it stands, however it overlaps with what a rule hides', async () => {
    let cakisan = 0;
    for (let tohum = 1; tohum <= 400; tohum++) {
      const { alanlar, r } = kur(uretec(tohum));
      const sec = <T>(l: readonly T[]) => l[Math.floor(r() * l.length)] as T;
      const kural = gizliler(await hazirla('oneri', alanlar, 'Tez'));
      // Any one to four words in a row, common ones too: the cut need not agree with the rules. The screen offers whole
      // words, so none begins with the ending behind an apostrophe.
      const secilen = Array.from({ length: 1 + Math.floor(r() * 3) }, () => {
        const w = sec(sec(alanlar).metin.match(/(?<![\p{L}'’])\p{L}+(?: \p{L}+)*/gu) ?? ['']).split(' ');
        const bas = Math.floor(r() * w.length);
        return w.slice(bas, bas + 1 + Math.floor(r() * 4)).join(' ');
      });
      const h = await hazirla('oneri', alanlar, 'Tez', undefined, secilen);
      const gizli = gizliler(h);
      alanlar.forEach(({ metin }, i) => {
        for (const x of secilen)
          for (const m of metin.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${x}(?![\\p{L}\\p{N}])`, 'gu'))) {
            const yerler = Array.from(x, (_, n) => m.index + n);
            const once = yerler.filter((y) => kural[i]?.has(y)).length;
            if (once && once < yerler.length) cakisan++;
            expect(
              yerler.every((y) => gizli[i]?.has(y)),
              `tohum ${tohum}, "${x}"\n${h.istem}`,
            ).toBe(true);
          }
      });
    }
    // The texts must hold what the test is about.
    expect(cakisan).toBeGreaterThan(50);
  }, 60_000);

  it('does not take the common words of the sentence along; what may be one is asked about', async () => {
    const metin =
      'Sonra Tahire Zorbey geldi. Sonra sustuk. Görüşmeler Yıldıztepe İlkokulu’nda yapıldı. Bütün görüşmeler ilkokulda bitti.';
    const h = await hazirla('konu', [{ ad: 'a', etiket: 'Sorun', metin }], 'Tez', undefined, [
      'Sonra Tahire Zorbey',
      'Görüşmeler Yıldıztepe İlkokulu',
    ]);
    expect(h.gonderilen[0]?.metin).toBe(
      '[KİŞİ-1] geldi. Sonra sustuk. [KİŞİ-2]’nda yapıldı. Bütün görüşmeler ilkokulda bitti.',
    );
    expect(h.adaBenzeyen).toContain('görüşmeler');
  });
});
