import { useId } from 'react';
import type { Disiplin } from '../_cekirdek/disiplin.ts';
import type { KurVerisi } from './kur-verisi.ts';

/** The field of study: a fixed list. */
export function DisiplinAlani({
  kimlik: alan,
  metin,
  deger,
  onDegis,
}: {
  kimlik?: string;
  metin: KurVerisi['disiplin'];
  deger: Disiplin | null;
  onDegis: (d: Disiplin | null) => void;
}) {
  const kimlik = useId();
  return (
    <label className="kazu-alan">
      <span>{metin.etiket}</span>
      <select
        id={alan}
        value={deger ?? ''}
        onChange={(e) => onDegis(metin.secenek.find(([d]) => d === e.target.value)?.[0] ?? null)}
        aria-describedby={kimlik}
      >
        <option value="">{metin.yok}</option>
        {metin.secenek.map(([d, ad]) => (
          <option key={d} value={d}>
            {ad}
          </option>
        ))}
      </select>
      <small id={kimlik} className="kazu-soluk">
        {metin.ipucu}
      </small>
    </label>
  );
}
