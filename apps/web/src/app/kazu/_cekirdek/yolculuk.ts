/**
 * The thesis journey of /kazu/yol (ADR-0041): the stages from choosing an advisor to the defence, and the outer time
 * limits of the Council of Higher Education regulation. Pure functions, so they run in tests without a browser.
 *
 * Source of every limit: Lisansüstü Eğitim ve Öğretim Yönetmeliği, consolidated text read on 23 December 2026 at
 * https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=21510&MevzuatTur=7&MevzuatTertip=5 (last amendment in that text:
 * RG 6.3.2026/33188). A university may set shorter limits, so the page always names the article and says so.
 */

import { cevaplariCoz, type Cevap } from './yorum.ts';

/** Thesis master's; doctorate after a master's; doctorate straight after a bachelor's degree. */
export const DUZEYLER = ['yl', 'dr', 'drl'] as const;
export type Duzey = (typeof DUZEYLER)[number];

export type AsamaId =
  | 'danisman'
  | 'konu'
  | 'dersler'
  | 'yeterlik'
  | 'oneri'
  | 'izleme'
  | 'yazim'
  | 'teslim'
  | 'savunma'
  | 'sonrasi';

export interface Asama {
  id: AsamaId;
  /** Latest semester, counted as in the regulation (from the first taught semester, preparation year excluded). */
  yariyil?: number;
  /** Article and paragraph the stage and its limit rest on. */
  madde: string;
}

const doktora = (ders: number, yeterlik: number, azami: number): readonly Asama[] => [
  { id: 'danisman', yariyil: 2, madde: '18/1' },
  { id: 'konu', madde: '18/1' },
  { id: 'dersler', yariyil: ders, madde: '17/2' },
  { id: 'yeterlik', yariyil: yeterlik, madde: '19/2' },
  { id: 'oneri', madde: '21/1' },
  { id: 'izleme', madde: '21/4, 22/3' },
  { id: 'yazim', madde: '22/1' },
  { id: 'teslim', madde: '22/2' },
  { id: 'savunma', yariyil: azami, madde: '17/1, 22/5' },
  { id: 'sonrasi', madde: '22/6, 23/2' },
];

const ASAMALAR: Record<Duzey, readonly Asama[]> = {
  yl: [
    { id: 'danisman', yariyil: 1, madde: '8/1' },
    { id: 'konu', yariyil: 2, madde: '8/1' },
    { id: 'dersler', yariyil: 4, madde: '7/2' },
    { id: 'yazim', madde: '9/1' },
    { id: 'teslim', madde: '9/2' },
    { id: 'savunma', yariyil: 6, madde: '7/1, 9/5' },
    { id: 'sonrasi', madde: '9/8, 10/1' },
  ],
  dr: doktora(4, 5, 12),
  drl: doktora(6, 7, 14),
};

/** Longest possible programme, the upper bound of the semester field. */
export const azamiYariyil = (d: Duzey): number => (d === 'yl' ? 6 : d === 'dr' ? 12 : 14);

export interface Yolculuk {
  duzey: Duzey;
  yariyil: number;
  tamam: Partial<Record<AsamaId, true>>;
  /** Ticked jobs, keyed `<stage>.<job>`. */
  isler: Record<string, true>;
  /** What the student wrote, keyed `<stage>.<field>`. */
  alanlar: Record<string, string>;
  /** ISO dates that start a limit; empty until known. */
  yeterlikTarihi: string;
  duzeltmeTarihi: string;
  /** Kazu's last answer per stage (FR-112). */
  yorumlar: Record<string, Cevap>;
}

export const yeniYolculuk = (duzey: Duzey, yariyil: number): Yolculuk => ({
  duzey,
  yariyil,
  tamam: {},
  isler: {},
  alanlar: {},
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
});

export const asamalar = (d: Duzey): readonly Asama[] => ASAMALAR[d];

/** Thesis monitoring runs beside the writing, so it never holds the student back from the next stage. */
const YANINDA: ReadonlySet<AsamaId> = new Set(['izleme']);

/** The stage to work on now: the first one not finished. Null when only parallel stages or nothing is left. */
export const simdiki = (y: Yolculuk): Asama | null =>
  ASAMALAR[y.duzey].find((a) => !y.tamam[a.id] && !YANINDA.has(a.id)) ?? null;

export type SureDurumu = { tur: 'gecti' | 'bu' } | { tur: 'kalan'; yariyil: number };

/** How the student stands against the semester limit; null without a limit or when the stage is finished. */
export function sure(a: Asama, y: Yolculuk): SureDurumu | null {
  if (a.yariyil === undefined || y.tamam[a.id]) return null;
  const kalan = a.yariyil - y.yariyil;
  return kalan < 0 ? { tur: 'gecti' } : kalan === 0 ? { tur: 'bu' } : { tur: 'kalan', yariyil: kalan };
}

/** Adds calendar months; the last day of a shorter month stands in for a missing day (31 August + 6 = 28 February). */
export function ayEkle(iso: string, ay: number): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const [yil, a, gun] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  if (new Date(Date.UTC(yil, a, gun)).toISOString().slice(0, 10) !== iso) return null;
  const son = new Date(Date.UTC(yil, a + ay + 1, 0)).getUTCDate();
  return new Date(Date.UTC(yil, a + ay, Math.min(gun, son))).toISOString().slice(0, 10);
}

/** Thesis proposal defence: within six months of passing the qualifying exam (21/1). */
export const oneriSonGun = (y: Yolculuk) => ayEkle(y.yeterlikTarihi, 6);
/** Second defence after a correction decision: three months for a master's (9/8), six for a doctorate (22/6). */
export const duzeltmeSonGun = (y: Yolculuk) => ayEkle(y.duzeltmeTarihi, y.duzey === 'yl' ? 3 : 6);

const metinler = (v: unknown): Record<string, string> =>
  v && typeof v === 'object'
    ? Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === 'string'))
    : {};
const isaretler = (v: unknown): Record<string, true> =>
  v && typeof v === 'object'
    ? Object.fromEntries(Object.entries(v).flatMap(([k, x]) => (x === true ? [[k, true as const]] : [])))
    : {};

/** Reads a stored journey; anything unusable becomes empty instead of breaking the page. */
export function coz(ham: string | null): Yolculuk | null {
  let v: unknown;
  try {
    v = JSON.parse(ham ?? 'null');
  } catch {
    return null;
  }
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const duzey = DUZEYLER.find((d) => d === o.duzey);
  const yariyil = o.yariyil;
  if (!duzey || typeof yariyil !== 'number' || !Number.isInteger(yariyil) || yariyil < 1) return null;
  return {
    duzey,
    yariyil,
    tamam: isaretler(o.tamam),
    isler: isaretler(o.isler),
    alanlar: metinler(o.alanlar),
    yeterlikTarihi: typeof o.yeterlikTarihi === 'string' ? o.yeterlikTarihi : '',
    duzeltmeTarihi: typeof o.duzeltmeTarihi === 'string' ? o.duzeltmeTarihi : '',
    yorumlar: cevaplariCoz(o.yorumlar),
  };
}
