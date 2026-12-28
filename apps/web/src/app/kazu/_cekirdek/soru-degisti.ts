/**
 * The research question has changed after the method, the plan or a permission was written for it. `alanYaz` keeps the
 * question they rest on the first time it is touched (`SORU_DAYANAGI`); this only compares.
 */
import { alanYaz, izinYazili, SORU_DAYANAGI, soruyaBagli, type Yolculuk } from './yolculuk.ts';

const KUCUK = new Set(['ve', 'ile', 'ya', 'da', 'de', 'ki', 'bir', 'mi', 'mı', 'mu', 'mü']);
const sozcukler = (s: string) =>
  (s.toLocaleLowerCase('tr-TR').match(/[\p{L}\p{N}]+/gu) ?? []).filter((x) => !KUCUK.has(x));

function uzaklik(a: string, b: string): number {
  let once = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const satir = [i];
    for (let j = 1; j <= b.length; j++)
      satir.push(
        Math.min(
          (once[j] ?? 0) + 1,
          (satir[j - 1] ?? 0) + 1,
          (once[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
        ),
      );
    once = satir;
  }
  return once[b.length] ?? 0;
}
/** One letter can turn a verb into its negative ("etkileniyor", "etkilenmiyor"); that is no slip of the pen. */
const olumsuz = (s: string) => (s.match(/m[aeıiuü]/gu) ?? []).length;
const yazimFarki = (a: string, b: string) =>
  a === b ||
  (Math.min(a.length, b.length) >= 4 &&
    !/\d/.test(a + b) &&
    a[0] === b[0] &&
    olumsuz(a) === olumsuz(b) &&
    uzaklik(a, b) <= 1);

/** A word was added, taken out or replaced. Letter case, punctuation, order and a slip in one letter are not a change. */
export function soruFarkli(eski: string, yeni: string): boolean {
  const kalan = sozcukler(yeni);
  for (const s of sozcukler(eski)) {
    const tam = kalan.indexOf(s);
    const i = tam >= 0 ? tam : kalan.findIndex((x) => yazimFarki(s, x));
    if (i < 0) return true;
    kalan.splice(i, 1);
  }
  return kalan.length > 0;
}

/** The old question, and whether a permission was written for it; null when there is nothing to say. */
export function soruDegisti(y: Yolculuk): { eski: string; izin: boolean } | null {
  const eski = (y.alanlar[SORU_DAYANAGI] ?? '').trim();
  const yeni = (y.alanlar['konu.soru'] ?? '').trim();
  return eski && yeni && soruyaBagli(y) && soruFarkli(eski, yeni) ? { eski, izin: izinYazili(y) } : null;
}
/** Said once: the next change is measured from the question of today. */
export const gozdenGecirdi = (y: Yolculuk): Yolculuk => alanYaz(y, SORU_DAYANAGI, '');
