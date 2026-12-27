'use client';

import { useId } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  alanYaz,
  yayinaDayali,
  YAYIN_YONTEMLERI,
  YONTEM,
  YONTEMLER,
  yontemi,
  type Yolculuk,
  type Yontem,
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

/** Mixed methods take the first two questions of each side after their own. */
const sorulari = (v: Yontem | null): string[] =>
  v === 'karma'
    ? [M.sorular.karma, M.sorular.nicel, M.sorular.nitel].flatMap((s) => Object.values(s).slice(0, 2))
    : Object.values(M.sorular[v ?? 'yok']);

/** What an advisor asks about the method; the same for every student and never sent anywhere. */
export function YontemSorulari({ yontem }: { yontem: Yontem | null }) {
  return (
    <div className="kural-kapali">
      <h3>{M.sorularBaslik}</h3>
      <p className="kazu-soluk">{M.sorularAlt}</p>
      <ol>
        {sorulari(yontem).map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </div>
  );
}
