import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { moduller } from '../src/app/(kabuk)/_kabuk/rotalar.ts';
import { gorunenModuller, kapatilabilirModuller, yolGizli } from '../src/app/(kabuk)/_kabuk/yayin.ts';
import { hukukiMetinler } from '../src/app/(kabuk)/_hukuki/yukle.ts';
import {
  hukukiAdresler,
  sayfaDosyasi,
  siteHaritasiAdresleri,
  siteHaritasiDisiModuller,
} from '../src/app/(seo)/_seo/adresler.ts';
import {
  aramaBotlari,
  corpusYollari,
  egitimBotlari,
  ozelYollar,
  robotsKurallari,
  siteHaritasi,
} from '../src/app/(seo)/_seo/kurallar.ts';
import { temelMetadata } from '../src/app/(seo)/_seo/metadata.ts';
import { indekslenebilir, robotsYonergesi, siteKoku } from '../src/app/(seo)/_seo/ortam.ts';
import { proxy } from '../src/proxy.ts';

const uretim = {
  NODE_ENV: 'production',
  KAZUIST_ENV: 'production',
  APP_URL: 'https://kazuist.com',
  KAZUIST_DIZIN: '1',
};
/** Launch day: production, but not yet open to search engines (ADR-0049). */
const kapaliUretim = { ...uretim, KAZUIST_DIZIN: '' };
const appKok = fileURLToPath(new URL('../src/app', import.meta.url));
const dosya = (yol: string) => readFileSync(fileURLToPath(new URL(yol, import.meta.url)), 'utf8');

/** Addresses removed by ADR-0032 (Ek H rows 2-11 and /en): they answer 404 and must never be advertised. */
const kaldirilanIngilizceYollar = [
  '/en',
  '/problem',
  '/how-it-works',
  '/evaluation',
  '/partner',
  '/about',
  '/legal/notice',
  '/legal/privacy',
  '/legal/cookies',
  '/legal/ai',
  '/legal/accessibility',
];

type Kural = { userAgent?: string | string[]; allow?: string | string[]; disallow?: string | string[] };
const kurallar = (env: Record<string, string | undefined>): Kural[] => {
  const r = robotsKurallari(env).rules;
  return Array.isArray(r) ? r : [r];
};
const grup = (k: Kural[], bot: string) =>
  k.find((x) => (Array.isArray(x.userAgent) ? x.userAgent : [x.userAgent]).includes(bot));
const liste = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

describe('noindex is the default', () => {
  it('stays closed for every environment that is not confirmed production', () => {
    const kapali: Record<string, string | undefined>[] = [
      {},
      { NODE_ENV: 'production' },
      { NODE_ENV: 'production', KAZUIST_ENV: 'production' },
      { NODE_ENV: 'production', KAZUIST_ENV: 'staging', APP_URL: 'https://staging.kazuist.com' },
      { NODE_ENV: 'production', KAZUIST_ENV: 'production', APP_URL: 'https://staging.kazuist.com' },
      { NODE_ENV: 'production', KAZUIST_ENV: 'production', APP_URL: 'http://kazuist.com' },
      { NODE_ENV: 'production', KAZUIST_ENV: 'production', APP_URL: 'https://www.kazuist.com' },
      { NODE_ENV: 'production', KAZUIST_ENV: 'production', APP_URL: 'bu bir adres degil' },
      { NODE_ENV: 'development', KAZUIST_ENV: 'production', APP_URL: 'https://kazuist.com' },
      { NODE_ENV: 'test', KAZUIST_ENV: 'production', APP_URL: 'https://kazuist.com' },
      { NODE_ENV: 'production', KAZUIST_ENV: 'Production', APP_URL: 'https://kazuist.com' },
    ];
    for (const env of [
      ...kapali.map((e) => ({ ...e, KAZUIST_DIZIN: '1' })),
      ...[undefined, '', '0', 'true', ' 1'].map((KAZUIST_DIZIN) => ({ ...uretim, KAZUIST_DIZIN })),
    ]) {
      expect(indekslenebilir(env), JSON.stringify(env)).toBe(false);
      expect(robotsYonergesi(env)).toEqual({ index: false, follow: false });
      expect(temelMetadata(env).robots).toEqual({ index: false, follow: false });
    }
  });

  it('opens only when KAZUIST_DIZIN, NODE_ENV, KAZUIST_ENV and the production host agree', () => {
    expect(indekslenebilir(uretim)).toBe(true);
    expect(robotsYonergesi(uretim)).toEqual({ index: true, follow: true });
    expect(temelMetadata(uretim).robots).toEqual({ index: true, follow: true });
  });

  it('reads the process environment when no argument is given, and the test run is closed', () => {
    expect(indekslenebilir()).toBe(false);
    expect(temelMetadata().robots).toEqual({ index: false, follow: false });
  });

  it('keeps the root layout free of an unconditional robots value', () => {
    const layout = dosya('../src/app/layout.tsx');
    expect(layout).toContain('temelMetadata()');
    expect(layout).not.toMatch(/robots\s*:/);
  });
});

