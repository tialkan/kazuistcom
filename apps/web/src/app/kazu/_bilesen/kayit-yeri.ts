import { tarayiciTaslakDeposu, type Ayrilan } from '../_editor/depo.ts';
import { sekmeKilidi, tarayiciCevresi, type SekmeKilidi } from '../_editor/sekme.ts';
import { taslakKaydi, type TaslakKaydi } from '../_editor/taslak-kaydi.ts';
import { kutu, oku, type MasaOlaylari, type Taslak } from './taslak.ts';

const KILIT = 'kazu.taslak';

/** The drafts of this browser and the lock on them, as the start screen finds them. */
export interface KayitYeri {
  yerel: TaslakKaydi;
  kilit: SekmeKilidi;
  kayitli: Taslak | null;
  ayrilanlar: Ayrilan[];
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
  return { yerel, kilit, kayitli: oku(yerel), ayrilanlar };
}
