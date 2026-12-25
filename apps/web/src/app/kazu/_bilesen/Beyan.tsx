'use client';

import { useEffect, useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  beyanEksikleri,
  beyanMetni,
  bolumSorulur,
  type BeyanBilgisi,
  type BeyanEksigi,
} from '../_cekirdek/beyan.ts';
import { kayitlar, kullanimOzeti, type KullanimSatiri } from '../_cekirdek/yz-kayit.ts';
import '../yol/yol.css';

const B = tr.beyan;

/**
 * Draft of the AI use declaration, from what Kazu logged in this browser (ADR-0041 item 7) and what the student adds.
 * The answers belong to the journey or the draft, so they are saved with it.
 */
export function Beyan({
  bilgi,
  onDegis,
}: {
  bilgi: BeyanBilgisi;
  onDegis: (p: Partial<BeyanBilgisi>) => void;
}) {
  const [satirlar, setSatirlar] = useState<KullanimSatiri[] | null>(null);
  const [kopya, setKopya] = useState<{ metin: string; eksik: BeyanEksigi[] } | null>(null);
  useEffect(() => setSatirlar(kullanimOzeti(kayitlar())), []);
  if (!satirlar) return null;
  const metin = beyanMetni(satirlar, bilgi);
  const kopyala = async () => {
    const eksik = beyanEksikleri(satirlar, bilgi);
    try {
      await navigator.clipboard.writeText(metin);
      setKopya({ metin: B.kopyalandi, eksik });
    } catch {
      setKopya({ metin: B.kopyalanamadi, eksik });
    }
  };
  const degis = (p: Partial<BeyanBilgisi>) => {
    setKopya(null);
    onDegis(p);
  };
  return (
    <section className="kazu-beyan" aria-labelledby="kazu-beyan">
      <h3 id="kazu-beyan">{B.baslik}</h3>
      <p className="kazu-soluk">{B.aciklama}</p>
      {metin ? (
        <>
          {(['dogrulama', ...(bolumSorulur(satirlar) ? (['bolumler'] as const) : []), 'diger'] as const).map(
            (a) => (
              <label key={a} className="kazu-alan">
                <span>{B[a].etiket}</span>
                <textarea
                  rows={2}
                  value={bilgi[a]}
                  placeholder={B[a].ipucu}
                  onChange={(e) => degis({ [a]: e.target.value })}
                />
              </label>
            ),
          )}
          <fieldset className="yol-secim">
            <legend>{B.onay.baslik}</legend>
            {(['metin', 'kaynak'] as const).map((a) => (
              <label key={a}>
                <input
                  type="checkbox"
                  checked={bilgi[a]}
                  onChange={(e) => degis({ [a]: e.target.checked })}
                />
                <span>{B.onay[a]}</span>
              </label>
            ))}
          </fieldset>
          <label className="kazu-alan">
            <span>{B.etiket}</span>
            <textarea rows={12} readOnly value={metin} />
          </label>
          <button type="button" className="kazu-ikincil" onClick={() => void kopyala()}>
            {B.kopyala}
          </button>
          <div role="status">
            {kopya ? <p>{kopya.metin}</p> : null}
            {kopya?.eksik.map((e) => (
              <p key={e} className="yol-uyari">
                {B.eksik[e]}
              </p>
            ))}
          </div>
        </>
      ) : (
        <p>{B.yok}</p>
      )}
    </section>
  );
}
