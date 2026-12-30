'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Disiplin } from '../_cekirdek/disiplin.ts';
import type { AsamaId, Duzey } from '../_cekirdek/yolculuk.ts';
import {
  adimlar,
  BOS_DURUM,
  buDonem,
  siradakiAdim,
  sorulabilir,
  yariyilSay,
  type Adim,
  type Donem,
  type KurDurumu,
} from './kur-adimlari.ts';
import type { KurVerisi } from './kur-verisi.ts';
import type { ListeUniversitesi } from '../../../../../../content/kurum/tipler.ts';
import { asamaSiniri, BASKA_ENSTITU, type KurumBilgisi } from '../_cekirdek/kurum-kurallari.ts';
import {
  enstituleri,
  enstituyle,
  kuralDosyasi,
  kurumdan,
  kurumOku,
  kurumPaketi,
  kurumYaz,
  listede,
} from './kurum.ts';
import { UniversiteSec, useKurumPaketi } from './KurumSec.tsx';
import { yariyilSoylendi } from './yariyil-gunu.ts';
import { kurOku, kurSakla } from './kur-kaydi.ts';

export interface KurCevabi {
  duzey: Duzey;
  yariyil: number;
  bitenler: AsamaId[];
  sayilmayan: number;
  disiplin: Disiplin | null;
  /** Null when the journey was set up before the question existed. */
  konusuz: boolean | null;
}

const doldur = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => String(v[k] ?? m));
/** Each question of a first setup has a place in the history of the browser, so its back button goes one question back. */
const ADRES = /^#kur-(\d+)$/;

/** Leaves the questions behind in the history: the back button then leads out of the page and not into them. */
export function kurGecmisiniSil() {
  const n = Number(ADRES.exec(location.hash)?.[1] ?? 0);
  if (n) history.go(-n);
}

/**
 * The questions the journey starts from, one on a screen, with no answer ready made: a default would pass unseen and
 * give a doctoral student the limits of a master's. The texts and rules come ready from the server (kur-verisi.ts).
 */
