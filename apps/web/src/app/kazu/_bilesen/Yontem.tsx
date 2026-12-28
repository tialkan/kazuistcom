'use client';

import { Fragment, useId } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  alanYaz,
  uygulamaSorulur,
  yayinaDayali,
  YAYIN_YONTEMLERI,
  YONTEM,
  YONTEMLER,
  yontemDegisti,
  yontemi,
  type Yolculuk,
} from '../_cekirdek/yolculuk.ts';

const M = tr.yol.yontem;

/** How the question will be answered. A student of published texts chooses between the two ways that are left. */
export function YontemSec({
  y,
  guncelle,
}: {
  y: Yolculuk;
  guncelle: (d: (onceki: Yolculuk) => Yolculuk) => void;
}) {
  const kimlik = useId();
  const yayin = yayinaDayali(y);
  const secili = yontemi(y);
  return (
    <label className="kazu-alan">
      <span>{yayin ? M.soruYayin : M.soru}</span>
      <select
        value={secili ?? ''}
        onChange={(e) => {
          const v = e.target.value;
          guncelle((s) => alanYaz(s, YONTEM, v));
        }}
        aria-describedby={kimlik}
      >
        {yayin ? null : <option value="">{M.yok}</option>}
        {(yayin ? YAYIN_YONTEMLERI : YONTEMLER).map((v) => (
          <option key={v} value={v}>
            {M.ad[v]}
          </option>
        ))}
      </select>
      <small id={kimlik} className="kazu-soluk">
        {secili ? M.aciklama[secili] : M.ipucu}
      </small>
    </label>
  );
}

/** What an advisor asks about the method; the same for every student and never sent anywhere. */
export function YontemSorulari({ y }: { y: Yolculuk }) {
  const yontem = yontemi(y);
  // Mixed methods answer for both sides, so nothing of either is left out.
  const gruplar: [string | null, Record<string, string>][] =
    yontem === 'karma'
      ? [
          [null, M.sorular.karma],
          [M.ad.nicel, M.sorular.nicel],
          [M.ad.nitel, M.sorular.nitel],
        ]
      : [[null, M.sorular[yontem ?? 'yok']]];
  if (uygulamaSorulur(y)) gruplar.push([M.uygulama.baslik, M.uygulama.sorular]);
  return (
    <div className="kural-kapali">
      <h3>{M.sorularBaslik}</h3>
      <p className="kazu-soluk">{M.sorularAlt}</p>
      {gruplar.map(([baslik, sorular]) => (
        <Fragment key={baslik}>
          {baslik ? <h4>{baslik}</h4> : null}
          <ol>
            {Object.values(sorular).map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </Fragment>
      ))}
    </div>
  );
}

/** Published texts only: the method the student had chosen is not the one in use any more. */
export function YontemDegisti({ y }: { y: Yolculuk }) {
  const d = yontemDegisti(y);
  return d ? (
    <p>{M.degisti.replace('{eski}', () => M.ad[d.eski]).replace('{yeni}', () => M.ad[d.yeni])}</p>
  ) : null;
}
