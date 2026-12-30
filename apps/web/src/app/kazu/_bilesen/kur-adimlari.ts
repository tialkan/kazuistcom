/**
 * The order of the setup questions, which of them is still open, and the count of the semesters. Pure functions without
 * the rules of the journey, so that the first screen does not download them.
 */
import type { Disiplin } from '../_cekirdek/disiplin.ts';
import type { AsamaId, Duzey } from '../_cekirdek/yolculuk.ts';
import type { Kurum } from './kurum.ts';

/** The answers so far; null where nothing was answered, because no answer is ready made. */
export interface KurDurumu {
  /** There is no topic yet, or the student is not sure of it. */
  konusuz: boolean | null;
  duzey: Duzey | null;
  yariyil: number | null;
  sayilmayan: number | 'bilinmiyor' | null;
  /** `gecildi`: asked, and passed by. */
  disiplin: Disiplin | 'gecildi' | null;
  kurum: Kurum;
  /** The three questions about the university that were passed by. */
  kurumGecildi: readonly (keyof Kurum)[];
  bitenler: readonly AsamaId[];
  bitenlerSoruldu: boolean;
}
export const BOS_DURUM: KurDurumu = {
  konusuz: null,
  duzey: null,
  yariyil: null,
  sayilmayan: null,
  disiplin: null,
  kurum: {},
  kurumGecildi: [],
  bitenler: [],
  bitenlerSoruldu: false,
};

export type Adim = 'konu' | 'duzey' | 'yariyil' | 'sayilmayan' | 'alan' | keyof Kurum | 'bitenler' | 'ozet';

/** The questions this student gets. Institute and department only follow a university; without the data none is asked. */
export const adimlar = (c: KurDurumu, kurumVar: boolean): readonly Adim[] => [
  'konu',
  'duzey',
  'yariyil',
  ...((c.yariyil ?? 1) > 1 ? (['sayilmayan'] as const) : []),
  'alan',
  ...(kurumVar ? (['universite'] as const) : []),
  ...(kurumVar && c.kurum.universite ? (['enstitu', 'anabilimDali'] as const) : []),
  'bitenler',
  'ozet',
];

/** `degisen`: a journey is being changed, so what it was never asked for is not asked now. */
export function cevapli(a: Adim, c: KurDurumu, degisen: boolean): boolean {
  switch (a) {
    case 'konu':
      return degisen || c.konusuz !== null;
    case 'duzey':
      return c.duzey !== null;
    case 'yariyil':
      return c.yariyil !== null;
    case 'sayilmayan':
      return c.sayilmayan !== null;
    case 'alan':
      return degisen || c.disiplin !== null;
    case 'universite':
    case 'enstitu':
    case 'anabilimDali':
      return degisen || !!c.kurum[a] || c.kurumGecildi.includes(a);
    case 'bitenler':
      return c.bitenlerSoruldu;
    case 'ozet':
      return false;
  }
}
/** The first question without an answer, and the summary when there is none. */
export const siradakiAdim = (c: KurDurumu, kurumVar: boolean, degisen: boolean): Adim =>
  adimlar(c, kurumVar).find((a) => !cevapli(a, c, degisen)) ?? 'ozet';

/** Nobody has finished these without a topic. */
const KONUYA_BAGLI: ReadonlySet<AsamaId> = new Set(['konu', 'oneri', 'izleme', 'yazim', 'teslim', 'savunma']);
export const sorulabilir = (id: AsamaId, konusuz: boolean | null): boolean =>
  !konusuz || !KONUYA_BAGLI.has(id);

export type Donem = 'guz' | 'bahar';
/** Autumn terms counted from September, spring terms from February; the page says that it assumes this. */
export function buDonem(bugun: Date): { yil: number; donem: Donem } {
  const [yil, ay] = [bugun.getFullYear(), bugun.getMonth() + 1];
  if (ay >= 9) return { yil, donem: 'guz' };
  return { yil: yil - 1, donem: ay === 1 ? 'guz' : 'bahar' };
}
const sira = (d: { yil: number; donem: Donem }) => d.yil * 2 + (d.donem === 'bahar' ? 1 : 0);
/** The semester of a student who started in `baslangic`; `yil` is the first year of the academic year. */
export function yariyilSay(
  baslangic: { yil: number; donem: Donem },
  bugun: Date,
  son: number,
): number | null {
  const n = sira(buDonem(bugun)) - sira(baslangic) + 1;
  return n >= 1 && n <= son ? n : null;
}
