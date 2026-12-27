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
export type MasaOlaylari = KilitOlaylari & { eski(): void };

export const oku = (yerel: TaslakKaydi) => yerel.oku() as Taslak | null;

/** The server renders the page too, and Node has a localStorage of its own; a browser may refuse its own. */
export const kutu = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
};
