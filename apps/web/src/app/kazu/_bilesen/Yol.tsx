'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { HesaptanAcici } from './HesaptanAcici.tsx';
import { Kur, type KurCevabi } from './Kur.tsx';
import type { KurVerisi } from './kur-verisi.ts';
import { kutu } from './taslak.ts';
import { YOL_ANAHTARI } from './yol-anahtari.ts';

export interface YolMetni {
  hesap: string;
  aciliyor: string;
  acilamadi: string;
  yeniden: string;
  yedekAc: string;
  yedekHata: string;
}

type Modul = typeof import('./YolHaritasi.tsx');
const haritaModulu = () => import('./YolHaritasi.tsx');

/**
 * The first screen of /kazu/yol. The server prints the setup form; a first visit loads only this file and the form.
 * The journey (YolHaritasi.tsx) is downloaded at once for a browser that holds one, and otherwise when the student
 * turns to the form.
 */
export function Yol({
  hesapAcik,
  metin,
  veri,
  tanitim,
}: {
  hesapAcik: boolean;
  metin: YolMetni;
  veri: KurVerisi;
  /** Rendered by the server: what the journey is, and the collage. */
  tanitim: ReactNode;
}) {
  /** `bakiliyor` until this browser's storage is read; `aciliyor` while a stored journey is being opened. */
  const [durum, setDurum] = useState<'bakiliyor' | 'yeni' | 'aciliyor' | 'acilamadi' | 'acik'>('bakiliyor');
  const [modul, setModul] = useState<Modul | null>(null);
  const [kurulum, setKurulum] = useState<KurCevabi | null>(null);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const yukle = async () => {
    const m = await haritaModulu();
    setModul(m);
    return m;
  };
  /** Opens the journey stored here. A record that is no journey leaves the form. */
  const kayitliyiAc = async () => {
    setDurum('aciliyor');
    try {
      setDurum((await yukle()).acilabilir() ? 'acik' : 'yeni');
    } catch {
      setDurum('acilamadi');
    }
  };
  useEffect(() => {
    let kayitli = false;
    try {
      kayitli = !!kutu()?.getItem(YOL_ANAHTARI);
    } catch {
      // Storage blocked: nothing is stored here.
    }
    if (kayitli) void kayitliyiAc();
    else setDurum('yeni');
  }, []);
  const mesgul = useRef(false);
  const kur = async (c: KurCevabi) => {
    if (mesgul.current) return;
    mesgul.current = true;
    const bekle = setTimeout(() => setMesaj(metin.aciliyor), 200);
    try {
      await yukle();
      setKurulum(c);
      setDurum('acik');
    } catch {
      setMesaj(metin.acilamadi);
    } finally {
      clearTimeout(bekle);
      mesgul.current = false;
    }
  };
  const yedektenAc = async (f: File) => {
    setMesaj(null);
    try {
      const { yoldanYedekAc } = await import('./yol-yedegi.ts');
      if (await yoldanYedekAc(f, setMesaj)) await kayitliyiAc();
    } catch {
      setMesaj(metin.yedekHata);
    }
  };

  if (durum === 'acik' && modul)
    return <modul.YolHaritasi hesapAcik={hesapAcik} veri={veri} kurulum={kurulum} />;
  if (durum === 'aciliyor') return <p role="status">{metin.aciliyor}</p>;
  if (durum === 'acilamadi')
    return (
      <div role="alert">
        <p>{metin.acilamadi}</p>
        <button type="button" className="kazu-birincil" onClick={() => void kayitliyiAc()}>
          {metin.yeniden}
        </button>
      </div>
    );
  return (
    <Kur
      veri={veri}
      kapali={durum === 'bakiliyor'}
      tanitim={tanitim}
      onKur={(c) => void kur(c)}
      onIlgi={() => void haritaModulu().catch(() => {})}
      altinda={
        <>
          {hesapAcik ? (
            <HesaptanAcici
              tur="yolculuk"
              etiket={metin.hesap}
              onHata={() => setMesaj(metin.acilamadi)}
              onAc={async (b) => {
                const m = await yukle();
                if (!m.hesaptanYaz(b)) return false;
                setDurum('acik');
                return true;
              }}
            />
          ) : null}
          <label className="kazu-ikincil kazu-yedekten">
            {metin.yedekAc}
            {/* A file chosen before the page can open it would be lost without a word. */}
            {durum === 'yeni' ? (
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void yedektenAc(f);
                }}
              />
            ) : null}
          </label>
          <p className="kazu-giris__mesaj" role="status">
            {mesaj}
          </p>
        </>
      }
    />
  );
}