export function Kur({
  veri,
  ilk,
  basla,
  kapali = false,
  tanitim = null,
  altinda = null,
  mesaj = null,
  onKur,
  onIlgi,
  baslikNo,
}: {
  veri: KurVerisi;
  /** The answers given before, when they are being changed. */
  ilk?: KurCevabi & { soruldu: boolean };
  /** The question to open on when answers are being changed. */
  basla?: Adim | undefined;
  /** The page does not know yet whether there is a journey to open. */
  kapali?: boolean;
  /** Beside the first question: what the journey is, and the collage. */
  tanitim?: ReactNode;
  /** Under the first question: other ways to open a journey. */
  altinda?: ReactNode;
  mesaj?: string | null;
  onKur: (c: KurCevabi) => void;
  /** The student turned to the questions. */
  onIlgi?: () => void;
  /** Set where the setup is one view of the page: the heading takes the focus under this id (YolHaritasi.tsx). */
  baslikNo?: string;
}) {
  const M = veri.metin;
  const kimlik = useId();
  const soruNo = baslikNo ?? `${kimlik}-soru`;
  const degisen = !!ilk;
  const [c, setC] = useState<KurDurumu>(() =>
    ilk
      ? {
          konusuz: ilk.konusuz,
          duzey: ilk.duzey,
          yariyil: ilk.yariyil,
          sayilmayan: ilk.sayilmayan,
          disiplin: ilk.disiplin,
          kurum: kurumOku(),
          // Not asked again of a student who passed them by; the summary leads there.
          kurumGecildi: ['universite', 'enstitu'],
          bitenler: ilk.bitenler,
          bitenlerSoruldu: ilk.soruldu,
        }
      : BOS_DURUM,
  );
  /** The questions as they were passed through, and which of them is on the screen. */
  const [yol, setYol] = useState<{ adimlar: readonly Adim[]; yer: number }>(() => ({
    adimlar: [ilk ? (basla ?? siradakiAdim(c, false, true)) : 'konu'],
    yer: 0,
  }));
  const adim = yol.adimlar[yol.yer] ?? 'konu';
  const [ariyor, setAriyor] = useState(false);
  const [bekliyor, setBekliyor] = useState(false);
  const durum = useKurumPaketi(adim === 'alan' || adim === 'universite', ariyor || !!c.kurum.universite);
  const enstituler = enstituleri(durum.paket, c.kurum);
  const baslik = useRef<HTMLHeadingElement>(null);
  const gecti = useRef(false);
  const secilen = useRef<symbol | null>(null);
  useEffect(() => {
    secilen.current = null;
    setBekliyor(false);
    if (gecti.current) baslik.current?.focus();
  }, [yol]);
  useEffect(() => {
    if (degisen) return;
    const kayit = kurOku(veri);
    const adres = (n: number) => `${location.pathname}${location.search}${n ? `#kur-${n}` : ''}`;
    if (kayit) {
      const son = kayit.adimlar.length - 1;
      const n = Number(ADRES.exec(location.hash)?.[1] ?? 0);
      setC(kayit.c);
      // A reload stays where it was. A new visit goes to the last question, with the ones before it behind the back button.
      if (n) setYol({ adimlar: kayit.adimlar, yer: Math.min(n, son) });
      else {
        for (let i = 1; i <= son; i++) history.pushState(null, '', adres(i));
        setYol({ adimlar: kayit.adimlar, yer: son });
      }
    } else if (ADRES.test(location.hash)) history.replaceState(null, '', adres(0));
    const oku = () => {
      gecti.current = true;
      const n = Number(ADRES.exec(location.hash)?.[1] ?? 0);
      setYol((y) => ({ ...y, yer: Math.min(n, y.adimlar.length - 1) }));
    };
    window.addEventListener('popstate', oku);
    return () => window.removeEventListener('popstate', oku);
  }, [degisen]);
  const git = (a: Adim, cevaplar = c) => {
    gecti.current = true;
    const yer = yol.yer + 1;
    if (!degisen)
      try {
        history.pushState(null, '', `${location.pathname}${location.search}#kur-${yer}`);
      } catch {
        // WebKit refuses the hundredth new address in half a minute; the question changes all the same.
      }
    const adimlar = [...yol.adimlar.slice(0, yer), a];
    setYol({ adimlar, yer });
    if (!degisen) kurSakla({ c: cevaplar, adimlar });
  };
  const geri = () => {
    gecti.current = true;
    if (!degisen && ADRES.test(location.hash)) history.back();
    else setYol({ ...yol, yer: yol.yer - 1 });
  };
  const cevapla = (p: Partial<KurDurumu>, paket = durum.paket) => {
    const yeni = { ...c, ...p };
    const duzey = veri.duzeyler.find((d) => d.id === yeni.duzey);
    // Another programme asks about other stages, and a missing topic about fewer.
    const olan = yeni.bitenler.filter(
      (id) => (!duzey || duzey.asamalar.some((a) => a.id === id)) && sorulabilir(id, yeni.konusuz),
    );
    if (olan.length !== yeni.bitenler.length || (c.duzey && c.duzey !== yeni.duzey)) {
      yeni.bitenler = olan;
      yeni.bitenlerSoruldu = false;
    }
    if (duzey && yeni.yariyil && yeni.yariyil > duzey.sonYariyil) yeni.yariyil = null;
    if (typeof yeni.sayilmayan === 'number')
      yeni.sayilmayan = Math.min(yeni.sayilmayan, (yeni.yariyil ?? 1) - 1);
    setC(yeni);
    git(siradakiAdim(yeni, enstituleri(paket, yeni.kurum).length > 0, degisen), yeni);
  };
  /** Whether the institute is asked for stands in the rules, so the next question waits for them. */
  const universiteSecildi = (u: ListeUniversitesi) => {
    const p: Partial<KurDurumu> =
      u.id === c.kurum.universite
        ? {}
        : // An institute belongs to its university.
          { kurum: kurumdan(u), kurumGecildi: c.kurumGecildi.filter((k) => k !== 'enstitu') };
    if (durum.paket) return cevapla(p);
    const bu = Symbol();
    secilen.current = bu;
    setBekliyor(true);
    void kurumPaketi()
      .catch(() => null)
      .then((paket) => {
        // Meanwhile the student may have passed the question by, gone back or chosen another one.
        if (secilen.current !== bu) return;
        secilen.current = null;
        setBekliyor(false);
        cevapla(p, paket);
      });
  };
  const duzey = veri.duzeyler.find((d) => d.id === c.duzey);
  const bitir = () => {
    if (!c.duzey || !c.yariyil) return;
    kurumYaz(c.kurum);
    yariyilSoylendi(c.yariyil);
    onKur({
      duzey: c.duzey,
      yariyil: c.yariyil,
      bitenler: [...c.bitenler],
      sayilmayan: typeof c.sayilmayan === 'number' ? c.sayilmayan : 0,
      disiplin: c.disiplin === 'gecildi' ? null : c.disiplin,
      konusuz: c.konusuz,
    });
  };
  const kurumBilgisi: KurumBilgisi | null = c.kurum.tur
    ? {
        tur: c.kurum.tur,
        u: durum.paket && kuralDosyasi(durum.paket, listede(durum.paket.LISTE, c.kurum)),
        enstitu: c.kurum.enstitu ?? null,
      }
    : null;
  const T = M[adim];
  const sorulan = adimlar(c, enstituler.length > 0 || adim === 'enstitu').filter((a) => a !== 'ozet');
  const ipucu = adim === 'yariyil' ? (duzey?.yariyilIpucu ?? '') : T.ipucu;
  const ilkSoru = !degisen && yol.yer === 0;
  return (
    <div className={`kazu-giris kazu-yol__kur${ilkSoru ? '' : ' kur-dar'}`}>
      <section className="kazu-giris__kutu" aria-labelledby={soruNo}>
        <h2 id={soruNo} ref={baslik} tabIndex={-1}>
          {degisen || adim === 'ozet' ? null : (
            <span className="yol-ilerleme">
              {doldur(M.ilerleme, { n: sorulan.indexOf(adim) + 1, t: sorulan.length })}
            </span>
          )}{' '}
          {T.soru}
        </h2>
        <p id={`${kimlik}-ipucu`} className="kazu-soluk">
          {ipucu}
        </p>
        <fieldset
          className="kazu-giris__form"
          disabled={kapali}
          aria-labelledby={soruNo}
          aria-describedby={`${kimlik}-ipucu`}
          onFocus={onIlgi}
          onPointerEnter={onIlgi}
        >
          {adim === 'konu' ? (
            <Secenekler
              secili={c.konusuz === null ? null : c.konusuz ? 'yok' : 'var'}
              liste={[
                ['var', M.konu.var],
                ['yok', M.konu.yok],
              ]}
              onSec={(v) => cevapla({ konusuz: v === 'yok' })}
            />
          ) : null}
          {adim === 'duzey' ? (
            <DuzeySor veri={veri} secili={c.duzey} onSec={(d) => cevapla({ duzey: d })} />
          ) : null}
          {adim === 'yariyil' ? (
            <YariyilSor
              metin={M.yariyil}
              son={duzey?.sonYariyil ?? 1}
              secili={c.yariyil}
              onSec={(n) => cevapla({ yariyil: n })}
            />
          ) : null}
          {adim === 'sayilmayan' ? (
            <Secenekler
              secili={c.sayilmayan === null ? null : String(c.sayilmayan)}
              liste={[
                ['0', M.sayilmayan.yok],
                ...Array.from(
                  { length: Math.min(veri.enCokSayilmayan, (c.yariyil ?? 1) - 1) },
                  (_, i): [string, string] => [String(i + 1), doldur(M.sayilmayan.var, { n: i + 1 })],
                ),
                ['bilinmiyor', M.sayilmayan.bilmiyorum],
              ]}
              onSec={(v) => cevapla({ sayilmayan: v === 'bilinmiyor' ? v : Number(v) })}
            />
          ) : null}
          {adim === 'alan' ? (
            <Secenekler
              secili={c.disiplin}
              liste={[...veri.disiplin.secenek, ['gecildi', M.gec]]}
              onSec={(v) => cevapla({ disiplin: v as Disiplin | 'gecildi' })}
            />
          ) : null}
          {adim === 'universite' ? (
            <>
              <UniversiteSec
                metin={M}
                durum={durum}
                secili={c.kurum}
                bekliyor={bekliyor}
                onYaz={() => setAriyor(true)}
                onSec={universiteSecildi}
              />
              <button
                type="button"
                className="kazu-metin-dugme"
                onClick={() => cevapla({ kurum: {}, kurumGecildi: [...c.kurumGecildi, 'universite'] })}
              >
                {M.gec}
              </button>
            </>
          ) : null}
          {adim === 'enstitu' ? (
            <Secenekler
              secili={c.kurum.enstitu ?? null}
              liste={[
                ...enstituler.map((x) => [x, x] as const),
                [BASKA_ENSTITU, M.enstituBaska],
                ['', M.gec],
              ]}
              onSec={(v) =>
                cevapla({
                  kurum: enstituyle(c.kurum, v || undefined),
                  kurumGecildi: v ? c.kurumGecildi : [...c.kurumGecildi, 'enstitu'],
                })
              }
            />
          ) : null}
          {adim === 'bitenler' && duzey ? (
            <BitenSor
              metin={M}
              asamalar={duzey.asamalar.filter((a) => sorulabilir(a.id, c.konusuz))}
              ilk={c.bitenler}
              ilkHicbiri={c.bitenlerSoruldu && !c.bitenler.length}
              onSec={(bitenler) => cevapla({ bitenler, bitenlerSoruldu: true })}
            />
          ) : null}
          {adim === 'ozet' ? (
            <>
              <Ozet
                c={c}
                veri={veri}
                liste={adimlar(c, enstituler.length > 0)}
                kurum={kurumBilgisi}
                onDegistir={(a) => git(a)}
              />
              <button type="button" className="kazu-birincil yol-ileri" onClick={bitir}>
                {M.basla}
              </button>
            </>
          ) : null}
          {yol.yer ? (
            <p className="yol-yollar">
              <button type="button" className="kazu-metin-dugme" onClick={geri}>
                {M.onceki}
              </button>
            </p>
          ) : null}
        </fieldset>
        {ilkSoru ? (
          <p className="kazu-soluk">
            {M.giris} {M.kayitli}
          </p>
        ) : null}
        {ilkSoru ? altinda : null}
        <p className="kazu-giris__mesaj" role="status">
          {mesaj}
        </p>
      </section>
      {ilkSoru ? tanitim : null}
    </div>
  );
}

