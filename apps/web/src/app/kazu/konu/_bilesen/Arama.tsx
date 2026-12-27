'use client';

import { useEffect, useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu-konu.json';

type Modul = typeof import('../../_bilesen/OradaAc.tsx');

/** The "open there" links of the road map, loaded only where they are needed: their texts come with all of Kazu's. */
export function Arama() {
  const [modul, setModul] = useState<Modul | null>(null);
  const [hata, setHata] = useState(false);
  const yukle = () => {
    setHata(false);
    import('../../_bilesen/OradaAc.tsx').then(setModul, () => setHata(true));
  };
  useEffect(yukle, []);
  return (
    <section className="konu-arama" aria-labelledby="konu-arama">
      <h2 id="konu-arama">{tr.arama.baslik}</h2>
      {modul ? (
        <modul.OradaAc />
      ) : hata ? (
        <div role="alert">
          <p>{tr.arama.hata}</p>
          <button type="button" className="kazu-ikincil" onClick={yukle}>
            {tr.arama.yeniden}
          </button>
        </div>
      ) : (
        <p role="status">{tr.arama.aciliyor}</p>
      )}
    </section>
  );
}
