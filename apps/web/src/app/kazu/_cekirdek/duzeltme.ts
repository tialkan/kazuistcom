/**
 * The correction list: what the advisor, the committee, the jury or the institute asked for, and what became of it. One
 * list for the thesis, shared by the desk and the road map.
 *
 * It holds the words of other people, so it lives apart on purpose: under its own key in this browser, never inside the
 * journey or the draft. What is in those two can be sent, the stage fields to the model and both documents to the
 * account. duzeltme.test.ts names the files that may read the list; that nothing of it leaves the browser is shown by
 * kazu-duzeltme.spec.ts, since the pages on that list also ask Kazu and save to the account. Whether the list
 * may be kept in the account is a legal decision that has not been made (docs/kararlar.md, 26 December 2026).
 */
import { tarayiciDeposu } from './hesap.ts';

export const DUZELTME_ANAHTARI = 'kazu.duzeltme.v1';
export const KIMDEN = ['danisman', 'komite', 'juri', 'enstitu'] as const;
export const DUZELTME_TURLERI = ['iddia', 'dayanak', 'duzen', 'yazim'] as const;
export const DURUMLAR = ['bekliyor', 'yaptim', 'yapmadim', 'soracagim'] as const;
export type Kimden = (typeof KIMDEN)[number];
export type DuzeltmeTuru = (typeof DUZELTME_TURLERI)[number];
export type DuzeltmeDurumu = (typeof DURUMLAR)[number];
export const EN_COK_SATIR = 300;
/** Characters of a request and of an answer. */
export const EN_COK_METIN = 2000;
export const EN_COK_YER = 200;

export interface Satir {
  id: string;
  /** A role, never a name. */
  kimden: Kimden;
  /** ISO day, or empty. */
  tarih: string;
  yer: string;
  istek: string;
  /** Null until the student has chosen. */
  tur: DuzeltmeTuru | null;
  durum: DuzeltmeDurumu;
  /** What was changed and where, or why it was not. */
  yanit: string;
  /** Last change; of two versions of a row the newer one stays. */
  degisti: string;
  /** Where a row came from, for comments read out of a Word file later. Kept, not shown. */
  kaynakId?: string;
}

type Depo = Pick<Storage, 'getItem' | 'setItem'>;
const SURUM = 1;

const yazi = (v: unknown, enCok: number) => (typeof v === 'string' ? v.slice(0, enCok) : '');
const biri = <T extends string>(liste: readonly T[], v: unknown): T | undefined => liste.find((x) => x === v);

function satirCoz(v: unknown): Satir | null {
  if (!v || typeof v !== 'object') return null;
  const s = v as Record<string, unknown>;
  const id = yazi(s.id, 64);
  if (!id) return null;
  const kaynakId = yazi(s.kaynakId, 200);
  const tarih = yazi(s.tarih, 10);
  return {
    id,
    kimden: biri(KIMDEN, s.kimden) ?? 'danisman',
    tarih: /^\d{4}-\d{2}-\d{2}$/.test(tarih) ? tarih : '',
    yer: yazi(s.yer, EN_COK_YER),
    istek: yazi(s.istek, EN_COK_METIN),
    tur: biri(DUZELTME_TURLERI, s.tur) ?? null,
    durum: biri(DURUMLAR, s.durum) ?? 'bekliyor',
    yanit: yazi(s.yanit, EN_COK_METIN),
    degisti: yazi(s.degisti, 30),
    ...(kaynakId ? { kaynakId } : {}),
  };
}

/** A stored list, or the one in a backup file. Null when it is none, or written by a later version. */
export function listeCoz(v: unknown): Satir[] | null {
  const l = v as { surum?: unknown; satirlar?: unknown } | null | undefined;
  if (!l || typeof l !== 'object' || l.surum !== SURUM || !Array.isArray(l.satirlar)) return null;
  const gorulen = new Set<string>();
  return l.satirlar
    .flatMap((x) => {
      const s = satirCoz(x);
      if (!s || gorulen.has(s.id)) return [];
      gorulen.add(s.id);
      return [s];
    })
    .slice(0, EN_COK_SATIR);
}
export const listeYaz = (satirlar: readonly Satir[]) => ({ surum: SURUM, satirlar });

