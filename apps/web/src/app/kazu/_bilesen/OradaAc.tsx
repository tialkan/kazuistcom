'use client';

import { useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import '../yol/yol.css';

const O = tr.orada;
/**
 * Addresses tried on 25 December 2026: DergiPark and TR Dizin read the words from the address, the National Thesis
 * Center does not. Links only: these sites do not allow automated requests, so Kazuist never calls them.
 */
const ADRES: Record<keyof typeof O.site, (s: string) => string> = {
  yok: () => 'https://tez.yok.gov.tr/UlusalTezMerkezi/',
  dergipark: (s) => `https://dergipark.org.tr/tr/search${s ? `?q=${encodeURIComponent(s)}` : ''}`,
  trdizin: (s) =>
    `https://search.trdizin.gov.tr/tr/yayin/ara?q=${encodeURIComponent(s)}&order=relevance-DESC&page=1&limit=20`,
};

/** "Orada aç": the student searches at the source. The words are typed here on purpose, not taken from the thesis. */
export function OradaAc() {
  const [sozcuk, setSozcuk] = useState('');
  return (
    <section className="yol-orada" aria-label={O.baslik}>
      <h3>{O.baslik}</h3>
      <p className="kazu-soluk">{O.aciklama}</p>
      <label className="kazu-alan">
        <span>{O.sozcuk}</span>
        <input
          type="search"
          value={sozcuk}
          maxLength={200}
          placeholder={O.sozcukIpucu}
          onChange={(e) => setSozcuk(e.target.value)}
        />
      </label>
      <ul className="yol-baglar">
        {(Object.keys(ADRES) as (keyof typeof ADRES)[]).map((k) => (
          <li key={k}>
            <a
              href={ADRES[k](sozcuk.trim())}
              target="_blank"
              rel="noopener noreferrer"
              className="kazu-ikincil"
            >
              {O.site[k]}
              <span className="kazu-gizli"> ({O.yeniSekme})</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="kazu-soluk">{O.not}</p>
    </section>
  );
}
