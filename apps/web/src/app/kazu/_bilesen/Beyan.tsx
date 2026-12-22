'use client';

import { useEffect, useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import { kayitlar, kullanimOzeti, type KullanimSatiri } from '../_cekirdek/yz-kayit.ts';

const B = tr.beyan;
const doldur = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => String(v[k] ?? m));
const gun = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

const satir = (s: KullanimSatiri) =>
  doldur(s.ilk === s.son ? B.satirTek : B.satir, {
    adim: B.adim[s.adim],
    sayi: s.sayi,
    ilk: gun(s.ilk),
    son: gun(s.son),
    model: s.modeller.join(', '),
  });

/** Draft of the AI use declaration, from what Kazu logged in this browser (ADR-0041 item 7). The student edits it. */
export function Beyan() {
  const [metin, setMetin] = useState<string | null>(null);
  const [kopya, setKopya] = useState('');
  useEffect(() => {
    const k = kullanimOzeti(kayitlar());
    setMetin(k.length ? [B.giris, ...k.map(satir), B.son].join('\n') : '');
  }, []);
  if (metin === null) return null;
  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText(metin);
      setKopya(B.kopyalandi);
    } catch {
      setKopya(B.kopyalanamadi);
    }
  };
  return (
    <section className="kazu-beyan" aria-labelledby="kazu-beyan">
      <h3 id="kazu-beyan">{B.baslik}</h3>
      <p className="kazu-soluk">{B.aciklama}</p>
      {metin ? (
        <>
          <label className="kazu-alan">
            <span>{B.etiket}</span>
            <textarea rows={8} value={metin} onChange={(e) => setMetin(e.target.value)} />
          </label>
          <button type="button" className="kazu-ikincil" onClick={() => void kopyala()}>
            {B.kopyala}
          </button>
          <span role="status"> {kopya}</span>
        </>
      ) : (
        <p>{B.yok}</p>
      )}
    </section>
  );
}