describe('site metadata', () => {
  it('sets metadataBase, the title template and a relative canonical, with no hreflang', () => {
    const m = temelMetadata(uretim);
    expect(String(m.metadataBase)).toBe('https://kazuist.com/');
    expect(m.title).toEqual({ template: '%s | Kazuist', default: 'Kazuist' });
    expect(m.alternates).toEqual({ canonical: './' });
    expect(m.alternates).not.toHaveProperty('languages');
  });

  it('declares Turkish OpenGraph and the large Twitter card; the image comes from app/opengraph-image.tsx', () => {
    const m = temelMetadata(uretim);
    expect(m.openGraph).toMatchObject({ type: 'website', siteName: 'Kazuist', locale: 'tr_TR' });
    // the image is a file convention route, so the metadata must not list a second one
    expect(m.openGraph).not.toHaveProperty('images');
    expect(m.twitter).toMatchObject({ card: 'summary_large_image' });
    expect(
      readFileSync(fileURLToPath(new URL('../src/app/opengraph-image.tsx', import.meta.url)), 'utf8'),
    ).toContain('export default');
  });

  it('uses the configured origin in staging and localhost without APP_URL', () => {
    expect(siteKoku({ APP_URL: 'https://staging.kazuist.com/' })).toBe('https://staging.kazuist.com');
    expect(siteKoku({})).toBe('http://localhost:3000');
    expect(siteKoku({ APP_URL: 'ftp://x' })).toBe('http://localhost:3000');
  });
});

describe('the X-Robots-Tag header (src/proxy.ts)', () => {
  afterEach(() => vi.unstubAllEnvs());
  const baslik = (env: Record<string, string>) => {
    for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
    return proxy(new NextRequest('https://kazuist.com/kazu')).headers.get('x-robots-tag');
  };
  it('says noindex on every page while closed, and nothing once open', () => {
    expect(baslik({})).toBe('noindex, nofollow');
    expect(baslik(kapaliUretim)).toBe('noindex, nofollow');
    expect(baslik(uretim)).toBeNull();
  });
});

describe('robots.txt policy', () => {
  it('lets every bot in to read the noindex while closed, and lists no sitemap', () => {
    for (const env of [
      {},
      kapaliUretim,
      { NODE_ENV: 'production', KAZUIST_ENV: 'staging', APP_URL: 'https://s.kazuist.com' },
    ]) {
      const r = robotsKurallari(env);
      expect(r.rules).toEqual({ userAgent: '*', allow: '/' });
      expect(r.sitemap).toBeUndefined();
      expect(siteHaritasi(env)).toEqual([]);
    }
  });

  it('allows the search and citation bots in production and points at the sitemap', () => {
    const r = robotsKurallari(uretim);
    expect(r.sitemap).toBe('https://kazuist.com/sitemap.xml');
    const k = kurallar(uretim);
    for (const bot of aramaBotlari) {
      const g = grup(k, bot);
      expect(g, bot).toBeDefined();
      expect(liste(g?.allow)).toEqual(['/']);
      expect(liste(g?.disallow)).toEqual([...ozelYollar]);
      for (const yol of corpusYollari) expect(liste(g?.disallow)).not.toContain(yol);
    }
    expect(aramaBotlari).toEqual([
      'OAI-SearchBot',
      'ChatGPT-User',
      'PerplexityBot',
      'Perplexity-User',
      'Claude-SearchBot',
      'Claude-User',
      'Googlebot',
      'Bingbot',
    ]);
  });

  it('blocks the training bots on corpus pages only, not site wide', () => {
    const k = kurallar(uretim);
    for (const bot of egitimBotlari) {
      const g = grup(k, bot);
      expect(g, bot).toBeDefined();
      expect(liste(g?.allow)).toEqual(['/']);
      for (const yol of corpusYollari) expect(liste(g?.disallow)).toContain(yol);
      expect(liste(g?.disallow)).not.toContain('/');
    }
    expect([...egitimBotlari]).toEqual(['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot']);
  });

  it('keeps the API, admin and payment paths closed for every group', () => {
    for (const g of kurallar(uretim)) for (const yol of ozelYollar) expect(liste(g.disallow)).toContain(yol);
  });

  it('never disallows the whole site in production and covers every bot exactly once', () => {
    const k = kurallar(uretim);
    for (const g of k) expect(liste(g.disallow)).not.toContain('/');
    const adlar = k.flatMap((g) => liste(g.userAgent));
    expect(new Set(adlar).size).toBe(adlar.length);
  });
});

