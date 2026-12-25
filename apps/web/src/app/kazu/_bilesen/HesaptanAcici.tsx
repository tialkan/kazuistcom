'use client';

import { useState, type ComponentType } from 'react';
import type { Belge, BelgeTuru } from '../_cekirdek/hesap.ts';
import type { HesaptanAc } from './Hesap.tsx';

/** The button that opens a work of the account. What it does (Hesap.tsx) is downloaded with the first click. */
export function HesaptanAcici({
  tur,
  etiket,
  onAc,
  onHata,
}: {
  tur: BelgeTuru;
  etiket: string;
  onAc: (b: Belge) => boolean | Promise<boolean>;
  /** The download failed; the button stays and can be pressed again. */
  onHata: () => void;
}) {
  const [Acik, setAcik] = useState<ComponentType<Parameters<typeof HesaptanAc>[0]> | null>(null);
  if (Acik) return <Acik tur={tur} onAc={onAc} hemen />;
  return (
    <div className="kazu-hesap">
      <button
        type="button"
        className="kazu-metin-dugme"
        onClick={() => void import('./Hesap.tsx').then((m) => setAcik(() => m.HesaptanAc), onHata)}
      >
        {etiket}
      </button>
    </div>
  );
}
