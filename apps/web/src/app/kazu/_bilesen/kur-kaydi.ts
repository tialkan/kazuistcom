/**
 * The answers of a setup that is not finished yet, so a reload or a closed tab does not start it again. Only in this
 * browser, and gone when the road map is made. Without the rules of the journey, like the questions themselves.
 */
import { DISIPLINLER } from '../_cekirdek/disiplin.ts';
import { BOS_DURUM, type Adim, type KurDurumu } from './kur-adimlari.ts';
import type { KurVerisi } from './kur-verisi.ts';

export const KUR_KAYDI = 'kazu.kur.v1';
export interface KurKaydi {
  c: KurDurumu;
  /** The questions as they were passed through; the last one is on the screen. */
  adimlar: readonly Adim[];
}

const ADIMLAR: readonly string[] = [
  'konu',
  'duzey',
  'yariyil',
  'sayilmayan',
  'alan',
  'universite',
  'enstitu',
  'bitenler',
  'ozet',
] satisfies Adim[];
const metin = (v: unknown) => (typeof v === 'string' && v ? v : undefined);

/** A record that is foreign or half unreadable starts the questions anew instead of answering one wrongly. */
export function kurCoz(ham: string | null, veri: KurVerisi): KurKaydi | null {
  try {
    const o = JSON.parse(ham ?? 'null') as {
      c?: Partial<Record<keyof KurDurumu, unknown>>;
      adimlar?: unknown;
    } | null;
    const c = o?.c;
    if (!c || !Array.isArray(o.adimlar) || o.adimlar.length < 2 || o.adimlar[0] !== 'konu') return null;
    if (!o.adimlar.every((a) => ADIMLAR.includes(a as string))) return null;
    const duzey = veri.duzeyler.find((d) => d.id === c.duzey);
    const sayi = (v: unknown, son: number, ilk: number) =>
      typeof v === 'number' && Number.isInteger(v) && v >= ilk && v <= son ? v : null;
    const k = (c.kurum ?? {}) as Record<string, unknown>;
    const [universite, ad, tur, enstitu] = [metin(k.universite), metin(k.ad), metin(k.tur), metin(k.enstitu)];
    const liste = (v: unknown) => (Array.isArray(v) ? v : []);
    return {
      c: {
        ...BOS_DURUM,
        konusuz: typeof c.konusuz === 'boolean' ? c.konusuz : null,
        duzey: duzey?.id ?? null,
        yariyil: duzey ? sayi(c.yariyil, duzey.sonYariyil, 1) : null,
        sayilmayan:
          c.sayilmayan === 'bilinmiyor' ? 'bilinmiyor' : sayi(c.sayilmayan, veri.enCokSayilmayan, 0),
        disiplin: c.disiplin === 'gecildi' ? 'gecildi' : (DISIPLINLER.find((d) => d === c.disiplin) ?? null),
        kurum:
          universite && ad && tur
            ? ({ universite, ad, tur, ...(enstitu ? { enstitu } : {}) } as KurDurumu['kurum'])
            : {},
        kurumGecildi: (['universite', 'enstitu'] as const).filter((x) => liste(c.kurumGecildi).includes(x)),
        bitenler: (duzey?.asamalar ?? []).map((a) => a.id).filter((id) => liste(c.bitenler).includes(id)),
        bitenlerSoruldu: c.bitenlerSoruldu === true,
      },
      adimlar: o.adimlar as Adim[],
    };
  } catch {
    return null;
  }
}
export function kurOku(veri: KurVerisi): KurKaydi | null {
  try {
    return kurCoz(localStorage.getItem(KUR_KAYDI), veri);
  } catch {
    return null;
  }
}
export function kurSakla(k: KurKaydi): void {
  try {
    localStorage.setItem(KUR_KAYDI, JSON.stringify(k));
  } catch {
    // Nothing can be stored: the questions work all the same, and start again after a reload.
  }
}
export function kurSil(): void {
  try {
    localStorage.removeItem(KUR_KAYDI);
  } catch {
    // As above.
  }
}
