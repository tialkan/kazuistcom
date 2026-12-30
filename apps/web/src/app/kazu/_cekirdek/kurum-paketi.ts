import type {
  Alan,
  Dayanak,
  Deger,
  Duzey,
  Eksik,
  Hucre,
  Kaynak,
  Liste,
  Universite,
} from '../../../../../../content/kurum/tipler.ts';

/**
 * The rules of the universities (content/kurum) in two pieces (ADR-0050): what the pages show, and the words of the
 * sources, which are the larger half and come when a student first asks for them. Both hold all universities. They are
 * made by apps/web/scripts/kurum-paketi.ts before every build, check and test, and are never written by hand.
 */

/** What a student has to do every semester. A cell like the others, but it belongs to no single stage. */
export type KuralAlani = Alan | 'herYariyil';

/** `soz`: which entry of the second piece holds the quotations. */
export interface PaketDegeri extends Omit<Deger, 'alinti' | 'dayanaklar' | 'uygulanir'> {
  uygulanir: { kime: string } | null;
  /** How many other articles are quoted. */
  dayanakSayisi?: number;
  soz: number;
  /** How many conditions, from the first on, are seen at first sight. Absent: the data do not say. */
  oncelikli?: number;
}
export type PaketHucresi =
  | { durum: 'var'; degerler: PaketDegeri[]; eksikler?: Eksik[] }
  | { durum: 'metinde-yok' }
  | { durum: 'belirsiz' | 'okunmadi'; neden: string; soz?: number; bakilan?: string[] };
export interface PaketUniversitesi extends Omit<Universite, 'kaynaklar' | 'alanlar'> {
  kaynaklar: Pick<Kaynak, 'id' | 'ad' | 'url' | 'okumaTarihi' | 'sonDegisiklik' | 'guncellikNotu'>[];
  alanlar: Partial<Record<KuralAlani, Record<Duzey, PaketHucresi>>>;
  /** Institutes with a rule of their own. */
  enstituler: string[];
}
export interface KurumPaketi {
  LISTE: Liste;
  KURALLAR: Record<string, PaketUniversitesi>;
}
export interface Soz {
  /** The words of the article a value stands in. */
  alinti?: string;
  dayanaklar?: Dayanak[];
}
export type Sozler = Soz[];

/** Read by the checks of eval/kurum and shown nowhere, so not sent to the student. */
export const GITMEYEN = {
  kaynak: ['katman', 'birimler', 'ilkTarih', 'guncellik', 'hamSha256', 'metinSha256', 'metinDepoda'],
  hucre: ['bakilan'],
  uygulanir: ['madde', 'alinti'],
} as const;
const siz = (o: object, alanlar: readonly string[]) =>
  Object.fromEntries(Object.entries(o).filter(([k]) => !alanlar.includes(k)));

/** Leaves out by name, so that a field added to the data reaches the page. */
export function ikiyeAyir(
  liste: Liste,
  kurallar: Record<string, Universite>,
  enstituler: (u: Universite) => string[],
): { paket: KurumPaketi; sozler: Sozler } {
  const sozler: Sozler = [];
  const koy = (s: Soz) => sozler.push(s) - 1;
  const deger = ({ alinti, dayanaklar, uygulanir, ...d }: Deger) => ({
    ...d,
    uygulanir: uygulanir && siz(uygulanir, GITMEYEN.uygulanir),
    ...(dayanaklar?.length ? { dayanakSayisi: dayanaklar.length } : {}),
    soz: koy({ alinti, ...(dayanaklar ? { dayanaklar } : {}) }),
  });
  const hucre = (h: Hucre) => {
    if (h.durum === 'var') return { ...h, degerler: h.degerler.map(deger) };
    const kalan = siz(h, [...GITMEYEN.hucre, 'dayanaklar']);
    if (!('dayanaklar' in h) || !h.dayanaklar?.length) return kalan;
    // The sources are named without the quotations too: such a cell has no source of its own to link to.
    const bakilan = [...new Set(h.dayanaklar.map((x) => x.kaynak))];
    return { ...kalan, bakilan, soz: koy({ dayanaklar: h.dayanaklar }) };
  };
  const cevir = <T>(o: object, f: (x: T) => unknown) =>
    Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v as T)]));
  const universite = (u: Universite) => ({
    ...u,
    kaynaklar: u.kaynaklar.map((k) => siz(k, GITMEYEN.kaynak)),
    alanlar: cevir<Record<Duzey, Hucre>>(u.alanlar, (a) => cevir<Hucre>(a, hucre)),
    enstituler: enstituler(u),
  });
  return {
    paket: { LISTE: liste, KURALLAR: cevir<Universite>(kurallar, universite) as KurumPaketi['KURALLAR'] },
    sozler,
  };
}
