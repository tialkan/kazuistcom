'use client';

import { useId } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import { disiplinCoz, DISIPLINLER, type Disiplin } from '../_cekirdek/disiplin.ts';

const D = tr.disiplin;

/** The field of study, asked in the setup of the journey and on the writing desk. */
export function DisiplinSec({
  deger,
  not,
  onDegis,
}: {
  deger: Disiplin | null;
  not?: string;
  onDegis: (d: Disiplin | null) => void;
}) {
  const kimlik = useId();
  return (
    <label className="kazu-alan">
      <span>{D.etiket}</span>
      <select
        value={deger ?? ''}
        onChange={(e) => onDegis(disiplinCoz(e.target.value))}
        aria-describedby={kimlik}
      >
        <option value="">{D.yok}</option>
        {DISIPLINLER.map((d) => (
          <option key={d} value={d}>
            {D.ad[d]}
          </option>
        ))}
      </select>
      <small id={kimlik} className="kazu-soluk">
        {not ?? D.ipucu}
      </small>
    </label>
  );
}

/** What an advisor of that field asks first; the same for every student and never sent anywhere. */
export function DisiplinSorulari({ disiplin }: { disiplin: Disiplin }) {
  return (
    <div className="kural-kapali">
      <h3>{D.sorularBaslik}</h3>
      <ol>
        {Object.entries(D.sorular[disiplin]).map(([n, s]) => (
          <li key={n}>{s}</li>
        ))}
      </ol>
    </div>
  );
}
