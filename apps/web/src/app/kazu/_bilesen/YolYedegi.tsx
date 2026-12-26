'use client';

import { useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import { YedekSatiri } from '../_editor/Koruma.tsx';

const B = tr.yol.yedek;

/** The backup line of the road map: a student who never opens the desk has the same work to lose. */
export function YolYedegi({
  hesapta,
  yolculuk,
  onAcildi,
}: {
  hesapta: boolean;
  /** The journey on the page. */
  yolculuk: () => object;
  onAcildi: () => void;
}) {
  const [mesaj, setMesaj] = useState<string | null>(null);
  const ac = async (f: File) => {
    setMesaj(null);
    try {
      const { yoldanYedekAc } = await import('./yol-yedegi.ts');
      if (await yoldanYedekAc(f, setMesaj)) onAcildi();
    } catch {
      setMesaj(B.hata);
    }
  };
  return (
    <div className="yol-yedek">
      <YedekSatiri
        hesapta={hesapta}
        yolculuk={yolculuk}
        taslak={async () => {
          setMesaj(null);
          try {
            return await (await import('./yol-yedegi.ts')).masadakiTaslak();
          } catch (e) {
            // A file without the draft would later pass for a full backup.
            setMesaj(B.taslakYok);
            throw e;
          }
        }}
      />
      <label className="kazu-ikincil kazu-yedekten">
        {B.ac}
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void ac(f);
          }}
        />
      </label>
      <p role="status">{mesaj}</p>
    </div>
  );
}
