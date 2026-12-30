import type tr from '@kazuist/i18n/tr/kazu.json';
import type { Calisma } from '../_cekirdek/analiz.ts';
import type { KilitOlaylari } from '../_editor/sekme.ts';
import type { TaslakKaydi } from '../_editor/taslak-kaydi.ts';

/** What the start screen and the desk share. Only types and one reader: the start screen must stay small. */
export type Tur = keyof typeof tr.iskelet;
// `calisma` holds the panel's work (claim card, sources, cases, rounds, checks); older drafts only had `iddia`.
export type Taslak = {
  tur: Tur;
  baslik: string;
  govde: unknown;
  calisma?: Calisma;
  iddia?: Calisma['iddia'];
};
/** What the journey already knows of the thesis; it is not asked again. */
export interface Yoldan {
  tur: 'yl' | 'dr';
  /** The research question, empty until written. */
  soru: string;
}
/** What the writing desk answers to: another tab asking for the draft, or the storage having moved on. */
export type MasaOlaylari = KilitOlaylari & {
  eski(): void;
  /** The student leaves the desk: stores what is unsaved. False keeps the desk, because it could not be stored. */
  kapat(): Promise<boolean>;
};

export const oku = (yerel: TaslakKaydi) => yerel.oku() as Taslak | null;

/**
 * A stored record with something to show: a text, or the panel's work of a draft stored without one. Anything else
 * must not be opened, because it would show as an empty page.
 */
export const belgeMi = (t: Taslak | null): t is Taslak =>
  !!t && (t.govde ? (t.govde as { type?: unknown }).type === 'doc' : !!(t.calisma ?? t.iddia));

type Dugum = { type?: string; text?: string; content?: Dugum[] };
const SATIR_ICI = new Set(['text', 'hardBreak', 'dipnot']);
/** Words of the running text, counted as the head of the desk counts them (_editor/icerik.ts, kelimeler). */
export function kelimeSayisi(govde: unknown): number {
  const say = (d: Dugum): number => {
    const c = d.content ?? [];
    // A line of text: its footnotes are counted apart and left out of it, a break separates words.
    if (c.some((x) => SATIR_ICI.has(x.type ?? '')))
      return c
        .map((x) => (x.type === 'text' ? (x.text ?? '') : x.type === 'dipnot' ? '' : ' '))
        .join('')
        .split(/\s+/)
        .filter(Boolean).length;
    return c.reduce((t, x) => t + say(x), 0);
  };
  return say((govde ?? {}) as Dugum);
}

/** The day the draft was last saved on the desk, beside the draft: inside it the day would count as a change of the text. */
export const TARIH = 'kazu.taslak.tarih.v1';
export const tarihYaz = (an = new Date()): void => {
  try {
    kutu()?.setItem(TARIH, new Intl.DateTimeFormat('sv-SE').format(an));
  } catch {
    // Without room the start screen names only the kind of text.
  }
};
export const tarihOku = (): string | null => {
  const t = kutu()?.getItem(TARIH) ?? '';
  return /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(t) ? t : null;
};

/** The server renders the page too, and Node has a localStorage of its own; a browser may refuse its own. */
export const kutu = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
};
