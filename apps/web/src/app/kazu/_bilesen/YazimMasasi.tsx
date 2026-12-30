'use client';

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import type { Belge } from '../_cekirdek/hesap.ts';
import type { Ayrilanlar } from '../_editor/Ayrilanlar.tsx';
import type { Ayrilan } from '../_editor/depo.ts';
import { HesaptanAcici } from './HesaptanAcici.tsx';
import type { KayitYeri, Ozet } from './kayit-yeri.ts';
import { tarihOku, type MasaOlaylari, type Taslak, type Tur, type Yoldan } from './taslak.ts';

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
  /** A draft without a title, by its kind. */
  adsizTur: string;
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
  donuyor: string;
  yeni: string;
  kelime: string;
  sonKayit: string;
  bozuk: string;
  okunamadi: string;
  indir: string;
}

type Modul = typeof import('./masa-modulu.ts');
const masaModulu = () => import('./masa-modulu.ts');

const DEVAM = '#devam';
/**
 * The address of the desk, so that a reload, a tab the phone threw away, and back and forward come back to the text and
 * not to a start screen that looks as if the work were gone. `#devam` is the way in from other pages.
 */
const MASA = '#masa';
const masaAdresi = () => location.hash === MASA || location.hash === DEVAM;
function adresYaz(hash: string, yerine: boolean) {
  try {
    history[yerine ? 'replaceState' : 'pushState'](null, '', location.pathname + location.search + hash);
  } catch {
    // WebKit refuses the hundredth new address in half a minute; the screen changes all the same.
  }
}

/** After the first paint: the storage must not compete with the first screen. A tab in the background paints nothing. */
const ilkBoyama = () =>
  new Promise<void>((r) => {
    requestAnimationFrame(() => setTimeout(r, 0));
    setTimeout(r, 300);
  });

