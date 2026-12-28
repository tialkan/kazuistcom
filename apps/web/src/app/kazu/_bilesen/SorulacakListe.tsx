'use client';

import { useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';

const L = tr.yol.soru.sorulacaklar;

/** One line of the list, as plain text: this file knows neither the journey nor the correction list. */
export interface Sorulacak {
  no: string;
  /** Where it comes from: the stage, or the correction list. */
  nereden: string;
  soru: string;
  onAc: () => void;
  onCikar?: () => void;
}

/** The questions grouped by where they come from, in the order they were given. */
export function gruplar(liste: readonly Pick<Sorulacak, 'nereden' | 'soru'>[]) {
  const m = new Map<string, string[]>();
  for (const { nereden, soru } of liste) m.set(nereden, [...(m.get(nereden) ?? []), soru]);
  return [...m].map(([baslik, satirlar]) => ({ baslik, satirlar }));
}
export const duzMetin = (liste: readonly Pick<Sorulacak, 'nereden' | 'soru'>[]): string =>
  [L.baslik, ...gruplar(liste).map((g) => [g.baslik, ...g.satirlar.map((s) => `- ${s}`)].join('\n'))].join(
    '\n\n',
  );

/** What the student takes to the advisor, on the page, to copy, and as a Word file. Nothing of it is sent anywhere. */
export function SorulacakListe({
  liste,
  odak,
}: {
  liste: readonly Sorulacak[];
  /** Takes the focus when the last row is taken off. */
  odak: string;
}) {
  /** The row goes away with its button: on to the question of the next one, never to a second "take off". */
  const cikar = (dugme: HTMLElement, is: () => void) => {
    const li = dugme.closest('li');
    const komsu = (li?.nextElementSibling ?? li?.previousElementSibling)?.querySelector('button');
    (komsu ?? document.getElementById(odak))?.focus();
    is();
  };
  const [durum, setDurum] = useState<'bos' | 'hazirlaniyor' | 'hata' | 'kopyalandi' | 'kopyalanamadi'>('bos');
  const metin = duzMetin(liste);
  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText(metin);
      setDurum('kopyalandi');
    } catch {
      setDurum('kopyalanamadi');
    }
  };
  const indir = async () => {
    setDurum('hazirlaniyor');
    try {
      const { sayfaDocx } = await import('../_cekirdek/sayfa-docx.ts');
      const bayt = await sayfaDocx({ baslik: L.baslik, parcalar: gruplar(liste), notlar: L.notlar });
      const url = URL.createObjectURL(new Blob([bayt as BlobPart]));
      const bag = document.createElement('a');
      bag.href = url;
      bag.download = `${L.dosya}.docx`;
      bag.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setDurum('bos');
    } catch {
      setDurum('hata');
    }
  };
  return (
    <>
      <p className="kazu-soluk">{L.ne}</p>
      <ul className="yol-sorular">
        {liste.map((x) => (
          <li key={x.no}>
            <button type="button" className="kazu-metin-dugme" onClick={x.onAc}>
              {x.soru}
            </button>
            <small className="kazu-soluk">{x.nereden}</small>
            {x.onCikar ? (
              <button
                type="button"
                className="kazu-metin-dugme"
                aria-label={`${L.cikar}: ${x.soru}`}
                onClick={(e) => x.onCikar && cikar(e.currentTarget, x.onCikar)}
              >
                {L.cikar}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      <p className="kazu-sor__eylem">
        <button
          type="button"
          className="kazu-ikincil"
          disabled={durum === 'hazirlaniyor'}
          onClick={() => void indir()}
        >
          {durum === 'hazirlaniyor' ? tr.yol.hazirlaniyor : tr.yol.word}
        </button>
        <button type="button" className="kazu-ikincil" onClick={() => void kopyala()}>
          {L.kopyala}
        </button>
      </p>
      <p role="status" className="yol-bildirim">
        {durum === 'hata'
          ? tr.yol.wordHata
          : durum === 'kopyalandi' || durum === 'kopyalanamadi'
            ? L[durum]
            : null}
      </p>
      {durum === 'kopyalanamadi' ? (
        <label className="kazu-alan">
          <span>{L.metin}</span>
          <textarea rows={8} readOnly value={metin} onFocus={(e) => e.currentTarget.select()} />
        </label>
      ) : null}
    </>
  );
}
