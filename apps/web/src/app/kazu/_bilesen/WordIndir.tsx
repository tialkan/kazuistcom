'use client';

import { useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import { type Yolculuk } from '../_cekirdek/yolculuk.ts';
import type { PmDugum } from '../_cekirdek/analiz.ts';

const Y = tr.yol;

/** Over a proposal: the question the advisor looks for first, or that there is none yet. */
export const arastirmaSorusu = (y: Yolculuk): [string, string] => [
  Y.asama.konu.alan.soru.etiket,
  (y.alanlar['konu.soru'] ?? '').trim() || Y.arastirmaSorusuYok,
];

/** The filled fields of a stage as a Word document: one heading per question, one paragraph per line. */
export function WordIndir({
  ad,
  alanlar,
  bas,
}: {
  ad: string;
  alanlar: [string, string][];
  /** Stands first, and is no reason to download by itself. */
  bas?: [string, string] | undefined;
}) {
  const [durum, setDurum] = useState<'bos' | 'hazirlaniyor' | 'hata'>('bos');
  const dolu = alanlar.filter(([, v]) => v.trim());
  const indir = async () => {
    setDurum('hazirlaniyor');
    try {
      const { dosyaAdi, taslakDocx } = await import('../_cekirdek/docx-aktar.ts');
      const govde: PmDugum = {
        type: 'doc',
        content: [...(bas ? [bas] : []), ...dolu].flatMap(([etiket, v]) => [
          { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: etiket }] },
          ...v
            .split(/\n+/)
            .filter((x) => x.trim())
            .map((x) => ({ type: 'paragraph', content: [{ type: 'text', text: x.trim() }] })),
        ]),
      };
      const bayt = await taslakDocx(govde, ad);
      const url = URL.createObjectURL(new Blob([bayt as BlobPart]));
      const bag = document.createElement('a');
      bag.href = url;
      bag.download = dosyaAdi(ad);
      bag.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setDurum('bos');
    } catch {
      setDurum('hata');
    }
  };
  return (
    <p>
      <button
        type="button"
        className="kazu-ikincil"
        disabled={!dolu.length || durum === 'hazirlaniyor'}
        onClick={() => void indir()}
      >
        {durum === 'hazirlaniyor' ? Y.hazirlaniyor : Y.word}
      </button>
      <span role="alert">{durum === 'hata' ? ` ${Y.wordHata}` : null}</span>
    </p>
  );
}
