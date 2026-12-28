'use client';

import type { ReactNode, Ref } from 'react';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import type { Aktarim } from '../_cekirdek/konu-yola.ts';

const Y = tr.yol.aktar;

/** The places that keep their own text, by the names they have on the road map. */
export function Degismeyen({ alanlar }: { alanlar: readonly Aktarim['alan'][] }) {
  if (!alanlar.length) return null;
  return (
    <p>
      {Y.degismeyen} {alanlar.map((x) => `"${Y.alan[x]}"`).join(', ')}
    </p>
  );
}

/** Shows word for word what would be written in the empty places of the road map, before anything is. */
export function AktarimListesi({
  baslik,
  liste,
  kalan,
  kutu,
  onYaz,
  onBirak,
  children,
}: {
  baslik: string;
  liste: readonly Aktarim[];
  /** Filled places, which are not written over. */
  kalan: readonly Aktarim['alan'][];
  kutu?: Ref<HTMLDivElement>;
  onYaz: () => void;
  onBirak: () => void;
  children?: ReactNode;
}) {
  return (
    <div ref={kutu} tabIndex={-1} role="group" aria-labelledby="konu-aktar" className="konu-is yol-aktar">
      <p id="konu-aktar">
        <strong>{baslik}</strong>
      </p>
      {children}
      <dl>
        {liste.map(({ alan, metin }) => (
          <div key={alan}>
            <dt>{Y.alan[alan]}</dt>
            <dd>{metin}</dd>
          </div>
        ))}
      </dl>
      <Degismeyen alanlar={kalan} />
      <p className="kazu-soluk">{Y.not}</p>
      <p className="kazu-sor__eylem">
        <button type="button" className="kazu-ikincil" onClick={onYaz}>
          {Y.yaz}
        </button>
        <button type="button" className="kazu-ikincil" onClick={onBirak}>
          {Y.birak}
        </button>
      </p>
    </div>
  );
}