export const bosSatir = (kimden: Kimden, an = new Date()): Satir => ({
  id: `${an.getTime().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
  kimden,
  tarih: new Intl.DateTimeFormat('sv-SE').format(an),
  yer: '',
  istek: '',
  tur: null,
  durum: 'bekliyor',
  yanit: '',
  degisti: an.toISOString(),
});

/** Adds a row. A full list stays as it is. */
export const satirEkle = (l: readonly Satir[], s: Satir): readonly Satir[] =>
  l.length >= EN_COK_SATIR ? l : [...l, s];
export const satirDegistir = (
  l: readonly Satir[],
  id: string,
  p: Partial<Omit<Satir, 'id' | 'degisti'>>,
  an = new Date(),
): readonly Satir[] =>
  l.map((s) => (s.id === id ? (satirCoz({ ...s, ...p, degisti: an.toISOString() }) ?? s) : s));
export const satirSil = (l: readonly Satir[], id: string): readonly Satir[] => l.filter((s) => s.id !== id);

/** "Yapmadım" needs a reason: the one who asked will ask why. */
export const gerekceEksik = (s: Satir): boolean => s.durum === 'yapmadim' && !s.yanit.trim();
/** Rows that say something. */
export const doluSatirlar = (l: readonly Satir[]) => l.filter((s) => s.istek.trim());
/** Requests the student still has to act on. */
export const bekleyenler = (l: readonly Satir[]) =>
  doluSatirlar(l).filter((s) => s.durum === 'bekliyor' || gerekceEksik(s));

/** The list here with the one of a backup file: nothing is dropped, and of the same row the newer version stays. */
export function birlestir(
  burada: readonly Satir[],
  gelen: readonly Satir[],
): { satirlar: readonly Satir[]; sigmayan: number } {
  const yeni = new Map(gelen.map((s) => [s.id, s]));
  const ayni = burada.map((s) => {
    const g = yeni.get(s.id);
    yeni.delete(s.id);
    return g && g.degisti > s.degisti ? g : s;
  });
  const hepsi = [...ayni, ...yeni.values()];
  return { satirlar: hepsi.slice(0, EN_COK_SATIR), sigmayan: Math.max(0, hepsi.length - EN_COK_SATIR) };
}

/**
 * `okunamadi`: the entry is not a list this version knows, so it is neither shown nor written over. `yazilamadi`: the
 * newest rows are only on this page.
 */
export interface ListeDurumu {
  satirlar: readonly Satir[];
  sorun: 'okunamadi' | 'yazilamadi' | null;
}
export interface DuzeltmeDeposu {
  al(): ListeDurumu;
  abone(f: () => void): () => void;
  /** Applies one change to what is stored now, so two open pages never write over each other's rows. */
  degistir(f: (l: readonly Satir[]) => readonly Satir[]): boolean;
  /** Another tab wrote. */
  yenile(): void;
}

export function duzeltmeDeposu(depo: Depo | null = tarayiciDeposu()): DuzeltmeDeposu {
  const oku = (): ListeDurumu => {
    try {
      const ham = depo?.getItem(DUZELTME_ANAHTARI) ?? null;
      if (ham === null) return { satirlar: [], sorun: null };
      const l = listeCoz(JSON.parse(ham));
      return l ? { satirlar: l, sorun: null } : { satirlar: [], sorun: 'okunamadi' };
    } catch {
      return { satirlar: [], sorun: 'okunamadi' };
    }
  };
  let durum = oku();
  const dinleyen = new Set<() => void>();
  const koy = (d: ListeDurumu) => {
    durum = d;
    for (const f of dinleyen) f();
  };
  return {
    al: () => durum,
    abone(f) {
      dinleyen.add(f);
      return () => dinleyen.delete(f);
    },
    degistir(f) {
      // What could not be stored is on this page only, and must not be lost to the older stored list.
      const temel = durum.sorun === 'yazilamadi' ? durum : oku();
      if (temel.sorun === 'okunamadi') {
        koy(temel);
        return false;
      }
      const satirlar = f(temel.satirlar);
      let oldu = false;
      try {
        depo?.setItem(DUZELTME_ANAHTARI, JSON.stringify(listeYaz(satirlar)));
        oldu = !!depo;
      } catch {
        // full or blocked storage; the page says so
      }
      koy({ satirlar, sorun: oldu ? null : 'yazilamadi' });
      return oldu;
    },
    yenile() {
      if (durum.sorun !== 'yazilamadi') koy(oku());
    },
  };
}

let tek: DuzeltmeDeposu | null = null;
/** The list of this browser, the same one for everything on the page. */
export function duzeltmeler(): DuzeltmeDeposu {
  if (tek) return tek;
  const d = duzeltmeDeposu();
  if (typeof window === 'undefined') return d;
  window.addEventListener('storage', (e) => {
    if (e.key === DUZELTME_ANAHTARI || e.key === null) d.yenile();
  });
  return (tek = d);
}
