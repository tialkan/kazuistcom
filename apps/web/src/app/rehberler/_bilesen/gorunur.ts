import { yolGizli } from '../../(kabuk)/_kabuk/yayin.ts';
import type { AdimGorunumu } from './metin.ts';

/**
 * Drops links to modules this launch leaves out (yayin.ts, ADR-0047). Server side only: the flag is an environment
 * variable, so the pages call these and the client components get the result as props.
 */
export const acikBaglanti = <B extends { href: string }>(b: B | null | undefined): B | null =>
  b && !yolGizli(new URL(b.href, 'http://x').pathname) ? b : null;

export const acikAdim = (a: AdimGorunumu): AdimGorunumu => ({
  ...a,
  baglanti: acikBaglanti(a.baglanti),
  araEtiket: yolGizli('/ara') ? null : a.araEtiket,
});