export function YazimMasasi({
  hesapAcik,
  yorumAcik,
  metin,
  betiksiz,
  tanitim,
}: {
  hesapAcik: boolean;
  /** Kazu's comments are open (yorum-acik.tsx). */
  yorumAcik: boolean;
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
  /**
   * The text is on its way and the start screen stays out of sight. Null before the address can be read; the style
   * sheet decides by the address until then (`.kazu-hedef:target`).
   */
  const [donus, setDonus] = useState<boolean | null>(null);
  useLayoutEffect(() => setDonus(masaAdresi()), []);
  const olaylar = useRef<MasaOlaylari | null>(null);
  /** A draft is being opened because of the address: it must not be put up if the student has gone back since. */
  const adresten = useRef(false);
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
          if (iptal) return;
          setDonus(false);
          setMesaj(acilamadi);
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
        if (adresten.current && !masaAdresi()) return kilit.birak();
        setMesaj(null);
        setTaslak(t);
        setSurum((n) => n + 1);
        if (location.hash !== MASA) adresYaz(MASA, location.hash === DEVAM);
      },
      kapat: () => {
        setTaslak(null);
        if (masaAdresi()) adresYaz('', true);
      },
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

  // The screen follows the address: on arrival (a reload, `#devam` from the road map or the key page) and on back and
  // forward. It is read once the storage is open, so a "back" pressed while the page was loading counts too.
  const esitle = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    esitle.current = async () => {
      if (!yer) return;
      if (masaAdresi()) {
        if (taslak) return;
        if (!yer.ozet()) {
          setDonus(false);
          // Nothing to open: the desk's address would only hide what the start screen has to say.
          if (location.hash === MASA) adresYaz('', true);
          return;
        }
        setDonus(true);
        // Already on its way.
        if (mesgul.current) return;
        adresten.current = true;
        await yap((a) => a.devam(yer.kayitli));
        adresten.current = false;
        setDonus(false);
        return;
      }
      setDonus(false);
      if (!taslak) return;
      // Another fragment, such as the skip link: the desk stays and keeps its own address.
      if (location.hash) return adresYaz(MASA, true);
      // What is unsaved is stored first; if that fails, the desk stays.
      if ((await olaylar.current?.kapat()) === false) return adresYaz(MASA, false);
      // Forward again in the meantime.
      if (masaAdresi()) return;
      // The start screen writes nothing, so another tab may.
      yer.kilit.birak();
      setTaslak(null);
      // The heading of the start screen takes the focus, as a new page would.
      odakla.current = true;
    };
  });
  useEffect(() => {
    if (!yer) return;
    const oku = () => void esitle.current();
    window.addEventListener('popstate', oku);
    oku();
    return () => window.removeEventListener('popstate', oku);
  }, [yer]);
  const odakla = useRef(false);
  // Read again each time the desk closes: it is what was stored last.
  const ozet = useMemo(() => (taslak ? null : (yer?.ozet() ?? null)), [yer, taslak]);
  const sorun = useMemo(() => (taslak ? null : (yer?.sorun() ?? null)), [yer, taslak]);

  if (taslak && modul && yer) {
    // The editor would open unknown content as an empty page and save that over it, so it is not built at all.
    const yabanci = modul.acilamayan(taslak.govde);
    if (yabanci.length) return <modul.Acilamadi turler={yabanci} onDon={() => setTaslak(null)} />;
    const { uygula, yeniden } = acilisi(modul, yer);
    return (
      <modul.YorumAyari acik={yorumAcik}>
        <modul.Masa
          key={surum}
          ilk={taslak}
          acilisSozu={mesaj}
          yerel={yer.yerel}
          kilit={yer.kilit}
          olaylar={olaylar}
          yeniden={yeniden}
          hesapAcik={hesapAcik}
          uygula={uygula}
        />
      </modul.YorumAyari>
    );
  }
  return (
    <Giris
      hazir={!!yer}
      metin={metin}
      betiksiz={betiksiz}
      tanitim={tanitim}
      donus={donus}
      odakla={odakla}
      kayitli={ozet}
      sorun={sorun}
      onIndir={() => void yap((a) => a.yedekIndir())}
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
 * there is one, which then comes first; else the road map for a thesis, the desk for the rest.
 */
function Giris({
  hazir,
  metin: G,
  betiksiz,
  tanitim,
  donus,
  odakla,
  kayitli,
  sorun,
  onIndir,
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
  donus: boolean | null;
  /** Set when the desk was just closed. */
  odakla: { current: boolean };
  kayitli: Ozet | null;
  sorun: 'bozuk' | 'okunamadi' | null;
  onIndir: () => void;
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
  useEffect(() => {
    if (!odakla.current) return;
    odakla.current = false;
    h1.current?.focus();
  }, [odakla]);
  // As the script of page.tsx does on a full load, for a visit from another page of the app.
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-kazu-taslak', tarihOku() !== null);
  }, []);
  const birincil = kayitli ? 'devam' : tur === 'tez' ? 'yol' : 'basla';
  const sinif = (e: typeof birincil) => (e === birincil ? 'kazu-birincil' : 'kazu-ikincil');
  // The desk starts to load when the student turns to the form, so a click on "start" waits less. A failure is told
  // when the desk is asked for.
  const isin = () => void masaModulu().catch(() => {});
  return (
    <div className="kazu kazu-giris" data-donus={donus ?? undefined} data-bekliyor={hazir ? undefined : true}>
      {donus === false ? null : (
        <>
          <span id="masa" className="kazu-hedef" />
          <span id="devam" className="kazu-hedef" />
          <p className="kazu-donuyor" role="status">
            {G.donuyor}
          </p>
        </>
      )}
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
              {kayitli ? (
                <div className="kazu-giris__yol">
                  <p className="kazu-soluk">{G.kayitli}</p>
                  <p>
                    <strong>{kayitli.ad || adsiz(G, kayitli.tur)}</strong>
                  </p>
                  <p>
                    {G.kelime.replace('{n}', String(kayitli.kelime))}
                    {kayitli.tarih ? ` · ${G.sonKayit.replace('{tarih}', gun(kayitli.tarih))}` : ''}
                  </p>
                  <button type="button" className={sinif('devam')} onClick={onDevam}>
                    {G.devam}
                  </button>
                  {/* One row, so that the card moves what follows as little as it can when it appears. */}
                  <div className="kazu-giris__satir">
                    <button type="button" className="kazu-metin-dugme" onClick={onIndir}>
                      {G.indir}
                    </button>
                    <Link href="/kazu/yol" className="kazu-metin-dugme">
                      {G.yol}
                    </Link>
                  </div>
                </div>
              ) : sorun ? (
                <div className="kazu-giris__yol kazu-giris__sorun" role="alert">
                  <p>{G[sorun]}</p>
                  <div className="kazu-giris__satir">
                    <Link href="/kazu/yol" className="kazu-metin-dugme">
                      {G.yol}
                    </Link>
                  </div>
                </div>
              ) : null}
              <div className="kazu-turler" role="radiogroup" aria-labelledby="kazu-soru">
                {G.turler.map(([t, ad]) => (
                  <label key={t} className={tur === t ? 'secili' : ''}>
                    <input type="radio" name="tur" checked={tur === t} onChange={() => setTur(t)} />
                    {ad}
                  </label>
                ))}
              </div>
              {/* The advice for a new student; a saved draft has its own place above. */}
              {!kayitli && !sorun && tur === 'tez' ? (
                <div className="kazu-giris__yol">
                  <p>
                    {G.yolAlt}{' '}
                    <Link href="/kazu/konu" prefetch={false}>
                      {G.konu}
                    </Link>
                  </p>
                  <Link href="/kazu/yol" className={sinif('yol')}>
                    {G.yol}
                  </Link>
                  <p className="kazu-soluk">{G.dogrudan}</p>
                </div>
              ) : null}
              <label className="kazu-alan">
                <span>{G.baslikEtiket}</span>
                <input value={baslik} onChange={(e) => setBaslik(e.target.value)} maxLength={200} />
                <small className="kazu-soluk">{G.baslikIpucu}</small>
              </label>
              <button type="button" className={sinif('basla')} onClick={() => onBasla(tur, baslik.trim())}>
                {kayitli || sorun ? G.yeni : G.basla}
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

/** Says which text it is when the student gave it neither a title nor a question. */
function adsiz(G: GirisMetni, tur: Tur): string {
  const ad = G.turler.find(([t]) => t === tur)?.[1];
  return ad ? G.adsizTur.replace('{tur}', ad) : G.adsiz;
}

const gun = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));
