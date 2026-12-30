import { Children, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import byok from '@kazuist/i18n/tr/byok.json' with { type: 'json' };
import tr from '@kazuist/i18n/tr/kazu.json' with { type: 'json' };
import { kapaliHedef, KAPALI_SAYFA } from '../../../server/hesap-kapisi.ts';
import { anahtarSayfasiAcik, kazuYorumuAcik } from '../../(kabuk)/_kabuk/yayin.ts';
import FiyatlarSayfasi from '../../(kabuk)/fiyatlar/page.tsx';
import AnahtarSayfasi from '../../(anahtar)/hesap/yz-anahtari/page.tsx';
import Kazu from '../page.tsx';
import KazuYol from '../yol/page.tsx';
import { KazuyaSor } from './KazuyaSor.tsx';
import { YazimMasasi } from './YazimMasasi.tsx';
import { Yol } from './Yol.tsx';
import { YorumAyari } from './yorum-acik.tsx';

const ANAHTAR = '/hesap/yz-anahtari';
const URETIM = { NODE_ENV: 'production', KAZUIST_ENV: 'production' };
/** The release without accounts, with and without Kazu's comments. */
const yayin = (yorum: string) => {
  for (const [k, v] of Object.entries({ ...URETIM, KAZUIST_HESAP: '0', KAZUIST_KAZU_YORUM: yorum }))
    vi.stubEnv(k, v);
};
/** The setting a page hands to its client part. */
const verilen = (n: ReactNode, tur: unknown): unknown => {
  for (const c of Children.toArray(n)) {
    if (!isValidElement<{ children?: ReactNode; yorumAcik?: boolean }>(c)) continue;
    if (c.type === tur) return c.props.yorumAcik;
    const ic = verilen(c.props.children, tur);
    if (ic !== undefined) return ic;
  }
  return undefined;
};
vi.mock('next/headers', () => ({ headers: () => Promise.resolve(new Headers()) }));
beforeEach(() => vi.stubEnv('IYZICO_API_KEY', ''));
afterEach(() => vi.unstubAllEnvs());

describe("the switch of Kazu's comments (ADR-0049)", () => {
  it('is open unless told otherwise, and a mistyped value closes', () => {
    for (const v of [undefined, '', '1'])
      expect(kazuYorumuAcik({ ...URETIM, KAZUIST_KAZU_YORUM: v })).toBe(true);
    for (const v of ['0', ' 0', 'kapali', 'false', 'O'])
      expect(kazuYorumuAcik({ ...URETIM, KAZUIST_KAZU_YORUM: v }), v).toBe(false);
  });

  it('takes the key page with it, at the gate and on the page, unless accounts need it', async () => {
    yayin('');
    expect(kapaliHedef(ANAHTAR)).toBeNull();
    expect(renderToStaticMarkup(await AnahtarSayfasi())).toContain(byok.sayfa.baslik);
    yayin('0');
    for (const u of [ANAHTAR, `${ANAHTAR}/`, `${ANAHTAR}?_rsc=1`])
      expect(kapaliHedef(u), u).toBe(KAPALI_SAYFA);
    await expect(AnahtarSayfasi()).rejects.toThrow(/404/);
    expect(anahtarSayfasiAcik({ ...URETIM, KAZUIST_HESAP: '1', KAZUIST_KAZU_YORUM: '0' })).toBe(true);
  });

  it('leaves no offer and no link on the price page', () => {
    yayin('');
    expect(renderToStaticMarkup(<FiyatlarSayfasi />)).toContain(`href="${ANAHTAR}"`);
    yayin('0');
    const h = renderToStaticMarkup(<FiyatlarSayfasi />);
    expect(h).not.toContain(ANAHTAR);
    expect(h).not.toMatch(/yapay zek/i);
    expect(h).toContain('href="/kazu/yol"');
  });

  it('reaches the client part of both pages', async () => {
    for (const [deger, acik] of [
      ['0', false],
      ['', true],
    ] as const) {
      yayin(deger);
      expect(verilen(KazuYol(), Yol)).toBe(acik);
      expect(verilen(await Kazu(), YazimMasasi)).toBe(acik);
    }
  });

  it('leaves the fixed questions in a step and nothing of a comment, a stored one included', () => {
    yayin('0');
    const adim = () =>
      renderToStaticMarkup(
        <YorumAyari acik={kazuYorumuAcik()}>
          <KazuyaSor
            gorev="konu"
            alanlar={[]}
            baglam=""
            cevap={{
              yorumlar: [{ alan: 'a', alinti: 'eski yer', tur: 'eksik', metin: 'eski yorum' }],
              elenen: 0,
              is: 'eski iş',
              tarih: '2026-12-30',
              model: 'x',
            }}
            onCevap={() => {}}
          />
        </YorumAyari>,
      );
    const h = adim();
    expect(h).toContain(tr.kural.sorular.konu['1']);
    expect(h).not.toMatch(/eski |Kazu|<button|<a /);
    // Open, the section waits for the browser: only there the key and the rule are known.
    yayin('');
    expect(adim()).toBe('');
  });
});
