'use client';

import { useSyncExternalStore } from 'react';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import type { Yolculuk } from '../../_cekirdek/yolculuk.ts';
import { adaySec, konular, secilenAday } from '../_cekirdek/konu.ts';
import { aktar, aktarilacak } from '../_cekirdek/konu-yola.ts';
import { AktarimListesi } from './Aktarim.tsx';

/** On the road map: the candidate chosen before there was one is offered, once. Loaded only when a choice is stored. */
export function YolTeklifi({
  y,
  guncelle,
}: {
  y: Yolculuk;
  guncelle: (f: (o: Yolculuk) => Yolculuk) => void;
}) {
  const { kayit } = useSyncExternalStore(
    (f) => konular().abone(f),
    () => konular().al(),
  );
  const aday = secilenAday(kayit);
  const liste = aday ? aktarilacak(aday, y) : [];
  if (!liste.length) return null;
  const bitir = () => konular().degistir((k) => adaySec(k, null));
  return (
    <AktarimListesi
      baslik={tr.yol.aktar.teklif}
      liste={liste}
      onYaz={() => {
        guncelle((o) => aktar(o, liste));
        bitir();
      }}
      onBirak={bitir}
    />
  );
}
