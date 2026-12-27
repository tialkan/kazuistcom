'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import {
  ADAYLAR,
  adayi,
  bosKayit,
  cevabi,
  cevaplandi,
  cevapYaz,
  isAl,
  kacCevap,
  kalanIsler,
  konular,
  SAYFALIK,
  soruAlanlari,
  SORULAR,
  yeniNo,
  type Aday,
  type KonuDurumu,
  type KonuKaydi,
  type Konum,
  type Soru,
} from '../_cekirdek/konu.ts';
import { Adaylar } from './Adaylar.tsx';
import { Arama } from './Arama.tsx';
import { AyriKalanlar } from './AyriKalanlar.tsx';

const SUNUCU: KonuDurumu = { kayit: bosKayit(), sorun: null };
const T = String(SORULAR.length);
export type Degistir = (f: (k: KonuKaydi) => KonuKaydi) => void;

/** Where the student left; an empty browser starts a candidate that is stored with its first word. */
function ilkKonum(k: KonuKaydi): Konum {
  if (k.konum && k.adaylar.some((a) => a.id === k.konum?.aday)) return k.konum;
  const ilk = k.adaylar[0];
  return ilk ? { aday: ilk.id, adim: ADAYLAR } : { aday: yeniNo(), adim: 0 };
}

export function KonuBulma() {
  const { kayit, sorun } = useSyncExternalStore(
    (f) => konular().abone(f),
    () => konular().al(),
    () => SUNUCU,
  );
  /** Null until this browser's record is read: the server prints the first question. */
  const [konum, setKonum] = useState<Konum | null>(null);
  const baslik = useRef<HTMLHeadingElement>(null);
  const [gecis, setGecis] = useState(0);
  useEffect(() => setKonum(ilkKonum(konular().al().kayit)), []);
  useEffect(() => {
    if (!gecis) return;
    baslik.current?.closest('.kazu')?.scrollTo(0, 0);
    baslik.current?.focus({ preventScroll: true });
  }, [gecis]);
  const dolu = kayit.adaylar.some((a) => kacCevap(a) > 0);
  const kaybolur = sorun !== null && dolu;
  useEffect(() => {
    if (!kaybolur) return;
    const sor = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', sor);
    return () => window.removeEventListener('beforeunload', sor);
  }, [kaybolur]);

  /** The place goes along with every change, or a student who left in the first question would come back to the list. */
  const degistir: Degistir = (f) =>
    konular().degistir((k) => {
      const yeni = f(k);
      return konum && yeni !== k ? { ...yeni, konum } : yeni;
    });
  const git = (k: Konum) => {
    setKonum(k);
    setGecis((n) => n + 1);
    // Looking around stores nothing; the place is kept with the words.
    konular().degistir((o) => (o.adaylar.length ? { ...o, konum: k } : o));
  };
  const adim = konum?.adim ?? 0;
  const soru = SORULAR[adim];
  const aday = adayi(kayit, konum?.aday ?? '');
  return (
    <>
      <div role="alert">
        {sorun === 'okunamadi' ? (
          <div className="konu-uyari">
            <p>
              {tr.sorun.okunamadi} {tr.sorun.yazilmiyor}
            </p>
            <button type="button" className="kazu-ikincil" onClick={indirVeBasla}>
              {tr.sorun.indirBasla}
            </button>
          </div>
        ) : sorun === 'yazilamadi' ? (
          <p className="konu-uyari">{tr.sorun.yazilamadi}</p>
        ) : null}
      </div>
      {soru ? (
        <SoruEkrani
          key={`${konum?.aday}-${soru}`}
          soru={soru}
          adim={adim}
          aday={aday}
          kayit={kayit}
          kapali={!konum}
          ilk={adim === 0 && !dolu}
          baslik={baslik}
          degistir={degistir}
          git={(n) => konum && git({ ...konum, adim: n })}
        />
      ) : (
        <Adaylar kayit={kayit} secili={konum?.aday ?? ''} baslik={baslik} degistir={degistir} git={git} />
      )}
      <AyriKalanlar kayit={kayit} degistir={degistir} />
      {/* The list says where the words are kept, and what does not hold them, in its own line. */}
      {soru ? <p className="kazu-soluk konu-not">{tr.not}</p> : null}
    </>
  );
}

