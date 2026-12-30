/** Writes a candidate in the road map of this browser, only when the student asks for it. */
import { tarayiciDeposu, yerelKopya } from '../../_cekirdek/hesap.ts';
import { alanYaz, coz, konusuzYaz, type Yolculuk } from '../../_cekirdek/yolculuk.ts';
import { YOL_ANAHTARI } from '../../_bilesen/yol-anahtari.ts';
import {
  cevabi,
  kalanEkle,
  kalanSil,
  konular,
  type Aday,
  type Alan,
  type KonuDeposu,
  type KonuKaydi,
} from './konu.ts';

const SORU = 'konu.soru';

export type YolSonucu =
  | { t: 'yazildi'; eski: string }
  /** `ayrilamadi`: the question that would be replaced found no room on this page, so it stays where it is. */
  | { t: 'ayni' | 'yok' | 'okunamadi' | 'yazilamadi' | 'ayrilamadi' }
  /** Another question is written there; nothing was changed. */
  | { t: 'dolu'; soru: string };

/**
 * `gorulen`: the question of the road map the student saw and agreed to replace. It is compared with what is stored at
 * this moment, so one written meanwhile in another tab is asked about again.
 */
export function yolaYaz(soru: string, gorulen: string | null, depo = tarayiciDeposu()): YolSonucu {
  try {
    if ((depo?.getItem(YOL_ANAHTARI) ?? null) === null) return { t: 'yok' };
  } catch {
    return { t: 'yok' };
  }
  const kopya = yerelKopya(YOL_ANAHTARI, depo);
  const y = coz(JSON.stringify(kopya.oku()));
  if (!y) return { t: 'okunamadi' };
  const duran = (y.alanlar[SORU] ?? '').trim();
  if (duran === soru.trim()) return { t: 'ayni' };
  if (duran && duran !== gorulen) return { t: 'dolu', soru: duran };
  return kopya.yaz(konusuzYaz(alanYaz(y, SORU, soru.trim()), false))
    ? { t: 'yazildi', eski: duran }
    : { t: 'yazilamadi' };
}

/** `yolaYaz`, but the question it replaces is stored on this page first: with a full storage it would be nowhere. */
export function soruyuYaz(
  aday: Aday,
  gorulen: string | null,
  konu: Pick<KonuDeposu, 'al'> = konular(),
  degistir: (f: (k: KonuKaydi) => KonuKaydi) => void = konular().degistir,
  depo = tarayiciDeposu(),
): YolSonucu {
  const soru = cevabi(aday, 'soru');
  if (!gorulen) return yolaYaz(soru, gorulen, depo);
  const once = new Set(konu.al().kayit.kalanlar.map((x) => x.id));
  degistir((k) => kalanEkle(k, { neden: 'yol', aday: aday.id, alan: 'soru', metin: gorulen }));
  const s: YolSonucu = konu.al().sorun === null ? yolaYaz(soru, gorulen, depo) : { t: 'ayrilamadi' };
  const eklenen = konu.al().kayit.kalanlar.find((x) => !once.has(x.id) && x.metin === gorulen);
  if (s.t !== 'yazildi' && eklenen) degistir((k) => kalanSil(k, eklenen.id));
  return s;
}

/**
 * The fields of the road map that ask the same as an answer here. Whose problem it is and how much time there is are asked
 * nowhere there, so those two answers stay on this page.
 */
export const KARSILIK = {
  gozlem: ['sasirtan', 'tartisma'],
  yakin: ['yakin1', 'yakin2'],
  kaynak: ['kaynak'],
} as const satisfies Record<string, readonly Alan[]>;
export type YolAlani = keyof typeof KARSILIK;
export interface Aktarim {
  /** `ozet`: what the student takes to a possible advisor. The road map asks for it first once there is a topic. */
  alan: YolAlani | 'soru' | 'ozet';
  metin: string;
}

const yeri = (alan: Aktarim['alan']) => (alan === 'ozet' ? 'danisman.ozet' : `konu.${alan}`);
const yoldaki = (y: Yolculuk, alan: Aktarim['alan']) => (y.alanlar[yeri(alan)] ?? '').trim();
/** The candidate's answers that have a place in the road map, one line each. */
function karsiliklar(a: Aday): Aktarim[] {
  const hepsi: Aktarim[] = [
    { alan: 'soru', metin: cevabi(a, 'soru') },
    ...(Object.keys(KARSILIK) as YolAlani[]).map((alan) => ({
      alan,
      metin: KARSILIK[alan]
        .map((x) => cevabi(a, x))
        .filter(Boolean)
        .join('\n'),
    })),
  ];
  const ozet = hepsi.filter((x) => x.alan !== 'yakin' && x.metin).map((x) => x.metin);
  return [...hepsi, { alan: 'ozet' as const, metin: ozet.join('\n') }].filter((x) => x.metin);
}
/** With an advisor there is nobody to write the summary for. */
const yazilir = (a: Aday, y: Yolculuk) =>
  karsiliklar(a).filter(({ alan }) => alan !== 'ozet' || !y.tamam.danisman);
/** What would be written: the student's own words, and only where the road map is empty. */
export const aktarilacak = (a: Aday, y: Yolculuk): Aktarim[] =>
  yazilir(a, y).filter(({ alan }) => !yoldaki(y, alan));
/** The places that keep another text, so the student knows which ones still speak of the earlier topic. */
export const degismeyen = (a: Aday, y: Yolculuk): Aktarim['alan'][] =>
  yazilir(a, y)
    .filter(({ alan, metin }) => yoldaki(y, alan) && yoldaki(y, alan) !== metin)
    .map((x) => x.alan);
/** Writes the answers. A field filled meanwhile keeps its text. With the question written there is a topic. */
export function aktar(y: Yolculuk, l: readonly Aktarim[]): Yolculuk {
  const yeni = l.reduce((o, { alan, metin }) => (yoldaki(o, alan) ? o : alanYaz(o, yeri(alan), metin)), y);
  return yoldaki(yeni, 'soru') ? konusuzYaz(yeni, false) : yeni;
}

/** The other answers that still find an empty place in the stored road map. */
export function bosaGidecek(a: Aday, depo = tarayiciDeposu()): Aktarim[] {
  const y = coz(JSON.stringify(yerelKopya(YOL_ANAHTARI, depo).oku()));
  return y ? aktarilacak(a, y).filter((x) => x.alan !== 'soru') : [];
}
export function doluKalan(a: Aday, depo = tarayiciDeposu()): Aktarim['alan'][] {
  const y = coz(JSON.stringify(yerelKopya(YOL_ANAHTARI, depo).oku()));
  return y ? degismeyen(a, y).filter((x) => x !== 'soru') : [];
}
export function cevaplariYaz(l: readonly Aktarim[], depo = tarayiciDeposu()): boolean {
  const kopya = yerelKopya(YOL_ANAHTARI, depo);
  const y = coz(JSON.stringify(kopya.oku()));
  return !!y && kopya.yaz(aktar(y, l));
}