/** One tap answers and leads on. */
function Secenekler({
  liste,
  secili,
  onSec,
  sinif = '',
}: {
  liste: readonly (readonly [string, string, string?])[];
  secili: string | null;
  onSec: (v: string) => void;
  sinif?: string;
}) {
  return (
    <ul className={`kur-secenekler ${sinif}`}>
      {liste.map(([v, ad, ne]) => (
        <li key={v}>
          <button type="button" aria-pressed={v === secili} onClick={() => onSec(v)}>
            {ad}
            {ne ? <small>{ne}</small> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

function DuzeySor({
  veri,
  secili,
  onSec,
}: {
  veri: KurVerisi;
  secili: Duzey | null;
  onSec: (d: Duzey) => void;
}) {
  const D = veri.metin.duzey;
  const [baska, setBaska] = useState(false);
  return (
    <>
      <Secenekler
        secili={baska ? 'baska' : secili}
        liste={[...veri.duzeyler.map((d) => [d.id, d.ad, d.aciklama] as const), ['baska', D.baska]]}
        onSec={(v) => {
          const d = veri.duzeyler.find((x) => x.id === v);
          setBaska(!d);
          if (d) onSec(d.id);
        }}
      />
      <div role="status">
        {baska ? (
          <>
            <p>{D.baskaMetin}</p>
            <Link href="/kazu" className="kazu-ikincil">
              {D.baskaMasa}
            </Link>
          </>
        ) : null}
      </div>
    </>
  );
}

function YariyilSor({
  metin: Y,
  son,
  secili,
  onSec,
}: {
  metin: KurVerisi['metin']['yariyil'];
  son: number;
  secili: number | null;
  onSec: (n: number) => void;
}) {
  const [sayilir, setSayilir] = useState(false);
  const [yil, setYil] = useState('');
  const [donem, setDonem] = useState<Donem | ''>('');
  const bugun = new Date();
  const buYil = buDonem(bugun).yil;
  const n = yil && donem ? yariyilSay({ yil: Number(yil), donem }, bugun, son) : null;
  return (
    <>
      <ul className="kur-sayilar">
        {Array.from({ length: son }, (_, i) => (
          <li key={i}>
            <button
              type="button"
              aria-pressed={secili === i + 1}
              aria-label={doldur(Y.sec, { n: i + 1 })}
              onClick={() => onSec(i + 1)}
            >
              {i + 1}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="kazu-metin-dugme kur-emin"
        aria-expanded={sayilir}
        onClick={() => setSayilir(!sayilir)}
      >
        {Y.emin}
      </button>
      {sayilir ? (
        <div className="kur-say">
          <label className="kazu-alan">
            <span>{Y.yil}</span>
            <select value={yil} onChange={(e) => setYil(e.target.value)}>
              <option value="">{Y.secin}</option>
              {Array.from({ length: Math.ceil(son / 2) + 1 }, (_, i) => buYil - i).map((x) => (
                <option key={x} value={x}>
                  {x}-{x + 1}
                </option>
              ))}
            </select>
          </label>
          <label className="kazu-alan">
            <span>{Y.donem}</span>
            <select value={donem} onChange={(e) => setDonem(e.target.value as Donem | '')}>
              <option value="">{Y.secin}</option>
              <option value="guz">{Y.guz}</option>
              <option value="bahar">{Y.bahar}</option>
            </select>
          </label>
          <p role="status">{yil && donem ? (n ? doldur(Y.sonuc, { n }) : Y.olmaz) : null}</p>
          {n ? (
            <>
              <p className="kazu-soluk">{Y.varsayim}</p>
              <button type="button" className="kazu-birincil" onClick={() => onSec(n)}>
                {doldur(Y.al, { n })}
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function BitenSor({
  metin: M,
  asamalar,
  ilk,
  ilkHicbiri,
  onSec,
}: {
  metin: KurVerisi['metin'];
  asamalar: KurVerisi['duzeyler'][number]['asamalar'];
  ilk: readonly AsamaId[];
  ilkHicbiri: boolean;
  onSec: (b: AsamaId[]) => void;
}) {
  const B = M.bitenler;
  const kimlik = useId();
  const [isaretli, setIsaretli] = useState<ReadonlySet<AsamaId>>(() => new Set(ilk));
  const [hicbiri, setHicbiri] = useState(ilkHicbiri);
  const [secilmedi, setSecilmedi] = useState(false);
  const dugme = useRef<HTMLButtonElement>(null);
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    const biten = asamalar.map((a) => a.id).filter((id) => isaretli.has(id));
    if (biten.length || hicbiri) return onSec(biten);
    // The message stands beside the button: moving to the boxes would scroll it out of a phone's screen.
    setSecilmedi(true);
    dugme.current?.focus();
  };
  return (
    <form className="yol-secim" onSubmit={gonder}>
      {asamalar.map(({ id, ad, ne }) => (
        <label key={id}>
          <input
            type="checkbox"
            checked={isaretli.has(id)}
            onChange={(e) => {
              const yeni = new Set(isaretli);
              if (e.target.checked) yeni.add(id);
              else yeni.delete(id);
              setIsaretli(yeni);
              setHicbiri(false);
              setSecilmedi(false);
            }}
          />
          <span>
            {ad}
            {ne ? <small className="kazu-soluk">{ne}</small> : null}
          </span>
        </label>
      ))}
      <p className="yol-secim__ya">{B.yaDa}</p>
      <label>
        <input
          type="checkbox"
          checked={hicbiri}
          onChange={(e) => {
            setHicbiri(e.target.checked);
            if (e.target.checked) setIsaretli(new Set());
            setSecilmedi(false);
          }}
        />
        <span>{B.hicbiri}</span>
      </label>
      <p id={`${kimlik}-hata`} role="alert" className="yol-secim__hata">
        {secilmedi ? B.secin : null}
      </p>
      <button
        ref={dugme}
        type="submit"
        className="kazu-birincil yol-ileri"
        aria-describedby={secilmedi ? `${kimlik}-hata` : undefined}
      >
        {M.devam}
      </button>
    </form>
  );
}

/** What was understood, each line with a way to put it right, and what follows from it for the longest duration. */
function Ozet({
  c,
  veri,
  liste,
  kurum,
  onDegistir,
}: {
  c: KurDurumu;
  veri: KurVerisi;
  liste: readonly Adim[];
  kurum: KurumBilgisi | null;
  onDegistir: (a: Adim) => void;
}) {
  const O = veri.metin.ozet;
  const duzey = veri.duzeyler.find((d) => d.id === c.duzey);
  const deger = (a: Exclude<Adim, 'ozet'>): string => {
    switch (a) {
      case 'konu':
        return c.konusuz === null ? O.sorulmadi : c.konusuz ? O.konuYok : O.konuVar;
      case 'duzey':
        return duzey?.ad ?? '';
      case 'yariyil':
        return doldur(O.yariyil, { n: c.yariyil ?? '' });
      case 'sayilmayan':
        return c.sayilmayan === 'bilinmiyor'
          ? veri.metin.sayilmayan.bilinmiyor
          : c.sayilmayan
            ? doldur(veri.metin.sayilmayan.var, { n: c.sayilmayan })
            : O.yok;
      case 'alan':
        return veri.disiplin.secenek.find(([d]) => d === c.disiplin)?.[1] ?? O.secilmedi;
      case 'bitenler':
        return (
          duzey?.asamalar
            .filter((x) => c.bitenler.includes(x.id))
            .map((x) => x.ad)
            .join(', ') || O.hicbiri
        );
      case 'universite':
        return c.kurum.ad ?? O.secilmedi;
      case 'enstitu':
        return c.kurum.enstitu === BASKA_ENSTITU ? veri.metin.enstituBaska : (c.kurum.enstitu ?? O.secilmedi);
    }
  };
  const ek = typeof c.sayilmayan === 'number' ? c.sayilmayan : 0;
  const kalan = duzey && c.yariyil ? duzey.azami + ek - c.yariyil : null;
  const sinir = duzey ? asamaSiniri(kurum, 'savunma', duzey.id) : null;
  return (
    <>
      <dl className="kur-ozet">
        {liste.flatMap((a) =>
          a === 'ozet' ? (
            []
          ) : (
            <div key={a}>
              <dt>{O.satir[a]}</dt>
              <dd>{deger(a)}</dd>
              <dd>
                <button
                  type="button"
                  className="kazu-metin-dugme"
                  aria-label={`${O.degistir}: ${O.satir[a]}`}
                  onClick={() => onDegistir(a)}
                >
                  {O.degistir}
                </button>
              </dd>
            </div>
          ),
        )}
      </dl>
      {duzey && kalan !== null && !c.bitenler.includes('savunma') ? (
        sinir?.t === 'yok' ? (
          <p>{O.ulusalYok}</p>
        ) : sinir?.t === 'universite' ? (
          <p>{doldur(O.kurumBu, { son: sinir.n + ek, madde: sinir.madde })}</p>
        ) : (
          <p>
            {doldur(kalan > 0 ? O.kalan : kalan === 0 ? O.bu : O.gecti, {
              son: duzey.azami + ek,
              kalan,
              madde: duzey.madde,
            })}{' '}
            {sinir?.t === 'metin'
              ? O.kurumMetin
              : sinir?.madde
                ? doldur(O.kurumAyni, { madde: sinir.madde })
                : O.kurum}
          </p>
        )
      ) : null}
    </>
  );
}

/** The field of study: a fixed list. */
export function DisiplinAlani({
  kimlik: alan,
  metin,
  deger,
  onDegis,
}: {
  kimlik?: string;
  metin: KurVerisi['disiplin'];
  deger: Disiplin | null;
  onDegis: (d: Disiplin | null) => void;
}) {
  const kimlik = useId();
  return (
    <label className="kazu-alan">
      <span>{metin.etiket}</span>
      <select
        id={alan}
        value={deger ?? ''}
        onChange={(e) => onDegis(metin.secenek.find(([d]) => d === e.target.value)?.[0] ?? null)}
        aria-describedby={kimlik}
      >
        <option value="">{metin.yok}</option>
        {metin.secenek.map(([d, ad]) => (
          <option key={d} value={d}>
            {ad}
          </option>
        ))}
      </select>
      <small id={kimlik} className="kazu-soluk">
        {metin.ipucu}
      </small>
    </label>
  );
}
