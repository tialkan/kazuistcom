'use client';

import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import type { KurumBilgisi, ListeUniversitesi } from '../_cekirdek/kurum-kurallari.ts';
import type { Sozler } from '../_cekirdek/kurum-paketi.ts';
import { kuralDosyasi, kurumOku, kurumSozleri, kurumYaz, listede, type Kurum } from './kurum.ts';
import { useKurumPaketi, type PaketDurumu } from './KurumSec.tsx';

interface KurumDurumu extends PaketDurumu {
  kurum: Kurum;
  /** Null when no university was chosen: every limit is then the national one. */
  bilgi: KurumBilgisi | null;
  /** The entry of the list; null until the list is here, or when the university left it. */
  kayit: ListeUniversitesi | null;
  /** Whether the browser kept the choice. */
  sec: (k: Kurum) => boolean;
}
/** The words of the sources: asked for once, when the student opens the first of them. */
interface SozDurumu {
  sozler: Sozler | null;
  hata: boolean;
  iste: () => void;
}
export const SozBaglami = createContext<SozDurumu>({ sozler: null, hata: false, iste: () => {} });
const Baglam = createContext<KurumDurumu | null>(null);

/** The chosen university for the views of the journey. It is no part of the journey, which leaves this browser. */
export function KurumSaglayici({ secerken, children }: { secerken: boolean; children: ReactNode }) {
  const [kurum, setKurum] = useState(kurumOku);
  const durum = useKurumPaketi(secerken, !!kurum.universite);
  const { liste, paket } = durum;
  const [kayit, bilgi] = useMemo((): [ListeUniversitesi | null, KurumBilgisi | null] => {
    const l = liste && listede(liste, kurum);
    const tur = l?.tur ?? kurum.tur;
    if (!kurum.universite || !tur) return [null, null];
    return [
      l,
      {
        tur,
        u: paket && kuralDosyasi(paket, l),
        enstitu: kurum.enstitu ?? null,
        ...(kurum.kayit ? { kayit: kurum.kayit } : {}),
      },
    ];
  }, [liste, paket, kurum]);
  const sec = (k: Kurum) => {
    setKurum(k);
    return kurumYaz(k);
  };
  const [sozler, setSozler] = useState<Sozler | null>(null);
  const [hata, setHata] = useState(false);
  const yolda = useRef(false);
  const iste = () => {
    if (sozler || yolda.current) return;
    yolda.current = true;
    setHata(false);
    kurumSozleri()
      .then(setSozler, () => setHata(true))
      .finally(() => (yolda.current = false));
  };
  return (
    <Baglam.Provider value={{ ...durum, kurum, bilgi, kayit, sec }}>
      <SozBaglami.Provider value={{ sozler, hata, iste }}>{children}</SozBaglami.Provider>
    </Baglam.Provider>
  );
}
export function useKurum(): KurumDurumu {
  const d = useContext(Baglam);
  if (!d) throw new Error('outside KurumSaglayici');
  return d;
}
