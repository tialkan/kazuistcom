'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import {
  ADAYLAR,
  adayi,
  bosMu,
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
  type KonuKaydi,
  type Konum,
  type Soru,
} from '../_cekirdek/konu.ts';
import { Adaylar } from './Adaylar.tsx';
import { adresYaz, konumOku } from './konu-adresi.ts';
import { Arama } from './Arama.tsx';
import { AyriKalanlar } from './AyriKalanlar.tsx';
import { KonuYedegi } from './KonuYedegi.tsx';
import { Ornek } from './Ornek.tsx';

const T = String(SORULAR.length);
export type Degistir = (f: (k: KonuKaydi) => KonuKaydi) => void;

/** Where the student left; an empty browser starts a candidate that is stored with its first word. */
function ilkKonum(k: KonuKaydi): Konum {
  // Back from another page, or a reload: this entry of the history knows its question.
  const burasi = konumOku(location.hash, history.state);
  if (burasi && k.adaylar.some((a) => a.id === burasi.aday)) return burasi;
  if (k.konum && k.adaylar.some((a) => a.id === k.konum?.aday)) return k.konum;
  const ilk = k.adaylar[0];
  return ilk ? { aday: ilk.id, adim: ADAYLAR } : { aday: yeniNo(), adim: 0 };
}

/** Loaded in the browser only (KonuAcici.tsx); until then IlkSoru.tsx is the first question. */
export function KonuBulma() {
  const { kayit, sorun } = useSyncExternalStore(
    (f) => konular().abone(f),
    () => konular().al(),
  );
  const [konum, setKonum] = useState<Konum>(() => ilkKonum(konular().al().kayit));
  const baslik = useRef<HTMLHeadingElement>(null);
  const [gecis, setGecis] = useState(0);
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
      return yeni !== k ? { ...yeni, konum } : yeni;
    });
  const goster = (k: Konum) => {
    setKonum(k);
    setGecis((n) => n + 1);
    // Looking around stores nothing; the place is kept with the words.
    konular().degistir((o) => (o.adaylar.length ? { ...o, konum: k } : o));
  };
  const git = (k: Konum, yerine = false) => {
    // The screen that is left gets its address first, so the back button finds it.
    if (!yerine) adresYaz(konum, true);
    adresYaz(k, yerine);
    goster(k);
  };
  useEffect(() => {
    const geri = () => {
      const k = konumOku(location.hash, history.state);
      if (k) goster(k);
    };
    window.addEventListener('popstate', geri);
    return () => window.removeEventListener('popstate', geri);
  }, []);
  /** After a backup: where that student was on the other device, or the list when there were candidates here. */
  const [acilis, setAcilis] = useState(0);
  const yedekAcildi = () => {
    const k = konular().al().kayit;
    const ilkAday = k.adaylar[0];
    if (!ilkAday) return;
    const yer = !dolu && k.adaylar.some((a) => a.id === k.konum?.aday) ? k.konum : null;
    git(yer ?? { aday: ilkAday.id, adim: ADAYLAR }, true);
  };
  const [ayrilamadi, setAyrilamadi] = useState(false);
  const basligaOdak = () => baslik.current?.focus();
  const adim = konum.adim;
  const soru = SORULAR[adim];
  const aday = adayi(kayit, konum.aday);
  return (
    <>
      <div role="alert">
        {sorun === 'okunamadi' ? (
          <div className="konu-uyari">
            <p>
              {tr.sorun.okunamadi} {tr.sorun.yazilmiyor}
            </p>
            <button
              type="button"
              className="kazu-ikincil"
              onClick={() => {
                indir(konular().ham() ?? '');
                const oldu = konular().yenidenBasla();
                setAyrilamadi(!oldu);
                // The button goes away with the message.
                if (oldu) basligaOdak();
              }}
            >
              {tr.sorun.indirBasla}
            </button>
            {ayrilamadi ? <p>{tr.sorun.ayrilamadi}</p> : null}
          </div>
        ) : sorun === 'yazilamadi' ? (
          <p className="konu-uyari">{tr.sorun.yazilamadi}</p>
        ) : null}
      </div>
      {soru ? (
        <SoruEkrani
          key={`${konum.aday}-${soru}`}
          soru={soru}
          adim={adim}
          aday={aday}
          kayit={kayit}
          ilk={adim === 0 && !dolu}
          baslik={baslik}
          degistir={degistir}
          git={(n) => git({ ...konum, adim: n })}
        />
      ) : (
        <Adaylar kayit={kayit} secili={konum.aday} baslik={baslik} degistir={degistir} git={git} />
      )}
      <AyriKalanlar kayit={kayit} degistir={degistir} odakla={basligaOdak} />
      {/* On the first question only: the list of candidates fills two screens of a phone already. */}
      {adim || sorun === 'okunamadi' ? null : <AcilamayanKopya key={acilis} odakla={basligaOdak} />}
      {/* The list says where the words are kept, and what does not hold them, in its own line. */}
      {soru ? <p className="kazu-soluk konu-not">{tr.not}</p> : null}
      {/* The question with the search links fills two screens of a phone already. */}
      <KonuYedegi
        yalnizMesaj={soru === 'yakin'}
        dolu={sorun === 'okunamadi' || !bosMu(kayit)}
        onAcildi={yedekAcildi}
        onBitti={() => setAcilis((n) => n + 1)}
      />
    </>
  );
}

/** The copy of a record that could not be read; only its student can say that it is not needed any more. */
function AcilamayanKopya({ odakla }: { odakla: () => void }) {
  const [kopyalar, setKopyalar] = useState(() => konular().ayrilanlar());
  if (!kopyalar.length) return null;
  return (
    <div className="kazu-soluk">
      <p>{tr.sorun.ayrildi}</p>
      <p className="konu-yollar">
        <button type="button" className="kazu-metin-dugme" onClick={() => indir(kopyalar.join('\n'))}>
          {tr.sorun.ayrildiIndir}
        </button>
        <button
          type="button"
          className="kazu-metin-dugme"
          onClick={() => {
            if (!window.confirm(tr.sorun.ayrildiOnay)) return;
            konular().ayrilanlariSil();
            setKopyalar(konular().ayrilanlar());
            odakla();
          }}
        >
          {tr.sorun.ayrildiSil}
        </button>
      </p>
    </div>
  );
}

function indir(metin: string) {
  const url = URL.createObjectURL(new Blob([metin], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'kazuist-konu-kaydi.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function SoruEkrani({
  soru,
  adim,
  aday,
  kayit,
  ilk,
  baslik,
  degistir,
  git,
}: {
  soru: Soru;
  adim: number;
  aday: Aday;
  kayit: KonuKaydi;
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
        <fieldset className="kazu-giris__form">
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
      <Ornek soru={soru} />
      {son ? null : (
        <details className="yol-kart">
          <summary>{tr.yazdiklarim.replace('{n}', String(kacCevap(aday))).replace('{t}', T)}</summary>
          <ol className="konu-liste">
            {SORULAR.map((s, i) => (
              <li key={s} aria-current={i === adim ? 'step' : undefined}>
                <button type="button" className="kazu-metin-dugme" onClick={() => git(i)}>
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
