'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { HesaptanAcici } from './HesaptanAcici.tsx';
import { Kur, kurGecmisiniSil, type KurCevabi } from './Kur.tsx';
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
type Teklif = typeof import('../konu/_bilesen/YolTeklifi.tsx').YolTeklifi;
/**
 * The offer of a candidate chosen on /kazu/konu. Its code comes only where candidates are stored, and together with the
 * journey: arriving later it would push down the cards under it. The journey opens without it if it does not come.
 */
const teklifModulu = async (): Promise<Teklif | null> => {
  try {
    if (kutu()?.getItem('kazu.konu.v1') == null) return null;
    return (await import('../konu/_bilesen/YolTeklifi.tsx')).YolTeklifi;
  } catch {
    return null;
  }
};

/**
 * The first screen of /kazu/yol. The server prints the first question; a first visit loads only this file and the questions.
 * The journey (YolHaritasi.tsx) is downloaded at once for a browser that holds one, and otherwise when the student
 * turns to the form.
 */
export function Yol({
  hesapAcik,
  yorumAcik,
  metin,
  veri,
  tanitim,
}: {
  hesapAcik: boolean;
  /** Kazu's comments are open (yorum-acik.tsx). */
  yorumAcik: boolean;
  metin: YolMetni;
  veri: KurVerisi;
  /** Rendered by the server: what the journey is, and the collage. */
  tanitim: ReactNode;
}) {
  /** `bakiliyor` until this browser's storage is read; `aciliyor` while a stored journey is being opened. */
  const [durum, setDurum] = useState<'bakiliyor' | 'yeni' | 'aciliyor' | 'acilamadi' | 'acik'>('bakiliyor');
  const [modul, setModul] = useState<Modul | null>(null);
  const [teklif, setTeklif] = useState<Teklif | null>(null);
  const [kurulum, setKurulum] = useState<KurCevabi | null>(null);
  const [mesaj, setMesaj] = useState<string | null>(null);
  /** There is an entry this version cannot open: said over the form. */
  const [okunamadi, setOkunamadi] = useState<string | null>(null);
  /** The form was sent, but another tab had set a journey up meanwhile. */
  const [bildirim, setBildirim] = useState<string | null>(null);
  const yukle = async () => {
    const [m, t] = await Promise.all([haritaModulu(), teklifModulu()]);
    setModul(m);
    setTeklif(() => t);
    return m;
  };
  /** Opens the journey stored here. A record that cannot be opened leaves the form, and says that it is there. */
  const kayitliyiAc = async () => {
    setDurum('aciliyor');
    try {
      const m = await yukle();
      const kayit = m.kayitDurumu();
      setOkunamadi(kayit === 'okunamadi' ? m.KAYIT_METNI.okunamadi : null);
      setDurum(kayit === 'var' ? 'acik' : 'yeni');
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
      const m = await yukle();
      // Another tab may have set one up while this form was open; that one is opened, as the form promises.
      if (m.kayitDurumu() === 'var') setBildirim(m.KAYIT_METNI.formUygulanmadi);
      else if (await m.okunamayaniAyir()) setKurulum(c);
      else return setMesaj(m.KAYIT_METNI.yerYok);
      setDurum('acik');
      kurGecmisiniSil();
    } catch {
      setMesaj(metin.acilamadi);
    } finally {
      clearTimeout(bekle);
      mesgul.current = false;
    }
  };
  const [yedekSozu, setYedekSozu] = useState<string | null>(null);
  const yedektenAc = async (f: File) => {
    setMesaj(null);
    try {
      const { yoldanYedekAc } = await import('./yol-yedegi.ts');
      // The form goes away with its message once the map opens: the map says it then.
      let son: string | null = null;
      const soyle = (m: string) => setMesaj((son = m));
      if (await yoldanYedekAc(f, soyle)) {
        setYedekSozu(son);
        await kayitliyiAc();
      }
    } catch {
      setMesaj(metin.yedekHata);
    }
  };

  if (durum === 'acik' && modul)
    return (
      <modul.YorumAyari acik={yorumAcik}>
        <modul.YolHaritasi
          Kur={Kur}
          hesapAcik={hesapAcik}
          veri={veri}
          kurulum={kurulum}
          ilkBildirim={bildirim}
          yedekSozu={yedekSozu}
          Teklif={teklif}
        />
      </modul.YorumAyari>
    );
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
    <>
      <div role="alert">{okunamadi ? <p className="kazu-uyari">{okunamadi}</p> : null}</div>
      <Kur
        veri={veri}
        kapali={durum === 'bakiliyor'}
        tanitim={tanitim}
        mesaj={mesaj}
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
                  if (!(await m.hesaptanYaz(b))) return false;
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
          </>
        }
      />
    </>
  );
}
