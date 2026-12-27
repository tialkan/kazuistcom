/**
 * What the student agreed to and where Kazu's AI was used, kept in this browser (ADR-0041 items 6 and 7). The usage
 * list feeds the AI use declaration that universities and journals ask for; it never holds any text of the thesis.
 */
import { GOREVLER, type GorevId } from './istem.ts';

const IZIN = 'kazu.yz.izin.v1';
const KAYIT = 'kazu.yz.kayit.v1';
const KURAL = 'kazu.yz.kural.v1';
/** How far lists from other places may fill the record. What this browser logs itself is never cut. */
export const EN_COK_KAYIT = 1_000;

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
  /** ISO day; empty when the stored one cannot be read. */
  tarih: string;
  adim: GorevId;
  /** Model id; empty when the stored one is not one. */
  model: string;
  /**
   * Written as `gonderildi` when the text leaves the browser and closed with `cevap` when a whole answer came. A
   * cancelled, cut or unreadable answer stays `gonderildi`: the text went out all the same. Entries from before this
   * field were written with the answer, so its absence means `cevap`.
   */
  durum?: 'gonderildi' | 'cevap';
}

/** An ISO day that exists: a broken one throws in the date formatter and takes the page down with it. */
export const gunMu = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^\d{4}-\d\d-\d\d$/u.test(v) &&
  new Date(`${v}T00:00:00Z`).toJSON()?.slice(0, 10) === v;
/** The shape of a model id ("anthropic/claude-haiku-5.5", "x/y:free"); free text in its place is not shown. */
export const modelMi = (v: unknown): v is string =>
  typeof v === 'string' && /^[\p{L}\p{N}~][\p{L}\p{N}._:/@~-]{0,99}$/u.test(v);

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
  return cevap ? { cevap, tarih: gunMu(v?.tarih) ? v.tarih : '' } : null;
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
    ? (v as (Partial<YzKaydi> | null)[])
        .filter(
          (k): k is YzKaydi =>
            !!k &&
            typeof k.no === 'string' &&
            typeof k.tarih === 'string' &&
            typeof k.adim === 'string' &&
            Object.hasOwn(GOREVLER, k.adim) &&
            typeof k.model === 'string',
        )
        // The use itself is kept: the student fills the gap, and no free text gets into the declaration as a model.
        .map((k) =>
          gunMu(k.tarih) && modelMi(k.model)
            ? k
            : { ...k, tarih: gunMu(k.tarih) ? k.tarih : '', model: modelMi(k.model) ? k.model : '' },
        )
    : [];
export const kayitlar = (d = depo()): YzKaydi[] => kayitSuz(oku(KAYIT, d));
/** Adds an entry, or replaces the one with the same number: the answer closes the entry of its own request. */
export function kayitEkle(k: Omit<YzKaydi, 'no'> & { no?: string }, d = depo()): boolean {
  const hepsi = kayitlar(d);
  const yeni: YzKaydi = { ...k, no: k.no ?? crypto.randomUUID() };
  const i = hepsi.findIndex((x) => x.no === yeni.no);
  if (i < 0) hepsi.push(yeni);
  else hepsi[i] = yeni;
  return yaz(KAYIT, hepsi, d);
}

/**
 * Joins the usage list that came with an account document or a backup, so the declaration also covers the other device.
 * Entries that are here already are neither replaced nor pushed out: the list may come from anybody. When it does not
 * fit, its oldest entries stay out, and `kayitDolu` lets the page say so.
 */
export function kayitlariBirlestir(gelen: unknown, d = depo()): boolean {
  const hepsi = new Map(kayitlar(d).map((k) => [k.no, k]));
  const yeni = new Map<string, YzKaydi>();
  let degisti = false;
  for (const k of kayitSuz(gelen)) {
    const e = hepsi.get(k.no);
    if (!e) yeni.set(k.no, k);
    // The other copy may know that the answer came; an answer is never taken back.
    else if (e.durum === 'gonderildi' && k.durum !== 'gonderildi') {
      hepsi.set(k.no, { ...e, durum: 'cevap' });
      degisti = true;
    }
  }
  if (!degisti && !yeni.size) return true;
  const sirala = (l: Iterable<YzKaydi>) =>
    [...l].sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
  const yer = Math.max(0, EN_COK_KAYIT - hepsi.size);
  return yaz(
    KAYIT,
    sirala([...hepsi.values(), ...sirala(yeni.values()).slice(yeni.size - Math.min(yer, yeni.size))]),
    d,
  );
}
/** The record is as long as lists from other places may make it, so a part of one may have been left out. */
export const kayitDolu = (k: readonly YzKaydi[]): boolean => k.length >= EN_COK_KAYIT;

export interface KullanimSatiri {
  adim: GorevId;
  /** How often the text of this step went out. */
  sayi: number;
  /** How many of these came back without an answer; absent when none did. */
  cevapsiz?: number;
  ilk: string;
  son: string;
  modeller: string[];
}

/** One line per step for the declaration, in order of first use. */
export function kullanimOzeti(k: readonly YzKaydi[]): KullanimSatiri[] {
  const out = new Map<GorevId, KullanimSatiri>();
  for (const x of k) {
    let s = out.get(x.adim);
    if (!s) {
      s = { adim: x.adim, sayi: 1, ilk: x.tarih, son: x.tarih, modeller: [x.model] };
      out.set(x.adim, s);
    } else {
      s.sayi++;
      if (x.tarih && (!s.ilk || x.tarih < s.ilk)) s.ilk = x.tarih;
      if (x.tarih > s.son) s.son = x.tarih;
      if (!s.modeller.includes(x.model)) s.modeller.push(x.model);
    }
    if (x.durum === 'gonderildi') s.cevapsiz = (s.cevapsiz ?? 0) + 1;
  }
  return [...out.values()];
}
