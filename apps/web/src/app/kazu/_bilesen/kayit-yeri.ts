import { tarayiciTaslakDeposu, type Ayrilan } from '../_editor/depo.ts';
import { sekmeKilidi, tarayiciCevresi, type SekmeKilidi } from '../_editor/sekme.ts';
import { taslakKaydi, type TaslakKaydi } from '../_editor/taslak-kaydi.ts';
import { kutu, oku, tarihOku, type MasaOlaylari, type Taslak, type Yoldan } from './taslak.ts';
import { YOL_ANAHTARI } from './yol-anahtari.ts';

const KILIT = 'kazu.taslak';

/** The drafts of this browser and the lock on them, as the start screen finds them. */
export interface KayitYeri {
  yerel: TaslakKaydi;
  kilit: SekmeKilidi;
  kayitli: Taslak | null;
  /** ISO day of the last save; null for a draft from before it was kept. */
  tarih: string | null;
  ayrilanlar: Ayrilan[];
  /** Null without a journey that can be read. */
  yoldan: Yoldan | null;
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
  return { yerel, kilit, kayitli: oku(yerel), tarih: tarihOku(), ayrilanlar, yoldan: yoldan() };
}
