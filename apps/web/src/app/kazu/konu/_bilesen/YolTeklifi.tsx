'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import type { Yolculuk } from '../../_cekirdek/yolculuk.ts';
import { adaySec, konular, secilenAday } from '../_cekirdek/konu.ts';
import { aktar, aktarilacak, degismeyen } from '../_cekirdek/konu-yola.ts';
import { AktarimListesi } from './Aktarim.tsx';

/**
 * On the road map: the candidate chosen before there was one is offered, once. Closed at first: a long candidate would fill
 * two screens of a phone. What would be written is always shown before the button that writes it.
 */
export function YolTeklifi({
  y,
  guncelle,
  odak,
}: {
  y: Yolculuk;
  guncelle: (f: (o: Yolculuk) => Yolculuk) => void;
  odak: string;
}) {
  const { kayit } = useSyncExternalStore(
    (f) => konular().abone(f),
    () => konular().al(),
  );
  const [acik, setAcik] = useState(false);
  const kutu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (acik) kutu.current?.focus();
  }, [acik]);
  const aday = secilenAday(kayit);
  const liste = aday ? aktarilacak(aday, y) : [];
  if (!liste.length) return null;
  /** The box goes away with its buttons: the heading of the map takes the focus. */
  const bitir = () => {
    konular().degistir((k) => adaySec(k, null));
    document.getElementById(odak)?.focus();
  };
  if (!acik)
    return (
      <div role="group" aria-labelledby="konu-aktar" className="konu-is yol-aktar">
        <p id="konu-aktar">
          <strong>{tr.yol.aktar.teklif}</strong>
        </p>
        <p className="kazu-sor__eylem">
          <button type="button" className="kazu-ikincil" onClick={() => setAcik(true)}>
            {tr.yol.aktar.goster}
          </button>
          <button type="button" className="kazu-ikincil" onClick={bitir}>
            {tr.yol.aktar.birak}
          </button>
        </p>
      </div>
    );
  return (
    <AktarimListesi
      kutu={kutu}
      baslik={tr.yol.aktar.teklif}
      liste={liste}
      kalan={aday ? degismeyen(aday, y) : []}
      onYaz={() => {
        guncelle((o) => aktar(o, liste));
        bitir();
      }}
      onBirak={bitir}
    />
  );
}
