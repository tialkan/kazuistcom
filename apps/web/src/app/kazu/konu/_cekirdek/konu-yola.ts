/** Writes the chosen question in the road map of this browser, only when the student asks for it. */
import { tarayiciDeposu, yerelKopya } from '../../_cekirdek/hesap.ts';
import { alanYaz, coz } from '../../_cekirdek/yolculuk.ts';
import { YOL_ANAHTARI } from '../../_bilesen/yol-anahtari.ts';

const SORU = 'konu.soru';

export type YolSonucu =
  | { t: 'yazildi'; eski: string }
  | { t: 'ayni' | 'yok' | 'okunamadi' | 'yazilamadi' }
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
  return kopya.yaz(alanYaz(y, SORU, soru.trim())) ? { t: 'yazildi', eski: duran } : { t: 'yazilamadi' };
}
