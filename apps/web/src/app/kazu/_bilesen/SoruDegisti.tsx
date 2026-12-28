'use client';

import tr from '@kazuist/i18n/tr/kazu.json';
import { gozdenGecirdi, soruDegisti } from '../_cekirdek/soru-degisti.ts';
import type { Yolculuk } from '../_cekirdek/yolculuk.ts';
import type { Guncelle } from './AsamaParcalari.tsx';
import type { Yollar } from './YolSorusu.tsx';

const D = tr.yol.soruDegisti;

/**
 * Asks once to look through what was written for the earlier research question. Never on the screen where it is typed.
 * `kisa`: one line on a screen with a question of its own, with the way to the map, where all of it stands.
 */
export function SoruDegisti({
  y,
  guncelle,
  git,
  odak,
  kisa = false,
}: {
  y: Yolculuk;
  guncelle: Guncelle;
  /** Takes the focus when the note goes away. */
  odak: string;
  kisa?: boolean;
} & Pick<Yollar, 'git'>) {
  const d = soruDegisti(y);
  if (!d) return null;
  if (kisa)
    return (
      <p className="yol-izin-kisa yol-soru-degisti" role="note">
        <strong>{D.baslik}.</strong>{' '}
        <button type="button" className="kazu-metin-dugme" onClick={() => git({ t: 'harita' })}>
          {D.bak}
        </button>
      </p>
    );
  return (
    <div className="yol-uyari yol-soru-degisti" role="note">
      <p>
        <strong>{D.baslik}</strong>
      </p>
      <p>
        {D.eski} <q>{d.eski}</q>
      </p>
      <p>{d.izin ? D.neIzin : D.ne}</p>
      <p className="yol-yollar">
        <button
          type="button"
          className="kazu-metin-dugme"
          onClick={() => git({ t: 'soru', asama: 'oneri', soru: 'yontem' })}
        >
          {D.yontem}
        </button>
        {d.izin ? (
          <button
            type="button"
            className="kazu-metin-dugme"
            onClick={() => git({ t: 'soru', asama: 'izinler', soru: 'kaynak' })}
          >
            {D.izin}
          </button>
        ) : null}
        <button
          type="button"
          className="kazu-metin-dugme"
          onClick={() => {
            guncelle(gozdenGecirdi);
            document.getElementById(odak)?.focus();
          }}
        >
          {D.tamam}
        </button>
      </p>
    </div>
  );
}
