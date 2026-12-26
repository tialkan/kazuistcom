/** Copies of the thesis journey that must not be thrown away, in the same store as the kept drafts (depo.ts). */
import { ayriSakla, tarayiciTaslakDeposu, type Ayrilan, type Depo } from '../_editor/depo.ts';

let acik: Promise<Depo> | null = null;
/** Opened once: a tab that is being closed has no time to open it again. */
const depo = () => (acik ??= tarayiciTaslakDeposu());

export const yolAyir = async (veri: string, neden: Ayrilan['neden']): Promise<boolean> => {
  try {
    return await ayriSakla(await depo(), veri, neden, 'yolculuk');
  } catch {
    return false;
  }
};
export const yolKopyalari = async (): Promise<Ayrilan[]> => {
  try {
    return (await (await depo()).ayrilanlar()).filter((a) => a.tur === 'yolculuk');
  } catch {
    return [];
  }
};
export const yolKopyasiniSil = async (no: string) => (await depo()).sil(no);
