import { kutu } from './taslak.ts';

/**
 * The day on which the student last said which semester it is. Kept in an entry of its own: it stays in this browser,
 * while the journey is copied to the account and to the backup. The number stands beside the day, so a journey that came
 * from somewhere else with another semester counts as one without a day.
 */
export const YARIYIL_GUNU = 'kazu.yariyil.v1';
/**
 * How long an answer holds. No calendar is guessed: the page does not know when a university starts its semester, so
 * after this time it only asks.
 */
export const SORMA_ARALIGI = 60;

export interface YariyilGunu {
  yariyil: number;
  /** ISO day of the answer; empty while there is none. */
  gun: string;
  /** ISO day on which it was last asked. */
  soruldu: string;
}
export const bugunIso = (an = new Date()): string => an.toLocaleDateString('sv');
const GUN = /^\d{4}-\d{2}-\d{2}$/;
const gecen = (once: string, bugun: string) => (Date.parse(bugun) - Date.parse(once)) / 86_400_000;

export function gunCoz(ham: string | null): YariyilGunu | null {
  try {
    const o = JSON.parse(ham ?? 'null') as Record<string, unknown> | null;
    const gun = (k: string) => (typeof o?.[k] === 'string' && GUN.test(o[k]) ? o[k] : '');
    return typeof o?.yariyil === 'number'
      ? { yariyil: o.yariyil, gun: gun('gun'), soruldu: gun('soruldu') }
      : null;
  } catch {
    return null;
  }
}
/**
 * Asked when nobody said it, or long ago. Shown once, answered or not, it stays away as long as an answer would. A clock
 * that was put back asks nothing.
 */
export function yariyilSorulur(k: YariyilGunu | null, yariyil: number, bugun: string): boolean {
  if (k?.soruldu === bugun) return false;
  if (!k || k.yariyil !== yariyil) return true;
  const son = k.soruldu > k.gun ? k.soruldu : k.gun;
  return !son || gecen(son, bugun) >= SORMA_ARALIGI;
}

const yaz = (k: YariyilGunu): boolean => {
  try {
    const d = kutu();
    d?.setItem(YARIYIL_GUNU, JSON.stringify(k));
    return !!d;
  } catch {
    return false;
  }
};
const oku = () => {
  try {
    return gunCoz(kutu()?.getItem(YARIYIL_GUNU) ?? null);
  } catch {
    return null;
  }
};
/** The student has just said it: in the setup, in a change of the programme or as an answer to the question. */
export const yariyilSoylendi = (yariyil: number): boolean =>
  yaz({ yariyil, gun: bugunIso(), soruldu: bugunIso() });
export const sorulsunMu = (yariyil: number): boolean => yariyilSorulur(oku(), yariyil, bugunIso());
/** False where nothing can be stored: the question would come back with every visit, so it is not asked. */
export function sorulduYaz(yariyil: number): boolean {
  const k = oku();
  return yaz({ yariyil, gun: k?.yariyil === yariyil ? k.gun : '', soruldu: bugunIso() });
}
