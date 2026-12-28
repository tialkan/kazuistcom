import { ADAYLAR, type Konum } from '../_cekirdek/konu.ts';

/**
 * One step of the page is one step of the browser's back button. The address holds the number of the question and nothing
 * else; which candidate it was is kept in the entry of the history, as the random name of the candidate.
 */
export const adimAdresi = (adim: number): string => `#${adim + 1}`;
export function adimOku(hash: string): number | null {
  const n = /^#([1-9])$/.exec(hash)?.[1];
  return n && Number(n) <= ADAYLAR + 1 ? Number(n) - 1 : null;
}
/** The place an entry of the history stands for; null for one this page did not write. */
export function konumOku(hash: string, durum: unknown): Konum | null {
  const adim = adimOku(hash);
  const aday = (durum as { konuAday?: unknown } | null)?.konuAday;
  return adim !== null && typeof aday === 'string' ? { aday, adim } : null;
}
export function adresYaz(k: Konum, yerine: boolean): void {
  const adres = location.pathname + location.search + adimAdresi(k.adim);
  const durum = { ...(yerine ? (history.state as object | null) : null), konuAday: k.aday };
  try {
    if (yerine) history.replaceState(durum, '', adres);
    else history.pushState(durum, '', adres);
  } catch {
    // WebKit refuses the hundredth new address in half a minute; the question changes all the same.
  }
}
