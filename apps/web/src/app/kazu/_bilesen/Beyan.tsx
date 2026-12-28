'use client';

import { useEffect, useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  beyanEksikleri,
  beyanMetni,
  beyanTemizle,
  bolumSorulur,
  cevapAlindi,
  type BeyanBilgisi,
  type BeyanEksigi,
} from '../_cekirdek/beyan.ts';
import { kayitDolu, kayitlar, kullanimOzeti, type KullanimSatiri } from '../_cekirdek/yz-kayit.ts';

const B = tr.beyan;

/**
 * Draft of the AI use declaration, from what Kazu logged in this browser (ADR-0041 item 7) and what the student adds.
 * It opens without any use of Kazu too: the student may have used another tool, and a cleared browser has no record.
 * The answers belong to the journey or the draft, so they are saved with it.
 */
export function Beyan({
  bilgi: kayitli,
  onDegis,
}: {
  bilgi: BeyanBilgisi;
  onDegis: (p: Partial<BeyanBilgisi>) => void;
}) {
  const [satirlar, setSatirlar] = useState<KullanimSatiri[] | null>(null);
  const [kopya, setKopya] = useState<{ metin: string; eksik: BeyanEksigi[] } | null>(null);
  const [dolu, setDolu] = useState(false);
  useEffect(() => {
    const k = kayitlar();
    setSatirlar(kullanimOzeti(k));
    setDolu(kayitDolu(k));
  }, []);
  if (!satirlar) return null;
  const bilgi = beyanTemizle(kayitli);
  const kazu = satirlar.length > 0;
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
  const alan = (a: 'diger' | 'dogrulama' | 'bolumler', etiket: string = B[a].etiket) => (
    <label key={a} className="kazu-alan">
      <span>{etiket}</span>
      <textarea
        rows={a === 'diger' ? 3 : 2}
        value={bilgi[a]}
        placeholder={B[a].ipucu}
        onChange={(e) => degis({ [a]: e.target.value })}
      />
    </label>
  );
  return (
    <section className="kazu-beyan" aria-labelledby="kazu-beyan">
      <h3 id="kazu-beyan">{B.baslik}</h3>
      <p className="kazu-soluk">{B.aciklama}</p>
      {kazu ? null : <p>{B.yok}</p>}
      {dolu ? <p className="yol-uyari">{B.dolu}</p> : null}
      {alan('diger')}
      {metin ? (
        <>
          {alan('dogrulama', kazu ? B.dogrulama.etiket : B.dogrulama.etiketDiger)}
          {bolumSorulur(satirlar) ? alan('bolumler') : null}
          <fieldset className="yol-secim">
            <legend>{B.onay.baslik}</legend>
            {([...(cevapAlindi(satirlar) ? (['alindi'] as const) : []), 'metin', 'kaynak'] as const).map(
              (a) => (
                <label key={a}>
                  <input
                    type="checkbox"
                    checked={bilgi[a]}
                    onChange={(e) => degis({ [a]: e.target.checked })}
                  />
                  <span>{B.onay[a]}</span>
                </label>
              ),
            )}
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
      ) : null}
    </section>
  );
}
