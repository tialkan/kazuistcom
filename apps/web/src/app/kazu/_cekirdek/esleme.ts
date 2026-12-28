/**
 * Which data, instrument and analysis answer which small question. The rows live in the journey's own fields, keyed by a
 * number that never moves, so changing one question does not carry the cells of another. The product fills no cell.
 */
import { alanYaz, type Yolculuk } from './yolculuk.ts';

export const HUCRELER = ['soru', 'veri', 'arac', 'cozum'] as const;
export type Hucre = (typeof HUCRELER)[number];
export interface EslemeSatiri extends Record<Hucre, string> {
  no: number;
}
export const eslemeAnahtari = (no: number, h: Hucre) => `oneri.esleme.${no}.${h}`;
const ANAHTAR = /^oneri\.esleme\.(\d{1,3})\.(?:soru|veri|arac|cozum)$/;

/** The rows with something written in them, in the order they were added. */
export function eslemeSatirlari(y: Yolculuk): EslemeSatiri[] {
  const nolar = new Set(
    Object.entries(y.alanlar).flatMap(([k, v]) => {
      const no = ANAHTAR.exec(k)?.[1];
      return no && v.trim() ? [Number(no)] : [];
    }),
  );
  return [...nolar].sort((a, b) => a - b).map((no) => satir(y, no));
}
export const satir = (y: Yolculuk, no: number): EslemeSatiri => {
  const oku = (h: Hucre) => y.alanlar[eslemeAnahtari(no, h)] ?? '';
  return { no, soru: oku('soru'), veri: oku('veri'), arac: oku('arac'), cozum: oku('cozum') };
};
export const bosHucreler = (s: EslemeSatiri): Hucre[] => HUCRELER.filter((h) => !s[h].trim());
/** Open jobs: cells left empty in rows that were begun. A student who does not use the rows has none. */
export const eslemeBosu = (y: Yolculuk): number =>
  eslemeSatirlari(y).reduce((n, s) => n + bosHucreler(s).length, 0);
export const yeniSatirNo = (nolar: readonly number[]): number => Math.max(0, ...nolar) + 1;

/** The student's own small questions, one row for each line, word for word. Only into an empty mapping. */
export function altSorulariAl(y: Yolculuk): Yolculuk {
  if (eslemeSatirlari(y).length) return y;
  return altSorular(y).reduce((o, s, i) => alanYaz(o, eslemeAnahtari(i + 1, 'soru'), s), y);
}
export const altSorular = (y: Yolculuk): string[] =>
  (y.alanlar['konu.alt'] ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
export const satirSil = (y: Yolculuk, no: number): Yolculuk =>
  HUCRELER.reduce((o, h) => alanYaz(o, eslemeAnahtari(no, h), ''), y);