function indirVeBasla() {
  const d = konular();
  const url = URL.createObjectURL(new Blob([d.ham() ?? ''], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'kazuist-konu-kaydi.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  d.yenidenBasla();
}

function SoruEkrani({
  soru,
  adim,
  aday,
  kayit,
  kapali,
  ilk,
  baslik,
  degistir,
  git,
}: {
  soru: Soru;
  adim: number;
  aday: Aday;
  kayit: KonuKaydi;
  kapali: boolean;
  /** Nothing is written yet: say what this page is. */
  ilk: boolean;
  baslik: React.RefObject<HTMLHeadingElement | null>;
  degistir: Degistir;
  git: (adim: number) => void;
}) {
  const S = tr.sira[soru];
  const kimlik = useId();
  const isBasligi = useRef<HTMLHeadingElement>(null);
  /** The small job: `bos` when the student tried to go on with an empty answer. */
  const [is, setIs] = useState<'acik' | 'bos' | null>(null);
  const [isAcilisi, setIsAcilisi] = useState(0);
  useEffect(() => {
    if (isAcilisi) isBasligi.current?.focus();
  }, [isAcilisi]);
  const isiAc = (n: 'acik' | 'bos') => {
    setIs(n);
    setIsAcilisi((x) => x + 1);
  };
  const son = soru === 'soru';
  const isVar = !!aday.is[soru];
  const ileri = (e: FormEvent) => {
    e.preventDefault();
    if (cevaplandi(aday, soru) || isVar) git(adim + 1);
    else isiAc('bos');
  };
  const alanlar = soruAlanlari(soru);
  const ayrildi = kayit.kalanlar.some(
    (x) => x.neden === 'sekme' && x.aday === aday.id && alanlar.includes(x.alan),
  );
  return (
    <>
      <h1 ref={baslik} tabIndex={-1}>
        <span className="konu-ilerleme">
          {tr.ilerleme.replace('{n}', String(adim + 1)).replace('{t}', T)}
        </span>{' '}
        {S.soru}
      </h1>
      <p id={`${kimlik}-ne`}>{S.aciklama}</p>
      {son ? <Yazdiklariniz aday={aday} git={git} /> : null}
      <form onSubmit={ileri}>
        <fieldset className="kazu-giris__form" disabled={kapali}>
          {alanlar.map((alan) => {
            const metin = aday.cevap[alan] ?? '';
            return (
              <div key={alan}>
                <label className="kazu-alan">
                  <span>{tr.alan[alan]}</span>
                  <textarea
                    rows={alanlar.length > 1 ? 2 : 3}
                    value={metin}
                    aria-describedby={`${kimlik}-ne ${kimlik}-${alan}`}
                    onChange={(e) => {
                      const v = e.target.value;
                      degistir((k) => cevapYaz(k, aday.id, alan, v));
                    }}
                  />
                </label>
                <p id={`${kimlik}-${alan}`} className="kazu-soluk konu-uzun">
                  {metin.trim().length > SAYFALIK
                    ? tr.uzun.replace('{n}', String(metin.trim().length)).replace('{t}', String(SAYFALIK))
                    : null}
                </p>
              </div>
            );
          })}
          <p role="status" className="konu-bildirim">
            {ayrildi ? tr.kalan.bildirim : null}
          </p>
          <button type="submit" className="kazu-birincil konu-ileri">
            {son ? tr.dugme.bitir : tr.dugme.sirada}
          </button>
          <p className="konu-yollar">
            <button
              type="button"
              className="kazu-metin-dugme"
              aria-expanded={!!is}
              onClick={() => (is ? setIs(null) : isiAc('acik'))}
            >
              {tr.dugme.gelmiyor}
            </button>
            {adim ? (
              <button type="button" className="kazu-metin-dugme" onClick={() => git(adim - 1)}>
                {tr.dugme.onceki}
              </button>
            ) : null}
          </p>
        </fieldset>
      </form>
      {is ? (
        <section className="konu-is" aria-labelledby={`${kimlik}-is`}>
          <h2 id={`${kimlik}-is`} ref={isBasligi} tabIndex={-1}>
            {tr.kucukIs.baslik}
          </h2>
          {is === 'bos' ? <p>{tr.kucukIs.bos}</p> : null}
          <p>
            <strong>{S.is}</strong>
          </p>
          <p className="kazu-soluk">{tr.kucukIs.not}</p>
          <button
            type="button"
            className="kazu-ikincil"
            onClick={() => {
              degistir((k) => isAl(k, aday.id, soru));
              git(adim + 1);
            }}
          >
            {tr.kucukIs.sonra}
          </button>
        </section>
      ) : null}
      {soru === 'yakin' || (is && soru === 'sasirtan') ? <Arama /> : null}
      <details className="yol-kart">
        <summary>{tr.ornek.ac}</summary>
        <p className="kazu-soluk">{tr.ornek.not}</p>
        <dl className="konu-ornek">
          {(Object.keys(tr.ornek.alan) as (keyof typeof tr.ornek.alan)[]).map((a) => (
            <div key={a}>
              <dt>
                {tr.ornek.iyi}, {tr.ornek.alan[a]}
              </dt>
              <dd>{S.iyi[a]}</dd>
            </div>
          ))}
          <div>
            <dt>{tr.ornek.zayif}</dt>
            <dd>
              {S.zayif} <em>{S.neden}</em>
            </dd>
          </div>
        </dl>
      </details>
      {son ? null : (
        <details className="yol-kart">
          <summary>{tr.yazdiklarim.replace('{n}', String(kacCevap(aday))).replace('{t}', T)}</summary>
          <ol className="konu-liste">
            {SORULAR.map((s, i) => (
              <li key={s} aria-current={i === adim ? 'step' : undefined}>
                <button type="button" className="kazu-metin-dugme" disabled={kapali} onClick={() => git(i)}>
                  {tr.sira[s].kisa}
                </button>
                <span className="konu-kisalt">{ozeti(aday, s)}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
      {ilk ? <p className="konu-tanitim">{tr.aciklama}</p> : null}
    </>
  );
}

const ozeti = (a: Aday, s: Soru): string =>
  soruAlanlari(s)
    .map((x) => cevabi(a, x))
    .filter(Boolean)
    .join(' / ') || (kalanIsler(a).includes(s) ? `${tr.yapilacak}: ${tr.sira[s].is}` : tr.yazilmadi);

/** The student's own sentences side by side, above the one question they are brought down to. */
function Yazdiklariniz({ aday, git }: { aday: Aday; git: (adim: number) => void }) {
  return (
    <section aria-labelledby="konu-yazdiklariniz">
      <h2 id="konu-yazdiklariniz">{tr.yazdiklariniz}</h2>
      <ul className="konu-yanyana">
        {SORULAR.slice(0, -1).map((s, i) => (
          <li key={s}>
            {/* The whole row is the way back to the question: a phone has no room for a second line of buttons. */}
            <button type="button" onClick={() => git(i)}>
              <span className="kazu-gizli">{tr.duzelt}: </span>
              <small className="kazu-soluk">{tr.sira[s].kisa}</small>
              <span className="konu-kisalt">{ozeti(aday, s)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
