'use client';

import tr from '@kazuist/i18n/tr/kazu.json';
import { DISIPLINLER, type Disiplin } from '../_cekirdek/disiplin.ts';
import { DisiplinAlani } from './DisiplinAlani.tsx';

const D = tr.disiplin;
const secenek = DISIPLINLER.map((d) => [d, D.ad[d]] as const);

/** The field of study, asked in the setup of the journey and on the writing desk. */
export function DisiplinSec({
  kimlik,
  deger,
  not,
  onDegis,
}: {
  kimlik?: string;
  deger: Disiplin | null;
  not?: string;
  onDegis: (d: Disiplin | null) => void;
}) {
  return (
    <DisiplinAlani
      metin={{ etiket: D.etiket, yok: D.yok, ipucu: not ?? D.ipucu, secenek }}
      deger={deger}
      onDegis={onDegis}
      {...(kimlik ? { kimlik } : {})}
    />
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
