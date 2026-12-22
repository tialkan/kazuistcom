import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./_bilesen/useIlerleme.ts', () => ({
  useIlerleme: () => ({
    depo: { makale: ['a'], tez: [], kontrol: ['a'] },
    isaretle: () => undefined,
    temizle: () => undefined,
    kaydedilemedi: false,
  }),
}));

import { AdimListesi } from './_bilesen/AdimListesi.tsx';
import { IlerlemeOzeti } from './_bilesen/IlerlemeOzeti.tsx';
import { KontrolListesi } from './_bilesen/KontrolListesi.tsx';

/** docs/tespit/yazim-kurallari.md 125: the percent sign comes before the number in Turkish (%50). */
describe('guide progress percentage', () => {
  const adim = { baslik: 'x', aciklama: 'x', baglanti: null, araEtiket: null, dayanak: null };
  const madde = { etiket: 'x', metin: 'x', kural: null, baglanti: null };
  it.each([
    [
      'AdimListesi',
      <AdimListesi
        key="a"
        liste="makale"
        adimlar={[
          { id: 'a', no: 1, ...adim },
          { id: 'b', no: 2, ...adim },
        ]}
      />,
    ],
    [
      'KontrolListesi',
      <KontrolListesi
        key="k"
        maddeler={[
          { id: 'a', no: 1, ...madde },
          { id: 'b', no: 2, ...madde },
        ]}
      />,
    ],
    ['IlerlemeOzeti', <IlerlemeOzeti key="o" liste="kontrol" idler={['a', 'b']} durumSablonu="madde" />],
  ])('%s puts the sign before the number', (_ad, el) => {
    const m = renderToStaticMarkup(el);
    expect(m).toContain('%50');
    expect(m).not.toContain('50%');
  });
});
