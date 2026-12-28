'use client';

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import Link from 'next/link';
import type { Belge } from '../_cekirdek/hesap.ts';
import type { Ayrilanlar } from '../_editor/Ayrilanlar.tsx';
import type { Ayrilan } from '../_editor/depo.ts';
import { HesaptanAcici } from './HesaptanAcici.tsx';
import type { KayitYeri } from './kayit-yeri.ts';
import type { MasaOlaylari, Taslak, Tur, Yoldan } from './taslak.ts';

/**
 * The start screen of /kazu. The server prints it whole and this file makes it work; two more downloads follow. The
 * storage (kayit-yeri.ts) comes at once, the desk (masa-modulu.ts: editor, panel, account copy, backup) when the student
 * turns to the form. Every KB in the first one delays the first screen on a phone, so nothing here may import the
 * dictionaries, `_cekirdek` or `_editor` except as types (tests/e2e/specs/kazu-ilk-bes-dakika.spec.ts).
 *
 * The browser holds the working copy (IndexedDB, _editor/taslak-kaydi.ts); the account copy is optional and follows
 * it (hesap.ts, ADR-0042).
 */
/** The texts of the start screen, given by the page so that the browser does not download all of kazu.json for them. */
export interface GirisMetni {
  soru: string;
  alt: string;
  /** In the order they are offered. */
  turler: readonly (readonly [Tur, string])[];
  kayitli: string;
  /** A draft without a title, by its kind, and by the day it was last open when that is known. */
  adsizTur: string;
  adsizTarih: string;
  adsiz: string;
  konu: string;
  devam: string;
  yolAlt: string;
  yol: string;
  dogrudan: string;
  baslikEtiket: string;
  baslikIpucu: string;
  basla: string;
  /** For a student who comes from the writing stage of the road map. */
  yoldan: {
    baslik: string;
    alt: string;
    tur: Record<Yoldan['tur'], string>;
    soru: string;
    don: string;
    baska: string;
  };
  hesap: string;
  yedek: string;
  aciliyor: string;
  acilamadi: string;
  silOnay: string;
}

type Modul = typeof import('./masa-modulu.ts');
const masaModulu = () => import('./masa-modulu.ts');

const DEVAM = '#devam';

/** After the first paint: the storage must not compete with the first screen. A tab in the background paints nothing. */
const ilkBoyama = () =>
  new Promise<void>((r) => {
    requestAnimationFrame(() => setTimeout(r, 0));
    setTimeout(r, 300);
  });

