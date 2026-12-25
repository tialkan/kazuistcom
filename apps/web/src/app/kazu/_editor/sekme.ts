/**
 * One tab writes the draft at a time (Web Locks). Another tab may ask for it: the writing one saves first, turns read
 * only and lets go. It is never taken from a tab that answers. Without Web Locks every tab counts as the writer and
 * the revision check of the storage alone stops one from writing over another (depo.ts).
 */
export type DevirSonucu = 'tamam' | 'kaydedemedi' | 'yanit-yok';

export interface SekmeKilidi {
  sahip(): boolean;
  /** Takes the draft when no other tab has it. */
  dene(): Promise<boolean>;
  /** Asks the writing tab to save and let go. */
  devral(): Promise<DevirSonucu>;
  /** Takes it without asking; only after the writing tab did not answer and the student said so. */
  zorla(): Promise<void>;
  /** Gives it up. */
  birak(): void;
  /** Runs `is` while no tab has the draft, holding it for that long; false when another tab has it. */
  bosken(is: () => Promise<void>): Promise<boolean>;
  kapat(): void;
}

export interface KilitOlaylari {
  /** Another tab asks: save and turn read only. False keeps the draft here, because it could not be saved. */
  birak(): Promise<boolean>;
  /** The draft was taken without asking. */
  kaybedildi(): void;
}

type Kilitler = Pick<LockManager, 'request'>;
type Kanal = Pick<BroadcastChannel, 'postMessage' | 'addEventListener' | 'removeEventListener' | 'close'>;
export interface KilitCevresi {
  kilitler: Kilitler | undefined;
  kanal: Kanal | null;
  /** How long to wait for the writing tab. */
  bekle: number;
}

export function tarayiciCevresi(ad: string): KilitCevresi {
  return {
    kilitler: typeof navigator !== 'undefined' ? navigator.locks : undefined,
    kanal: typeof BroadcastChannel === 'function' ? new BroadcastChannel(ad) : null,
    bekle: 5_000,
  };
}

export function sekmeKilidi(ad: string, olay: KilitOlaylari, cevre: KilitCevresi): SekmeKilidi {
  const { kilitler, kanal, bekle } = cevre;
  let serbest: (() => void) | null = null;
  let sahip = false;
  let kapali = false;

  const birak = () => {
    sahip = false;
    serbest?.();
    serbest = null;
  };

  /** Resolves true once the lock is held, false when it is taken and `ifAvailable` was asked. */
  const tut = (secenek: LockOptions) =>
    new Promise<boolean>((verildi, reddet) => {
      let bende = false;
      if (!kilitler) return verildi(true);
      kilitler
        .request(ad, secenek, (kilit) => {
          // closed before the answer came: take nothing, or it would be held for good
          if (!kilit || kapali) return verildi(false);
          bende = sahip = true;
          const bitince = new Promise<void>((r) => (serbest = r));
          verildi(true);
          return bitince;
        })
        .catch((e: unknown) => {
          if (!bende) return reddet(e);
          // taken by another tab
          if (!sahip) return;
          sahip = false;
          serbest = null;
          olay.kaybedildi();
        });
    });

  const dinle = async (e: Event) => {
    if (((e as MessageEvent).data as { tip?: unknown } | null)?.tip !== 'birak' || !sahip) return;
    const oldu = await olay.birak().catch(() => false);
    if (oldu) birak();
    kanal?.postMessage({ tip: oldu ? 'birakildi' : 'birakamadi' });
  };
  kanal?.addEventListener('message', dinle);

  return {
    sahip: () => sahip,
    async dene() {
      if (sahip) return true;
      if (!kilitler) return (sahip = true);
      return tut({ ifAvailable: true });
    },
    async devral() {
      if (sahip) return 'tamam';
      if (!kilitler) {
        sahip = true;
        return 'tamam';
      }
      const vazgec = new AbortController();
      let zaman: ReturnType<typeof setTimeout> | undefined;
      let cevap: (e: Event) => void = () => {};
      const olmadi = new Promise<DevirSonucu>((r) => {
        cevap = (e) => {
          const tip = ((e as MessageEvent).data as { tip?: unknown } | null)?.tip;
          if (tip === 'birakamadi') r('kaydedemedi');
        };
        kanal?.addEventListener('message', cevap);
        zaman = setTimeout(() => r('yanit-yok'), bekle);
      });
      // Queued before asking, so this tab is next when the other one lets go.
      const alindi = tut({ signal: vazgec.signal }).then(
        (): DevirSonucu => 'tamam',
        (): DevirSonucu => 'yanit-yok',
      );
      kanal?.postMessage({ tip: 'birak' });
      const sonuc = await Promise.race([alindi, olmadi]);
      clearTimeout(zaman);
      kanal?.removeEventListener('message', cevap);
      if (sonuc !== 'tamam') vazgec.abort();
      return sonuc;
    },
    async zorla() {
      if (!kilitler) sahip = true;
      else await tut({ steal: true });
    },
    birak,
    async bosken(is) {
      if (sahip || !kilitler) {
        await is();
        return true;
      }
      return kilitler.request(ad, { ifAvailable: true }, async (kilit) => {
        if (kilit) await is();
        return !!kilit;
      }) as Promise<boolean>;
    },
    kapat() {
      kapali = true;
      birak();
      kanal?.removeEventListener('message', dinle);
      kanal?.close();
    },
  };
}
