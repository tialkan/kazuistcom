import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/pratik.json';
import { bosDepo } from './_alan/depo.ts';
import { denemeyiBitir, yeniDeneme } from './_alan/deneme-oturumu.ts';
import { denemeKur } from './_alan/deneme.ts';
import { sentetikHavuz } from './_alan/test-verisi.ts';
import { DenemeSonucu } from './_bilesen/DenemeEkrani.tsx';

describe('exam result', () => {
  const T0 = Date.UTC(2026, 10, 7, 9, 0, 0);
  const havuz = sentetikHavuz();
  const plan = denemeKur(havuz, 1);
  const bitis = denemeyiBitir(bosDepo(new Date(T0)), plan, yeniDeneme(plan, 1, T0), T0 + 60_000);
  const html = (sureBitti: boolean) =>
    renderToStaticMarkup(
      <DenemeSonucu
        bitis={bitis}
        sureBitti={sureBitti}
        havuz={havuz}
        yeniden={() => {}}
        kimlik="t"
        kayitYok={false}
      />,
    );

  it('says that the time ran out only when the clock ended the exam', () => {
    expect(html(true)).toContain(tr.deneme.sureBitti);
    expect(html(false)).not.toContain(tr.deneme.sureBitti);
  });
});
