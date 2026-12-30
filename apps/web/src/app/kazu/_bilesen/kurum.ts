import type { Liste, ListeUniversitesi } from '../../../../../../content/kurum/tipler.ts';
import { kayitCevabiMi, type KayitCevabi } from '../_cekirdek/kurum-ayrimi.ts';
import type { KurumPaketi, PaketUniversitesi, Sozler } from '../_cekirdek/kurum-paketi.ts';

export type { KurumPaketi };

/**
 * University and institute of the student. Kept in an entry of its own and not in the journey: the choice stays in this
 * browser (ADR-0050, decision 6), and the journey is copied to the account, to the backup and in part to Kazu.
 *
 * The department is not asked for: no rule of a department was read, so an answer would change nothing on the page.
 */
export const KURUM = 'kazu.kurum.v1';

export interface Kurum {
  /** `id` of the list, which never changes. */
  universite?: string;
  /** Name and kind as they stood in the list: said while the list is not here, and a way back to the university. */
  ad?: string;
  tur?: ListeUniversitesi['tur'];
  /** The name the rules use, or `BASKA_ENSTITU`. */
  enstitu?: string;
  /** On which side of a date of enrolment the student is (`kayitSiniri`); goes with the university. */
  kayit?: Record<string, KayitCevabi>;
}
const TURLER: readonly string[] = [
  'devlet',
  'vakif',
  'kktc',
  'vakif-myo',
] satisfies ListeUniversitesi['tur'][];

export const kurumdan = (u: ListeUniversitesi, enstitu?: string): Kurum => ({
  universite: u.id,
  ad: u.ad,
  tur: u.tur,
  ...(enstitu ? { enstitu } : {}),
});

/** The same university with another institute, or with none; the date of enrolment stays as it was answered. */
export const enstituyle = ({ universite, ad, tur, kayit }: Kurum, enstitu?: string): Kurum =>
  universite && ad && tur
    ? { universite, ad, tur, ...(enstitu ? { enstitu } : {}), ...(kayit ? { kayit } : {}) }
    : {};
/** The answer about one date; null takes it back. */
export function kayitla({ kayit, ...k }: Kurum, sinir: string, cevap: KayitCevabi | null): Kurum {
  const l = Object.entries(kayit ?? {}).filter(([s]) => s !== sinir);
  if (cevap) l.push([sinir, cevap]);
  return l.length ? { ...k, kayit: Object.fromEntries(l) } : k;
}

/** An incomplete or foreign record is no choice. */
export function kurumOku(): Kurum {
  try {
    const o = JSON.parse(localStorage.getItem(KURUM) ?? 'null') as Record<string, unknown> | null;
    const metin = (k: string) => (typeof o?.[k] === 'string' && o[k] ? o[k] : undefined);
    const [universite, ad, tur, enstitu] = [metin('universite'), metin('ad'), metin('tur'), metin('enstitu')];
    if (!universite || !ad || !tur || !TURLER.includes(tur)) return {};
    const kayit = Object.entries(o?.kayit && typeof o.kayit === 'object' ? o.kayit : {}).filter(
      (e): e is [string, KayitCevabi] => kayitCevabiMi(e[1]),
    );
    return {
      universite,
      ad,
      tur: tur as ListeUniversitesi['tur'],
      ...(enstitu ? { enstitu } : {}),
      ...(kayit.length ? { kayit: Object.fromEntries(kayit) } : {}),
    };
  } catch {
    return {};
  }
}
/** False when the browser refused: the choice then holds only for the open page. */
export function kurumYaz(k: Kurum): boolean {
  try {
    if (k.universite) localStorage.setItem(KURUM, JSON.stringify(k));
    else localStorage.removeItem(KURUM);
    return true;
  } catch {
    return false;
  }
}

/** The names alone, for the search: a student who passes the question by never loads the rules. */
export const kurumListesi = (): Promise<Liste> =>
  import('../../../../../../content/kurum/universiteler.json').then((m) => m.default as Liste);
/**
 * The rules of all universities in one piece. A request per university, or one made only for a university
 * whose rules were read, would tell the server which one was chosen (ADR-0050, decision 6).
 */
export const kurumPaketi = (): Promise<KurumPaketi> =>
  import('../../../../dist/kurum/cumleler.json').then((m) => m.default as unknown as KurumPaketi);
/** The quotations of all universities, in one piece for the same reason; asked for when a student opens one. */
export const kurumSozleri = (): Promise<Sozler> =>
  import('../../../../dist/kurum/sozler.json').then((m) => m.default as Sozler);

export const listede = (l: Liste, k: Kurum): ListeUniversitesi | null =>
  l.universiteler.find((u) => u.id === k.universite) ?? l.universiteler.find((u) => u.ad === k.ad) ?? null;
export const kuralDosyasi = (p: KurumPaketi, u: ListeUniversitesi | null): PaketUniversitesi | null =>
  (u?.kural && p.KURALLAR[u.kural]) || null;
/** Institutes with a rule of their own; empty when the answer would change nothing. */
export function enstituleri(p: KurumPaketi | null, k: Kurum): readonly string[] {
  return (p && kuralDosyasi(p, listede(p.LISTE, k))?.enstituler) || [];
}

const HARF: Record<string, string> = {
  ı: 'i',
  ç: 'c',
  ğ: 'g',
  ö: 'o',
  ş: 's',
  ü: 'u',
  â: 'a',
  î: 'i',
  û: 'u',
};
const sade = (s: string) =>
  s
    .normalize('NFC')
    .toLocaleLowerCase('tr-TR')
    .replace(/[ıçğöşüâîû]/g, (h) => HARF[h] ?? h);
/** Universities whose name, or the short name in their address (itu, odtu), holds every word that was typed. */
export function universiteAra(liste: readonly ListeUniversitesi[], yazilan: string): ListeUniversitesi[] {
  const sozler = sade(yazilan).split(/\s+/).filter(Boolean);
  if (!sozler.length) return [];
  const kisa = (u: ListeUniversitesi) => u.id.split('.')[0] ?? '';
  const site = (u: ListeUniversitesi) => /^https?:\/\/(?:www\.)?([^./]+)/.exec(u.site ?? '')?.[1] ?? '';
  const puan = (u: ListeUniversitesi) => {
    const ad = sade(u.ad);
    if (sozler.length === 1 && [kisa(u), site(u)].includes(sozler[0] ?? '')) return 0;
    if (!sozler.every((s) => ad.includes(s))) return null;
    return ad.startsWith(sozler.join(' ')) ? 1 : sozler.every((s) => ` ${ad}`.includes(` ${s}`)) ? 2 : 3;
  };
  return liste
    .flatMap((u) => {
      const p = puan(u);
      return p === null ? [] : [{ u, p }];
    })
    .sort((a, b) => a.p - b.p)
    .map((x) => x.u);
}
