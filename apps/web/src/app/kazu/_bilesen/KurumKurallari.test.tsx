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
const bas = (d: Deger, ek: Partial<KuralGorunumu> = {}) =>
  renderToStaticMarkup(
    <Kural
      g={{ alan: 'dersSuresi', degerler: [d], eksikler: [], yok: null, ulusal: null, sor: false, ...ek }}
      u={u}
    />,
  );

describe('a rule on the screen', () => {
  it('has with the summary whom it binds, the article, the source, the day it was read and the quotation', () => {
    const html = bas(deger);
    for (const s of [UZUN, K.kimeHerkes, 'm. 7/2', 'https://ornek.example/y', '30 Aralık 2026', deger.alinti])
      expect(html).toContain(s);
    expect(html).not.toContain(K.sonucBasligi);
  });
  it('has the further conditions and what follows as large as the summary, and the other articles', () => {
    const html = bas({
      ...deger,
      kosullar: ['Ortalamanız en az 3,00 olur.'],
      sonuc: 'ilisik-kesilir',
      dayanaklar: [{ kaynak: 'y', madde: '9/1', alinti: 'İkinci alıntı.' }],
    });
    expect(html).toMatch(/<ul class="kural__ozet"><li>Ortalamanız en az 3,00 olur\.<\/li>/);
    expect(html).toContain(
      `<p class="kural__ozet"><strong>${K.sonucBasligi}</strong> ${K.sonuc['ilisik-kesilir']}`,
    );
    expect(html).toContain('m. 9/1');
    expect(html).toContain('İkinci alıntı.');
  });
});
