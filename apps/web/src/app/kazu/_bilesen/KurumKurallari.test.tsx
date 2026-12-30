import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import type { Deger, KuralGorunumu, Universite } from '../_cekirdek/kurum-kurallari.ts';
import type { Sozler } from '../_cekirdek/kurum-paketi.ts';
import { SozBaglami } from './KurumBaglami.tsx';
import { Kural } from './KurumKurallari.tsx';

const K = tr.yol.kurum;
const UZUN = 'Uzun özet. '.repeat(30).trim();
const u = {
  kaynaklar: [{ id: 'y', ad: 'Örnek Yönetmelik', url: 'https://ornek.example/y', okumaTarihi: '2026-12-30' }],
} as unknown as Universite;
const deger = {
  katman: 'universite',
  birimler: null,
  ozet: UZUN,
  sayi: 4,
  birim: 'yariyil',
  kod: null,
  uygulanir: null,
  kaynak: 'y',
  madde: '7/2',
  soz: 0,
} as unknown as Deger;
const SOZLER: Sozler = [
  { alinti: 'Alıntının tamamı.', dayanaklar: [{ kaynak: 'y', madde: '9/1', alinti: 'İkinci alıntı.' }] },
];
const bas = (
  d: Deger,
  ek: Partial<KuralGorunumu> = {},
  kisa = false,
  soz: { sozler: Sozler | null; hata: boolean } = { sozler: SOZLER, hata: false },
) =>
  renderToStaticMarkup(
    <SozBaglami.Provider value={{ ...soz, iste: () => {} }}>
      <Kural
        g={{
          alan: 'dersSuresi',
          degerler: [d],
          eksikler: [],
          yok: null,
          ayri: [],
          ulusal: null,
          sor: false,
          ...ek,
        }}
        u={u}
        kisa={kisa}
      />
    </SozBaglami.Provider>,
  );

describe('a rule on the screen', () => {
  it('has with the summary whom it binds, the article, the source, the day it was read and the quotation', () => {
    const html = bas(deger);
    for (const s of [
      UZUN,
      K.kimeHerkes,
      'm. 7/2',
      'https://ornek.example/y',
      '30 Aralık 2026',
      'Alıntının tamamı.',
    ])
      expect(html).toContain(s);
    expect(html).not.toContain(K.sonucBasligi);
  });
  it('has the conditions under the summary, what follows from it, and the other articles', () => {
    const html = bas({
      ...deger,
      kosullar: ['Birinci koşul.'],
      sonuc: 'ilisik-kesilir',
      dayanakSayisi: 1,
    });
    expect(html).toContain('<ul class="kural__ozet"><li>Birinci koşul.</li></ul>');
    const yer = [UZUN, 'Birinci koşul.', K.sonuc['ilisik-kesilir'], K.kime, 'm. 9/1', 'İkinci alıntı.'];
    expect(yer.map((s) => html.indexOf(s))).toEqual(yer.map((s) => html.indexOf(s)).sort((a, b) => a - b));
    for (const s of yer) expect(html).toContain(s);
  });
  it('says first whom a text is for when it is not for everybody', () => {
    const html = bas({ ...deger, uygulanir: { kime: '2020 öncesi kayıtlılar' } });
    expect(html.indexOf('2020 öncesi')).toBeGreaterThan(-1);
    expect(html.indexOf('2020 öncesi')).toBeLessThan(html.indexOf(UZUN));
  });
  it('closes the conditions on the map and says how many there are, never what follows from the rule', () => {
    const uzun = {
      ...deger,
      kosullar: ['A.', 'B.', 'C.', 'D.', 'E.'].map((x) => `Koşul ${x}`),
      sonuc: 'ilisik-kesilir',
    } as Deger;
    const kisa = bas(uzun, {}, true);
    expect(kisa).toMatch(/<details><summary>Koşulları gör \(5\)<\/summary>.*Koşul E\..*?<\/details>/);
    expect(kisa.replace(/<details>.*?<\/details>/g, '')).toContain(K.sonuc['ilisik-kesilir']);
    expect(bas(uzun).replace(/<details>.*?<\/details>/g, '')).toContain('Koşul E.');
  });
  it('shows the conditions the data put first and counts the others, on the map and at the question', () => {
    const d = { ...deger, kosullar: ['Koşul A.', 'Koşul B.', 'Koşul C.'], oncelikli: 1 };
    for (const kisa of [true, false]) {
      const html = bas(d, {}, kisa);
      expect(html).toMatch(/<details><summary>Öbür koşullar \(2\)<\/summary>.*Koşul B\..*Koşul C\./);
      expect(html.replace(/<details>.*?<\/details>/g, '')).toContain('Koşul A.');
    }
    expect(bas({ ...d, oncelikli: 3 })).not.toContain('Öbür koşullar');
  });
  it('keeps the article and the address while the quotation is on its way or does not come', () => {
    const yolda = bas(deger, {}, false, { sozler: null, hata: false });
    expect(yolda).toContain(K.sozYukleniyor);
    expect(yolda).toContain('m. 7/2');
    const gelmedi = bas(deger, {}, false, { sozler: null, hata: true });
    const acilan = /<details>(.*)<\/details>/.exec(gelmedi)?.[1];
    expect(acilan).toContain(K.sozYuklenemedi);
    expect(acilan).toContain('href="https://ornek.example/y"');
  });
  it('does not part the students over the subjects of every semester, which hold side by side', () => {
    const iki = [deger, { ...deger, uygulanir: { kime: 'Burslu öğrenciler' } }];
    expect(bas(deger, { degerler: iki })).toContain(K.ayrim.baska);
    const konular = bas(deger, { alan: 'herYariyil', degerler: iki });
    expect(konular).not.toContain(K.ayrim.baska);
    expect(konular).toContain(K.kosulluKonu);
    expect(konular).toContain('Burslu öğrenciler');
  });
  it('names the institutes with a rule of their own, and quotes what an unclear cell rests on', () => {
    expect(bas(deger, { ayri: ['Fen Bilimleri Enstitüsü'] })).toContain('Fen Bilimleri Enstitüsü');
    const html = bas(deger, {
      degerler: [],
      sor: true,
      yok: {
        durum: 'belirsiz',
        neden: 'Nedeni.',
        enstituler: [],
        soz: 0,
        kaynaklar: ['y'],
      },
    });
    for (const s of ['Nedeni.', 'İkinci alıntı.', K.sorulacak]) expect(html).toContain(s);
  });
});
