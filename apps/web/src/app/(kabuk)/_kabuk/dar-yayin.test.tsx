import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ortak } from '@kazuist/i18n';
import { siteHaritasiAdresleri } from '../../(seo)/_seo/adresler.ts';
import Home from '../../page.tsx';
import { GET as yazimKurallari } from '../../tespit/yazim-kurallari.md/route.ts';
import { Bulunamadi } from './Bulunamadi.tsx';
import { Kabuk } from './Kabuk.tsx';
import {
  ertelenenModuller,
  gizliModuller,
  gorunenModuller,
  kapatilabilirModuller,
  yolGizli,
} from './yayin.ts';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
vi.mock('./Hedefim.tsx', () => ({ Hedefim: () => null }));
afterEach(() => vi.unstubAllEnvs());

const uretim = { NODE_ENV: 'production', KAZUIST_ENV: 'production' };
const ac = (moduller: string) => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('KAZUIST_ENV', 'production');
  vi.stubEnv('KAZUIST_MODULLER', moduller);
};
const t = ortak();

/** Everything a visitor can click on the shell, the home page and the not found page. */
const yuzeyler = () =>
  [
    renderToStaticMarkup(<Kabuk oturum={null}>x</Kabuk>),
    renderToStaticMarkup(<Home />),
    renderToStaticMarkup(<Bulunamadi />),
  ].join('\n');
const haritada = (kok: string, env: Record<string, string | undefined>) =>
  siteHaritasiAdresleri(env).some(({ yol }) => yol === kok || yol.startsWith(`${kok}/`));

/** The value the first launch runs with, read from the file the server is started from. */
const yayinDegeri =
  /KAZUIST_MODULLER: \$\{KAZUIST_MODULLER:-([^}]*)\}/.exec(
    readFileSync(
      fileURLToPath(new URL('../../../../../../infra/docker-compose.launch.yml', import.meta.url)),
      'utf8',
    ),
  )?.[1] ?? '';
/** /kaydettiklerim is a signed in page and never in the sitemap. */
const haritaliMi = (m: string) => m !== 'kaydettiklerim';

describe('a launch can leave /ara, /yazma, /tespit and /kaydettiklerim out', () => {
  it('shows all four by default, also when the deferred modules are opened', () => {
    for (const env of [uretim, { ...uretim, KAZUIST_MODULLER: 'hepsi' }])
      for (const m of kapatilabilirModuller) {
        expect(yolGizli(`/${m}`, env), m).toBe(false);
        expect(haritada(`/${m}`, env), m).toBe(haritaliMi(m));
      }
  });

  it.each(kapatilabilirModuller)('hides %s alone, with its pages, from every surface', (m) => {
    const env = { ...uretim, KAZUIST_MODULLER: `-${m}` };
    expect(yolGizli(`/${m}`, env)).toBe(true);
    expect(yolGizli(`/${m}/alt`, env)).toBe(true);
    expect(haritada(`/${m}`, env)).toBe(false);
    ac(`-${m}`);
    const html = yuzeyler();
    expect(html).not.toMatch(new RegExp(`href="/${m}["/?#]`));
    for (const oteki of kapatilabilirModuller.filter((x) => x !== m)) {
      expect(yolGizli(`/${oteki}`, env), oteki).toBe(false);
      expect(haritada(`/${oteki}`, env), oteki).toBe(haritaliMi(oteki));
      expect(html, oteki).toContain(`href="/${oteki}"`);
    }
  });

  it('the launch file closes exactly these four, and nothing links to a closed module', async () => {
    const env = { ...uretim, KAZUIST_MODULLER: yayinDegeri };
    expect([...gizliModuller(env)].sort()).toEqual([...ertelenenModuller, ...kapatilabilirModuller].sort());
    expect(gorunenModuller(env).map((m) => m.href)).toEqual(['/kazu', '/rehberler']);
    ac(yayinDegeri);
    const rehberler = await Promise.all([
      import('../../rehberler/page.tsx'),
      import('../../rehberler/makale/page.tsx'),
      import('../../rehberler/tez/page.tsx'),
      import('../../rehberler/kontrol-listesi/page.tsx'),
      import('../../rehberler/etik/page.tsx'),
      import('../../rehberler/zotero-endnote/page.tsx'),
      import('../fiyatlar/page.tsx'),
    ]);
    const html = [yuzeyler(), ...rehberler.map((m) => renderToStaticMarkup(<m.default />))].join('\n');
    for (const [, yol] of html.matchAll(/(?:href|action)="(\/[^"#?]*)/g))
      expect(yolGizli(yol ?? '', env), yol).toBe(false);
    // The sentence goes with its link: nobody is sent to a page by name either.
    expect(html).not.toMatch(/iz denetleyici|Kazuist yazım kural|Kaydettiklerim|Kaynaklı özet/i);
  });

  it('hides several at once, next to opened modules, and ignores unknown names', () => {
    const env = { ...uretim, KAZUIST_MODULLER: 'pratik, -ara , -tespit,-bilinmeyen,-pratik' };
    expect([...gizliModuller(env)].sort()).toEqual(['ara', 'atif-agi', 'kalemcik', 'tespit']);
    expect([...gizliModuller({ ...uretim, KAZUIST_MODULLER: 'hepsi,-yazma' })]).toEqual(['yazma']);
    expect(gizliModuller({ KAZUIST_MODULLER: '-ara' }).size).toBe(0);
  });

  it('answers 404 under each root: a layout for the pages, the handler itself for the download', () => {
    const app = fileURLToPath(new URL('../../', import.meta.url));
    for (const m of kapatilabilirModuller) {
      const dosya = `${app}${m}/layout.tsx`;
      expect(existsSync(dosya), dosya).toBe(true);
      const metin = readFileSync(dosya, 'utf8');
      expect(metin).toContain(`modulGorunur('${m}')`);
      expect(metin).toContain('notFound()');
    }
    expect(yazimKurallari().status).toBe(200);
    ac('-tespit');
    expect(yazimKurallari().status).toBe(404);
  });

  it('the not found page does not promise a search box that is hidden', () => {
    ac('-ara');
    const html = renderToStaticMarkup(<Bulunamadi />);
    expect(html).toContain(t.durum.bulunamadiAramasiz);
    expect(html).not.toContain(t.durum.bulunamadiAciklama);
  });
});

it('the home page leads to the product in one click, the journey first', () => {
  const html = renderToStaticMarkup(<Home />);
  expect([...html.matchAll(/href="(\/kazu[^"]*)"/g)].map((m) => m[1])).toEqual([
    '/kazu/yol',
    '/kazu',
    '/kazu/konu',
  ]);
  expect(html).toContain(t.anahtarsiz);
});

it('the journey stands before the desk in the tabs, the footer and on the not found page', () => {
  for (const moduller of ['', yayinDegeri]) {
    ac(moduller);
    const kabuk = renderToStaticMarkup(<Kabuk oturum={null}>x</Kabuk>);
    const [ust, alt] = kabuk.split('<main');
    for (const parca of [ust, alt])
      expect([...(parca ?? '').matchAll(/href="(\/kazu[^"]*)"/g)].map((m) => m[1])).toEqual([
        '/kazu/yol',
        '/kazu',
      ]);
    expect(renderToStaticMarkup(<Bulunamadi />)).toContain('href="/kazu/yol"');
  }
});
