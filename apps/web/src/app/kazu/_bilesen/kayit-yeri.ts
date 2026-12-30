import { tarayiciTaslakDeposu, type Ayrilan } from '../_editor/depo.ts';
import { sekmeKilidi, tarayiciCevresi, type SekmeKilidi } from '../_editor/sekme.ts';
import { taslakKaydi, type TaslakKaydi } from '../_editor/taslak-kaydi.ts';
import {
  belgeMi,
  kelimeSayisi,
  kutu,
  oku,
  tarihOku,
  type MasaOlaylari,
  type Taslak,
  type Tur,
  type Yoldan,
} from './taslak.ts';
import { YOL_ANAHTARI } from './yol-anahtari.ts';

const KILIT = 'kazu.taslak';

/** What the start screen and the question before a new work say of the saved draft. */
export interface Ozet {
  tur: Tur;
  /** The title, or else the research question; empty when there is neither. */
  ad: string;
  kelime: number;
  /** ISO day of the last save. */
  tarih: string | null;
}

/** The drafts of this browser and the lock on them, as the start screen finds them. */
export interface KayitYeri {
  yerel: TaslakKaydi;
  kilit: SekmeKilidi;
  kayitli: Taslak | null;
  ayrilanlar: Ayrilan[];
  /** Null without a journey that can be read. */
  yoldan: Yoldan | null;
  /** The draft as it is stored now; null when there is none that can be opened. */
  ozet(): Ozet | null;
  /** `bozuk`: a record that holds no text. `okunamadi`: a saved draft that cannot be read just now. */
  sorun(): 'bozuk' | 'okunamadi' | null;
}

/** Only what the start screen says; the whole reader (yolculuk.ts) is too large for this download. */
function yoldan(): Yoldan | null {
  try {
    const y: unknown = JSON.parse(kutu()?.getItem(YOL_ANAHTARI) ?? 'null');
    const { duzey, alanlar } = (y ?? {}) as { duzey?: unknown; alanlar?: Record<string, unknown> };
    if (duzey !== 'yl' && duzey !== 'dr' && duzey !== 'drl') return null;
    const soru = alanlar?.['konu.soru'];
    return { tur: duzey === 'yl' ? 'yl' : 'dr', soru: typeof soru === 'string' ? soru.trim() : '' };
  } catch {
    return null;
  }
}

export function ozetle(yerel: TaslakKaydi): Ozet | null {
  const t = oku(yerel);
  if (!belgeMi(t)) return null;
  const soru = (t.calisma?.iddia?.sorun ?? t.iddia?.sorun ?? '').trim();
  return {
    tur: t.tur,
    ad: t.baslik?.trim() || soru || (t.tur === 'tez' ? (yoldan()?.soru ?? '') : ''),
    kelime: kelimeSayisi(t.govde),
    tarih: tarihOku(),
  };
}

/** Opens the storage. `olaylar` is asked each time something happens: the desk comes and goes, the storage stays. */
export async function kayitYeriniAc(olaylar: () => MasaOlaylari | null): Promise<KayitYeri> {
  const yerel = taslakKaydi(tarayiciTaslakDeposu, kutu(), () => olaylar()?.eski());
  const kilit = sekmeKilidi(
    KILIT,
    {
      birak: () => olaylar()?.birak() ?? Promise.resolve(true),
      kaybedildi: () => olaylar()?.kaybedildi(),
    },
    tarayiciCevresi(KILIT),
  );
  // Moving an older entry writes, so it happens only while no other tab is writing.
  if (!(await kilit.bosken(async () => void (await yerel.benimse())))) await yerel.yukle();
  const ayrilanlar = await yerel.ayrilanlar();
  const ozet = () => ozetle(yerel);
  return {
    yerel,
    kilit,
    kayitli: oku(yerel),
    ayrilanlar,
    yoldan: yoldan(),
    ozet,
    sorun: () => {
      if (ozet()) return null;
      if (yerel.okunamayan() !== null || oku(yerel)) return 'bozuk';
      // A day of saving with no record beside it: the store failed to give it, it was not deleted.
      return yerel.okumaHatasi() || tarihOku() !== null ? 'okunamadi' : null;
    },
  };
}
