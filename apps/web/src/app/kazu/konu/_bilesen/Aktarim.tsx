'use client';

import type { ReactNode, Ref } from 'react';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import type { Aktarim } from '../_cekirdek/konu-yola.ts';

const Y = tr.yol.aktar;

/** Shows word for word what would be written in the empty places of the road map, before anything is. */
export function AktarimListesi({
  baslik,
  liste,
  kutu,
  onYaz,
  onBirak,
  children,
}: {
  baslik: string;
  liste: readonly Aktarim[];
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
