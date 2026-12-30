/**
 * University, institute and department of the student. The names of the fields follow content/kurum/tipler.ts (ADR-0050):
 * `ad` and `kural` of `ListeUniversitesi`, the institutes of `enstituler(u)`, the layers `Katman`.
 *
 * Kept in an entry of its own and not in the journey: the choice stays in this browser (ADR-0050, decision 6), and the
 * journey is copied to the account.
 */
export const KURUM = 'kazu.kurum.v1';

export interface Kurum {
  /** Name as the Council of Higher Education writes it: only the universities whose rules were read have an id. */
  universite?: string;
  enstitu?: string;
  anabilimDali?: string;
}
const ALANLAR = ['universite', 'enstitu', 'anabilimDali'] as const satisfies readonly (keyof Kurum)[];

/** What the setup needs of the rule data. */
export interface KurumVerisi {
  universiteler: readonly { ad: string; kural: string | null }[];
  /** By the id in `kural`. */
  enstituler: Readonly<Record<string, readonly string[]>>;
}
/** The data are not in the repository yet; until they are, the three questions are not asked. */
export const kurumVerisi = (): KurumVerisi | null => null;

const kucuk = (s: string) => s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');
/** The university the student means, in any case of letters. */
export const universiteBul = (v: KurumVerisi, ad: string) =>
  v.universiteler.find((u) => kucuk(u.ad) === kucuk(ad)) ?? null;

export function kurumOku(): Kurum {
  try {
    const o = JSON.parse(localStorage.getItem(KURUM) ?? 'null') as Record<string, unknown> | null;
    return Object.fromEntries(
      ALANLAR.flatMap((k) => (typeof o?.[k] === 'string' && o[k] ? [[k, o[k]]] : [])),
    ) as Kurum;
  } catch {
    return {};
  }
}
export function kurumYaz(k: Kurum): void {
  const dolu = Object.fromEntries(ALANLAR.flatMap((a) => (k[a]?.trim() ? [[a, k[a].trim()]] : [])));
  try {
    if (Object.keys(dolu).length) localStorage.setItem(KURUM, JSON.stringify(dolu));
    else localStorage.removeItem(KURUM);
  } catch {
    // Without storage the national limits are shown, as for a student who passed the question by.
  }
}
