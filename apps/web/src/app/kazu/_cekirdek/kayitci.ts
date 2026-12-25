/**
 * Autosave of the /kazu draft. `degisti` saves `gecikme` ms after the first unsaved change, not after the last one, so
 * typing without a pause is saved too; `simdi` saves at once what is still unsaved (page hidden or left). `durum`
 * hears the real outcome: the page may say "saved" only after `yaz` said so.
 */
export type KayitDurumu = 'bekliyor' | 'kaydedildi' | 'kaydedilemedi';

export interface Kayitci {
  degisti(): void;
  simdi(): void;
}

export function kayitci(
  yaz: () => boolean | Promise<boolean>,
  durum: (d: KayitDurumu) => void,
  gecikme = 800,
): Kayitci {
  let id: ReturnType<typeof setTimeout> | null = null;
  let sonNo = 0;
  const kaydet = () => {
    id = null;
    const no = ++sonNo;
    // "Saved" speaks for the newest text only: an older write that ends while newer text waits says nothing.
    const bitti = (ok: boolean) => {
      if (!ok) durum('kaydedilemedi');
      else if (no === sonNo && id === null) durum('kaydedildi');
    };
    const sonuc = yaz();
    if (typeof sonuc === 'boolean') bitti(sonuc);
    else void sonuc.then(bitti, () => bitti(false));
  };
  return {
    degisti() {
      if (id !== null) return;
      durum('bekliyor');
      id = setTimeout(kaydet, gecikme);
    },
    simdi() {
      if (id === null) return;
      clearTimeout(id);
      kaydet();
    },
  };
}
