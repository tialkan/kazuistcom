'use client';

import { useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { YedekSatiri } from '../../_editor/YedekSatiri.tsx';
import { KONU_ANAHTARI } from '../_cekirdek/konu.ts';

/**
 * The backup of the desk on the topic page: without an account it is the only way to another device, also for a student who
 * has no draft yet. The code of the file brings the editor, so it is loaded when a button is pressed.
 */
export function KonuYedegi({
  yalnizMesaj,
  dolu,
  onAcildi,
  onBitti,
}: {
  /** The screen has no room for the buttons; what was said about a file stays. */
  yalnizMesaj: boolean;
  /** There is something to lose; before that only a file can be opened. */
  dolu: boolean;
  /** The candidates here are others now. */
  onAcildi: () => void;
  /** The file was read, whatever came of it. */
  onBitti: () => void;
}) {
  const [mesaj, setMesaj] = useState<string | null>(null);
  const indir = async () => {
    setMesaj(null);
    try {
      const [{ masadakiTaslak }, { yedekIndir }] = await Promise.all([
        import('../../_bilesen/yol-yedegi.ts'),
        import('../../_editor/Koruma.tsx'),
      ]);
      const taslak = await masadakiTaslak().catch(() => undefined);
      // Without the draft it is no full backup: its date is not kept, and the student is told.
      yedekIndir(taslak ?? null, undefined, taslak !== undefined);
      if (taslak === undefined) setMesaj(tr.yedek.taslaksiz);
    } catch (e) {
      setMesaj(tr.yedek.indirilemedi);
      throw e;
    }
  };
  const ac = async (f: File) => {
    setMesaj(null);
    try {
      const { yoldanYedekAc } = await import('../../_bilesen/yol-yedegi.ts');
      if (await yoldanYedekAc(f, setMesaj, KONU_ANAHTARI)) onAcildi();
      onBitti();
    } catch {
      setMesaj(tr.yedek.acilamadi);
    }
  };
  if (yalnizMesaj)
    return (
      <p role="status" className="konu-bildirim">
        {mesaj}
      </p>
    );
  return (
    <div className="konu-yedek">
      {dolu ? <YedekSatiri hesapta={false} taslak={() => null} indir={indir} /> : null}
      <label className="kazu-metin-dugme kazu-yedekten">
        {yazim.yedek.ac}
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