describe('sitemap', () => {
  const harita = siteHaritasi(uretim);
  const yollar = harita.map((e) => new URL(e.url).pathname);

  it('lists absolute production URLs without duplicates, query strings or trailing slashes', () => {
    expect(harita.length).toBeGreaterThan(15);
    for (const e of harita) {
      const u = new URL(e.url);
      expect(u.origin).toBe('https://kazuist.com');
      expect(u.search).toBe('');
      expect(u.hash).toBe('');
      if (u.pathname !== '/') expect(u.pathname.endsWith('/')).toBe(false);
    }
    expect(new Set(yollar).size).toBe(yollar.length);
    expect(yollar[0]).toBe('/');
  });

  it('lists no English address removed by ADR-0032 and no hreflang alternates', () => {
    for (const yol of kaldirilanIngilizceYollar) {
      expect(yollar, yol).not.toContain(yol);
      expect(
        yollar.some((y) => y.startsWith(`${yol}/`)),
        yol,
      ).toBe(false);
    }
    expect(yollar.some((y) => y.startsWith('/legal'))).toBe(false);
    expect(yollar.some((y) => y.startsWith('/en/'))).toBe(false);
    for (const e of harita) expect(e).not.toHaveProperty('alternates');
  });

  it('keeps the protected Turkish Casuist pages and leaves out /eski and the 301 sources', () => {
    for (const yol of [
      '/tr',
      '/tr/sorun',
      '/tr/nasil-calisir',
      '/tr/degerlendirme',
      '/tr/ortak',
      '/tr/hakkinda',
    ]) {
      expect(yollar).toContain(yol);
    }
    expect(yollar).not.toContain('/eski');
    expect(yollar.some((y) => y.startsWith('/tr/hukuki'))).toBe(false);
  });

  it('follows rotalar.ts and yayin.ts: every module shown in production is listed unless explicitly excluded', () => {
    for (const { href } of gorunenModuller(uretim)) {
      if (siteHaritasiDisiModuller.has(href)) expect(yollar, href).not.toContain(href);
      else expect(yollar, href).toContain(href);
    }
    expect(yollar).not.toContain('/kaydettiklerim');
  });

  it('leaves out the modules production does not show yet, with all their pages (narrowed launch)', () => {
    for (const yol of ['/pratik', '/pratik/hmgs', '/kalemcik', '/atif-agi']) {
      expect(yollar, yol).not.toContain(yol);
    }
    expect(yollar.some((y) => yolGizli(y, uretim))).toBe(false);
    for (const yol of ['/ara', '/yazma', '/yazma/sablon', '/rehberler', '/tespit'])
      expect(yollar).toContain(yol);
  });

  it('lists every module outside production and the ones KAZUIST_MODULLER opens in production', () => {
    const gelistirme = siteHaritasiAdresleri({ APP_URL: 'https://kazuist.com' }).map((a) => a.yol);
    for (const { href } of moduller) {
      if (!siteHaritasiDisiModuller.has(href)) expect(gelistirme, href).toContain(href);
    }
    expect(gelistirme).toContain('/kalemcik');
    const acik = siteHaritasi({ ...uretim, KAZUIST_MODULLER: 'pratik' }).map((e) => new URL(e.url).pathname);
    expect(acik).toContain('/pratik');
    expect(acik).toContain('/pratik/hmgs');
    expect(acik).not.toContain('/atif-agi');
  });

  it('lists only pages that exist in the app', () => {
    for (const yol of yollar) expect(sayfaDosyasi(yol, appKok), yol).not.toBeNull();
    expect(sayfaDosyasi('/problem', appKok)).toBeNull();
    expect(sayfaDosyasi('/en', appKok)).toBeNull();
    expect(sayfaDosyasi('/legal/notice', appKok)).toBeNull();
  });

  it('lists the three pages of the product, and no page on the list says noindex by itself', () => {
    for (const yol of ['/kazu', '/kazu/yol', '/kazu/konu']) expect(yollar).toContain(yol);
    for (const yol of yollar.filter((y) => !y.startsWith('/hukuki/')))
      expect(readFileSync(sayfaDosyasi(yol, appKok) ?? '', 'utf8'), yol).not.toMatch(/index:\s*false/);
    const anahtar = readFileSync(sayfaDosyasi('/hesap/yz-anahtari', appKok) ?? '', 'utf8');
    expect(anahtar).toMatch(/index:\s*false/);
  });

  it('lists no account, payment, admin or draft-only legal page', () => {
    for (const yol of yollar) {
      expect(yol).not.toMatch(/^\/(hesap|giris|kayit|odeme|yonetim|api|bakim)(\/|$)/);
    }
    expect(yollar).toContain('/hukuki');
    for (const m of hukukiMetinler())
      if (m.fm.status === 'taslak') expect(yollar, m.fm.slug).not.toContain(m.fm.route);
  });

  it('lists the published legal texts: nine without accounts, the five about accounts and sales with them', () => {
    const yayinda = hukukiMetinler().map((m) => ({
      ...m,
      ham: 'Metin.',
      fm: { ...m.fm, status: 'yayinda' as const },
    }));
    const adresler = (env: Record<string, string>) => hukukiAdresler(env, yayinda).map((a) => a.yol);
    const hesapsiz = adresler(uretim);
    expect(hesapsiz).toEqual(
      [
        'aydinlatma',
        'basvuru',
        'cerezler',
        'erisilebilirlik',
        'gizlilik',
        'kaldirma',
        'kosullar',
        'uyari',
        'yapay-zeka',
      ].map((s) => `/hukuki/${s}`),
    );
    expect(adresler({ ...uretim, KAZUIST_HESAP: '1' }).filter((y) => !hesapsiz.includes(y))).toEqual(
      ['abonelik', 'acik-riza', 'iade-ve-kredi', 'mesafeli-satis', 'on-bilgilendirme'].map(
        (s) => `/hukuki/${s}`,
      ),
    );
  });

  it('never invents a modification date', () => {
    for (const e of harita) {
      if (e.lastModified !== undefined) expect(Number.isNaN(new Date(e.lastModified).getTime())).toBe(false);
    }
    expect(harita.find((e) => e.url === 'https://kazuist.com/ara')?.lastModified).toBeUndefined();
  });

  it('is empty on another origin, which is never open to search engines', () => {
    expect(siteHaritasi({ ...uretim, APP_URL: 'https://staging.kazuist.com' })).toEqual([]);
  });
});

