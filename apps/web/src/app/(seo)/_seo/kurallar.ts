import type { MetadataRoute } from 'next';
import { siteHaritasiAdresleri } from './adresler.ts';
import { indekslenebilir, siteKoku, type SeoEnv } from './ortam.ts';

/** Search and citation bots allowed in production (plan 13.2/6). */
export const aramaBotlari = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Perplexity-User',
  'Claude-SearchBot',
  'Claude-User',
  'Googlebot',
  'Bingbot',
] as const;

/** Training bots kept out of the corpus pages (plan 13.2/6; the reason is database labour, FSEK ek m.8). */
export const egitimBotlari = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot'] as const;

/** Corpus page prefixes of plan 13.1: legislation, decisions, institution decisions, article records. */
export const corpusYollari = ['/mevzuat/', '/karar/', '/kurum-karari/', '/makale/'] as const;

/** Never crawled by anyone: the API, the admin panel and the payment flow. */
export const ozelYollar = ['/api/', '/yonetim', '/odeme'] as const;

export function robotsKurallari(env: SeoEnv = process.env): MetadataRoute.Robots {
  // While the site is closed to search engines every page says noindex, and a bot has to be let in to read that: an address
  // it may not fetch can still be listed by the links to it.
  if (!indekslenebilir(env)) return { rules: { userAgent: '*', allow: '/' } };
  // A bot with its own group ignores the `*` group, so each group repeats the private paths.
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: [...ozelYollar] },
      { userAgent: [...aramaBotlari], allow: '/', disallow: [...ozelYollar] },
      { userAgent: [...egitimBotlari], allow: '/', disallow: [...ozelYollar, ...corpusYollari] },
    ],
    sitemap: `${siteKoku(env)}/sitemap.xml`,
  };
}

/**
 * The public pages, without the modules production does not show yet (yayin.ts); empty while the site is closed to search
 * engines, because every page then says noindex.
 */
export function siteHaritasi(env: SeoEnv = process.env): MetadataRoute.Sitemap {
  if (!indekslenebilir(env)) return [];
  const koku = siteKoku(env);
  return siteHaritasiAdresleri(env).map(({ yol, lastModified }) => ({
    url: yol === '/' ? koku : `${koku}${yol}`,
    ...(lastModified ? { lastModified } : {}),
  }));
}
