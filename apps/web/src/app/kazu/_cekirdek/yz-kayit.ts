/**
 * What the student agreed to and where Kazu's AI was used, kept in this browser (ADR-0041 items 6 and 7). The usage
 * list feeds the AI use declaration that universities and journals ask for; it never holds any text of the thesis.
 */
import type { GorevId } from './istem.ts';

const IZIN = 'kazu.yz.izin.v1';
const KAYIT = 'kazu.yz.kayit.v1';
const EN_COK_KAYIT = 1_000;

export interface Izin {
  /** ISO day of the consent to send masked text to OpenRouter. */
  gonderim: string;
  /** Separate consent for free models; unpublished drafts stay off them without it (plan 8.4/2). */
  ucretsiz: boolean;
}

export interface YzKaydi {
  tarih: string;
  adim: GorevId;
  model: string;
}

type Depo = Pick<Storage, 'getItem' | 'setItem'>;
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

export function kayitlar(d = depo()): YzKaydi[] {
  const v = oku(KAYIT, d);
  return Array.isArray(v)
    ? (v as (Partial<YzKaydi> | null)[]).filter(
        (k): k is YzKaydi =>
          !!k && typeof k.tarih === 'string' && typeof k.adim === 'string' && typeof k.model === 'string',
      )
    : [];
}
export const kayitEkle = (k: YzKaydi, d = depo()) => yaz(KAYIT, [...kayitlar(d), k].slice(-EN_COK_KAYIT), d);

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
