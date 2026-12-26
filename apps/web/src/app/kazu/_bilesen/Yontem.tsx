'use client';

import { useId } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  alanYaz,
  veriKaynaklari,
  YONTEM,
  YONTEMLER,
  yontemi,
  type Yolculuk,
  type Yontem,
} from '../_cekirdek/yolculuk.ts';

const M = tr.yol.yontem;

/** How the question will be answered. Not asked of a student who works with published texts only. */
export function YontemSec({
  y,
  guncelle,
}: {
  y: Yolculuk;
  guncelle: (d: (onceki: Yolculuk) => Yolculuk) => void;
}) {
  const kimlik = useId();
  if (veriKaynaklari(y).includes('yayin')) return null;
  const secili = yontemi(y);
  return (
    <label className="kazu-alan">
      <span>{M.soru}</span>
      <select
        value={secili ?? ''}
        onChange={(e) => {
          const v = e.target.value;
          guncelle((s) => alanYaz(s, YONTEM, v));
        }}
        aria-describedby={kimlik}
      >
        <option value="">{M.yok}</option>
        {YONTEMLER.map((v) => (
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
