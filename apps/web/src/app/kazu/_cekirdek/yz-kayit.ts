/**
 * What the student agreed to and where Kazu's AI was used, kept in this browser (ADR-0041 items 6 and 7). The usage
 * list feeds the AI use declaration that universities and journals ask for; it never holds any text of the thesis.
 */
import { GOREVLER, type GorevId } from './istem.ts';

const IZIN = 'kazu.yz.izin.v1';
const KAYIT = 'kazu.yz.kayit.v1';
const KURAL = 'kazu.yz.kural.v1';
const EN_COK_KAYIT = 1_000;

export interface Izin {
  /** ISO day of the consent to send masked text to OpenRouter. */
  gonderim: string;
  /** Separate consent for free models; unpublished drafts stay off them without it (plan 8.4/2). */
  ucretsiz: boolean;
}

/**
 * What the student says their university allows (ADR-0041 item 5; docs/kazu/danismanlik-ilkeleri.md, "Etik").
 * `taslak_yasak`: AI may be used, but a thesis draft may not be uploaded (the rule of Hacettepe, section 4.2).
 */
export const KURAL_CEVAPLARI = ['izin', 'beyan', 'taslak_yasak', 'yok', 'bilinmiyor'] as const;
export type KuralCevabi = (typeof KURAL_CEVAPLARI)[number];
export interface Kural {
  cevap: KuralCevabi;
  /** ISO day of the answer; universities change their rules. */
  tarih: string;
}

export interface YzKaydi {
  /** Random number of the entry, so copies from two devices can be joined. */
  no: string;
  tarih: string;
  adim: GorevId;
  model: string;
}

type Depo = Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>>;
const depo = (): Depo | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};
function oku(anahtar: string, d: Depo | null): unknown {
  try {
    return JSON.parse(d?.getItem(anahtar) ?? 'null');
  } catch {
    return null;
  }
}
function yaz(anahtar: string, v: unknown, d: Depo | null): boolean {
  try {
    if (!d) return false;
    d.setItem(anahtar, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

export function izinOku(d = depo()): Izin | null {
  const v = oku(IZIN, d) as Partial<Izin> | null;
  return v && typeof v.gonderim === 'string' ? { gonderim: v.gonderim, ucretsiz: v.ucretsiz === true } : null;
}
export const izinYaz = (i: Izin, d = depo()) => yaz(IZIN, i, d);

/** The answer of this page when the browser refuses to store it. It wins over an older stored one. */
let kaydedilemeyen: Kural | null = null;
/** Null means the question was not answered yet; nothing may be sent then. */
export function kuralOku(d = depo()): Kural | null {
  if (kaydedilemeyen) return kaydedilemeyen;
  const v = oku(KURAL, d) as Partial<Kural> | null;
  const cevap = KURAL_CEVAPLARI.find((c) => c === v?.cevap);
  return cevap ? { cevap, tarih: typeof v?.tarih === 'string' ? v.tarih : '' } : null;
}
export function kuralYaz(k: Kural, d = depo()): boolean {
  const oldu = yaz(KURAL, k, d);
  kaydedilemeyen = oldu ? null : k;
  if (!oldu)
    try {
      // An older, looser answer must not come back after a reload; without a record the question is asked again.
      d?.removeItem?.(KURAL);
    } catch {
      // Storage blocked: there is no older answer to remove.
    }
  return oldu;
}

const kayitSuz = (v: unknown): YzKaydi[] =>
  Array.isArray(v)
    ? (v as (Partial<YzKaydi> | null)[]).filter(
        (k): k is YzKaydi =>
          !!k &&
          typeof k.no === 'string' &&
          typeof k.tarih === 'string' &&
          typeof k.adim === 'string' &&
          k.adim in GOREVLER &&
          typeof k.model === 'string',
      )
    : [];
export const kayitlar = (d = depo()): YzKaydi[] => kayitSuz(oku(KAYIT, d));
export const kayitEkle = (k: Omit<YzKaydi, 'no'>, d = depo()) =>
  yaz(KAYIT, [...kayitlar(d), { no: crypto.randomUUID(), ...k }].slice(-EN_COK_KAYIT), d);

/** Joins the usage list that came with an account document, so the declaration also covers the other device. */
export function kayitlariBirlestir(gelen: unknown, d = depo()): boolean {
  const eldeki = kayitlar(d);
  const nolar = new Set(eldeki.map((k) => k.no));
  const yeni = kayitSuz(gelen).filter((k) => !nolar.has(k.no));
  if (!yeni.length) return true;
  const hepsi = [...eldeki, ...yeni].sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
  return yaz(KAYIT, hepsi.slice(-EN_COK_KAYIT), d);
}

export interface KullanimSatiri {
  adim: GorevId;
  sayi: number;
  ilk: string;
  son: string;
  modeller: string[];
}

/** One line per step for the declaration, in order of first use. */
export function kullanimOzeti(k: readonly YzKaydi[]): KullanimSatiri[] {
  const out = new Map<GorevId, KullanimSatiri>();
  for (const x of k) {
    const s = out.get(x.adim);
    if (!s) out.set(x.adim, { adim: x.adim, sayi: 1, ilk: x.tarih, son: x.tarih, modeller: [x.model] });
    else {
      s.sayi++;
      if (x.tarih < s.ilk) s.ilk = x.tarih;
      if (x.tarih > s.son) s.son = x.tarih;
      if (!s.modeller.includes(x.model)) s.modeller.push(x.model);
    }
  }
  return [...out.values()];
}