export function YazimMasasi({
  hesapAcik,
  metin,
  betiksiz,
  tanitim,
}: {
  hesapAcik: boolean;
  metin: GirisMetni;
  /** Rendered by the server: said only without scripts. */
  betiksiz: ReactNode;
  /** Rendered by the server: what Kazu is, and the collage. */
  tanitim: ReactNode;
}) {
  const [modul, setModul] = useState<Modul | null>(null);
  const [taslak, setTaslak] = useState<Taslak | null>(null);
  const [ayrilanlar, setAyrilanlar] = useState<Ayrilan[]>([]);
  const [mesaj, setMesaj] = useState<string | null>(null);
  /** Null until the drafts of this browser are read; the form opens then. */
  const [yer, setYer] = useState<KayitYeri | null>(null);
  /** Set when the road map sent a student here who has nothing to go on with: the map must not be offered again. */
  const [yoldan, setYoldan] = useState<Yoldan | null>(null);
  const [surum, setSurum] = useState(0);
  const olaylar = useRef<MasaOlaylari | null>(null);
  const { acilamadi } = metin;
  useEffect(() => {
    let iptal = false;
    let kilit: KayitYeri['kilit'] | null = null;
    void ilkBoyama()
      .then(() => import('./kayit-yeri.ts'))
      .then((m) => (iptal ? null : m.kayitYeriniAc(() => olaylar.current)))
      .then(
        (y) => {
          if (!y) return;
          if (iptal) return y.kilit.kapat();
          kilit = y.kilit;
          setAyrilanlar(y.ayrilanlar);
          if (!y.kayitli && location.hash === DEVAM) setYoldan(y.yoldan);
          setYer(y);
        },
        () => {
          if (!iptal) setMesaj(acilamadi);
        },
      );
    return () => {
      iptal = true;
      kilit?.kapat();
    };
  }, [acilamadi]);

  const acilisi = (m: Modul, { yerel, kilit }: KayitYeri) =>
    m.acilis({
      yerel,
      kilit,
      ac: (t) => {
        setMesaj(null);
        setTaslak(t);
        setSurum((n) => n + 1);
      },
      kapat: () => setTaslak(null),
      mesaj: setMesaj,
    });
  const mesgul = useRef(false);
  /**
   * Loads the desk, then does one thing with it. In this order: a desk that cannot be loaded has not taken the draft
   * from another tab and has not replaced anything.
   */
  const yap = async <T,>(
    is: (a: ReturnType<typeof acilisi>, y: KayitYeri) => Promise<T>,
  ): Promise<T | undefined> => {
    if (!yer || mesgul.current) return undefined;
    mesgul.current = true;
    setMesaj(null);
    // Said only when there is something to wait for.
    const bekle = setTimeout(() => setMesaj(metin.aciliyor), 200);
    try {
      let m = modul;
      try {
        m ??= await masaModulu();
      } catch {
        setMesaj(metin.acilamadi);
        return undefined;
      } finally {
        clearTimeout(bekle);
      }
      setModul(m);
      setMesaj(null);
      return await is(acilisi(m, yer), yer);
    } finally {
      mesgul.current = false;
    }
  };

  // From the road map or back from the key page (`#devam`, (hesap)/_bilesen/kazu-donus.ts): the saved draft opens at once.
  const devamDendi = useRef(false);
  useEffect(() => {
    if (!yer?.kayitli || devamDendi.current || location.hash !== DEVAM) return;
    devamDendi.current = true;
    history.replaceState(history.state, '', location.pathname);
    void yap((a) => a.devam(yer.kayitli));
  });

  if (taslak && modul && yer) {
    // The editor would open unknown content as an empty page and save that over it, so it is not built at all.
    const yabanci = modul.acilamayan(taslak.govde);
    if (yabanci.length) return <modul.Acilamadi turler={yabanci} onDon={() => setTaslak(null)} />;
    const { uygula, yeniden } = acilisi(modul, yer);
    return (
      <modul.Masa
        key={surum}
        ilk={taslak}
        yerel={yer.yerel}
        kilit={yer.kilit}
        olaylar={olaylar}
        yeniden={yeniden}
        hesapAcik={hesapAcik}
        uygula={uygula}
      />
    );
  }
  return (
    <Giris
      hazir={!!yer}
      metin={metin}
      betiksiz={betiksiz}
      tanitim={tanitim}
      kayitli={yer?.kayitli ?? null}
      tarih={yer?.tarih ?? null}
      yolVar={!!yer?.yoldan}
      mesaj={mesaj}
      onDevam={() => void yap((a, y) => a.devam(y.kayitli))}
      onBasla={(tur, baslik) => void yap((a) => a.baslat(tur, baslik, yoldan?.soru))}
      yoldan={yoldan}
      onBaska={() => setYoldan(null)}
      onYedek={(f) => void yap((a) => a.yedektenAc(f))}
      hesaptanAc={hesapAcik ? async (b) => (await yap((a) => a.hesaptanAc(b))) ?? false : null}
      onHata={() => setMesaj(metin.acilamadi)}
    >
      {ayrilanlar.length ? (
        <AyrilanKopyalar
          liste={ayrilanlar}
          adsiz={metin.adsiz}
          onAc={(a) =>
            void yap(async (acan, { yerel }) => {
              await acan.ayrilaniAc(a.no);
              setAyrilanlar(await yerel.ayrilanlar());
            })
          }
          onSil={(a) => {
            if (!yer || !window.confirm(metin.silOnay)) return;
            void yer.yerel
              .ayrilaniSil(a.no)
              .then(() => yer.yerel.ayrilanlar())
              .then(setAyrilanlar);
          }}
        />
      ) : null}
    </Giris>
  );
}

/** The kept copies are rare, so the list comes only to a browser that has some. */
function AyrilanKopyalar(p: Parameters<typeof Ayrilanlar>[0]) {
  const [Liste, setListe] = useState<ComponentType<typeof p> | null>(null);
  useEffect(() => {
    void import('../_editor/Ayrilanlar.tsx').then((m) => setListe(() => m.Ayrilanlar));
  }, []);
  return Liste ? <Liste {...p} /> : null;
}

/**
 * One question, what the student is writing, and one primary action that follows from the answer: the saved draft if
 * there is one, the road map for a thesis, the desk for the rest.
 */
