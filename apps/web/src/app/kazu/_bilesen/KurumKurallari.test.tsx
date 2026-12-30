import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import type { Deger, KuralGorunumu, Universite } from '../_cekirdek/kurum-kurallari.ts';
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
  alinti: 'Alıntının tamamı.',
} as unknown as Deger;
const bas = (d: Deger, ek: Partial<KuralGorunumu> = {}, kisa = false) =>
  renderToStaticMarkup(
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
    />,
  );

describe('a rule on the screen', () => {
  it('has with the summary whom it binds, the article, the source, the day it was read and the quotation', () => {
    const html = bas(deger);
    for (const s of [UZUN, K.kimeHerkes, 'm. 7/2', 'https://ornek.example/y', '30 Aralık 2026', deger.alinti])
      expect(html).toContain(s);
    expect(html).not.toContain(K.sonucBasligi);
  });
  it('has the conditions under the summary, what follows from it, and the other articles', () => {
    const html = bas({
      ...deger,
      kosullar: ['Birinci koşul.'],
      sonuc: 'ilisik-kesilir',
      dayanaklar: [{ kaynak: 'y', madde: '9/1', alinti: 'İkinci alıntı.' }],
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
  it('names the institutes with a rule of their own, and quotes what an unclear cell rests on', () => {
    expect(bas(deger, { ayri: ['Fen Bilimleri Enstitüsü'] })).toContain('Fen Bilimleri Enstitüsü');
    const html = bas(deger, {
      degerler: [],
      sor: true,
      yok: {
        durum: 'belirsiz',
        neden: 'Nedeni.',
        enstituler: [],
        dayanaklar: [{ kaynak: 'y', madde: '9/1', alinti: 'İkinci alıntı.' }],
      },
    });
    for (const s of ['Nedeni.', 'İkinci alıntı.', K.sorulacak]) expect(html).toContain(s);
  });
});