describe('llms.txt', () => {
  const metin = dosya('../public/llms.txt');
  const baglantilar = [...metin.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => new URL(m[1] ?? ''));

  it('is Turkish only, with no em dash and no English address', () => {
    expect(metin).not.toContain(String.fromCharCode(0x2014));
    expect(metin.startsWith('# Kazuist')).toBe(true);
    for (const yol of kaldirilanIngilizceYollar) {
      expect(baglantilar.map((u) => u.pathname)).not.toContain(yol);
    }
    expect(baglantilar.some((u) => u.pathname.startsWith('/legal'))).toBe(false);
  });

  it('links only production pages that exist in the app', () => {
    expect(baglantilar.length).toBeGreaterThan(5);
    for (const u of baglantilar) {
      expect(u.origin).toBe('https://kazuist.com');
      expect(sayfaDosyasi(u.pathname, appKok), u.pathname).not.toBeNull();
    }
  });

  it('links no module that production does not show yet (yayin.ts)', () => {
    // Also with every module closed that a launch can close (ADR-0047): a static file cannot follow the flag.
    const dar = { ...uretim, KAZUIST_MODULLER: kapatilabilirModuller.map((m) => `-${m}`).join(',') };
    for (const u of baglantilar) {
      expect(yolGizli(u.pathname, uretim), u.pathname).toBe(false);
      expect(yolGizli(u.pathname, dar), u.pathname).toBe(false);
    }
  });

  it('names the same bots as robots.txt', () => {
    for (const bot of [...aramaBotlari, ...egitimBotlari]) expect(metin).toContain(bot);
  });
});