function Giris({
  hazir,
  metin: G,
  betiksiz,
  tanitim,
  kayitli,
  tarih,
  yolVar,
  mesaj,
  onDevam,
  onBasla,
  yoldan,
  onBaska,
  onYedek,
  hesaptanAc,
  onHata,
  children,
}: {
  hazir: boolean;
  metin: GirisMetni;
  betiksiz: ReactNode;
  tanitim: ReactNode;
  kayitli: Taslak | null;
  /** ISO day. */
  tarih: string | null;
  /** A journey is stored in this browser. */
  yolVar: boolean;
  mesaj: string | null;
  onDevam: () => void;
  onBasla: (tur: Tur, baslik: string) => void;
  yoldan: Yoldan | null;
  /** The student writes something other than the thesis. */
  onBaska: () => void;
  onYedek: (f: File) => void;
  /** Null while storing in the account is off. */
  hesaptanAc: ((b: Belge) => Promise<boolean>) | null;
  onHata: () => void;
  /** The kept copies. */
  children: ReactNode;
}) {
  const [tur, setTur] = useState<Tur>('tez');
  const [baslik, setBaslik] = useState('');
  const h1 = useRef<HTMLHeadingElement>(null);
  const birincil = kayitli ? 'devam' : tur === 'tez' ? 'yol' : 'basla';
  const sinif = (e: typeof birincil) => (e === birincil ? 'kazu-birincil' : 'kazu-ikincil');
  // The desk starts to load when the student turns to the form, so a click on "start" waits less. A failure is told
  // when the desk is asked for.
  const isin = () => void masaModulu().catch(() => {});
  return (
    <div className="kazu kazu-giris">
      <section className="kazu-giris__kutu">
        <Link href="/" className="kazu-marka">
          Kazuist
        </Link>
        <h1 id="kazu-soru" ref={h1} tabIndex={-1}>
          {yoldan ? G.yoldan.baslik : G.soru}
        </h1>
        <p className="kazu-soluk">{yoldan ? G.yoldan.alt : G.alt}</p>
        {betiksiz}
        <fieldset
          className="kazu-giris__form"
          disabled={!hazir}
          aria-labelledby="kazu-soru"
          onFocus={isin}
          onPointerEnter={isin}
        >
          {yoldan ? (
            <div className="kazu-giris__yol">
              <p>
                <strong>{G.yoldan.tur[yoldan.tur]}</strong>
              </p>
              {yoldan.soru ? (
                <p>
                  {G.yoldan.soru}: <q>{yoldan.soru}</q>
                </p>
              ) : null}
              <button type="button" className="kazu-birincil" onClick={() => onBasla('tez', '')}>
                {G.basla}
              </button>
              <Link href="/kazu/yol" className="kazu-ikincil">
                {G.yoldan.don}
              </Link>
              <button
                type="button"
                className="kazu-metin-dugme"
                onClick={() => {
                  onBaska();
                  // The button goes away with this screen.
                  h1.current?.focus();
                }}
              >
                {G.yoldan.baska}
              </button>
            </div>
          ) : (
            <>
              <div className="kazu-turler" role="radiogroup" aria-labelledby="kazu-soru">
                {G.turler.map(([t, ad]) => (
                  <label key={t} className={tur === t ? 'secili' : ''}>
                    <input type="radio" name="tur" checked={tur === t} onChange={() => setTur(t)} />
                    {ad}
                  </label>
                ))}
              </div>
              {/* The saved draft takes the place of the advice for a new student, so nothing moves when it is found. */}
              {kayitli || tur === 'tez' ? (
                <div className="kazu-giris__yol">
                  {kayitli ? (
                    <>
                      <p>
                        {G.kayitli}: <strong>{kayitli.baslik?.trim() || adsiz(G, kayitli.tur, tarih)}</strong>
                      </p>
                      <button type="button" className={sinif('devam')} onClick={onDevam}>
                        {G.devam}
                      </button>
                    </>
                  ) : (
                    <p>
                      {G.yolAlt}{' '}
                      <Link href="/kazu/konu" prefetch={false}>
                        {G.konu}
                      </Link>
                    </p>
                  )}
                  {tur === 'tez' || yolVar ? (
                    <Link href="/kazu/yol" className={sinif('yol')}>
                      {G.yol}
                    </Link>
                  ) : null}
                  {kayitli ? null : <p className="kazu-soluk">{G.dogrudan}</p>}
                </div>
              ) : null}
              <label className="kazu-alan">
                <span>{G.baslikEtiket}</span>
                <input value={baslik} onChange={(e) => setBaslik(e.target.value)} maxLength={200} />
                <small className="kazu-soluk">{G.baslikIpucu}</small>
              </label>
              <button type="button" className={sinif('basla')} onClick={() => onBasla(tur, baslik.trim())}>
                {G.basla}
              </button>
            </>
          )}
          {hesaptanAc ? (
            <HesaptanAcici tur="taslak" etiket={G.hesap} onAc={hesaptanAc} onHata={onHata} />
          ) : null}
          <label className="kazu-ikincil kazu-yedekten">
            {G.yedek}
            {/* A file chosen before the page can open it would be lost without a word. */}
            {hazir ? (
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  // the same file may be chosen again after a refusal
                  e.target.value = '';
                  if (f) onYedek(f);
                }}
              />
            ) : null}
          </label>
        </fieldset>
        <p className="kazu-giris__mesaj" role="status">
          {mesaj}
        </p>
        {children}
      </section>
      {tanitim}
    </div>
  );
}

/** Says which text it is when the student gave it no title. */
function adsiz(G: GirisMetni, tur: Tur, tarih: string | null): string {
  const ad = G.turler.find(([t]) => t === tur)?.[1];
  if (!ad) return G.adsiz;
  if (!tarih) return G.adsizTur.replace('{tur}', ad);
  const gun = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(tarih),
  );
  return G.adsizTarih.replace('{tur}', ad).replace('{tarih}', gun);
}
