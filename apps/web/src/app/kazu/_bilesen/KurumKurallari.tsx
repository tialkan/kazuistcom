'use client';

import { useContext, useId, useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import { ayrimlari, type KayitCevabi } from '../_cekirdek/kurum-ayrimi.ts';
import {
  asamaKurallari,
  BASKA_ENSTITU,
  ERKEN,
  eskidi,
  haritaKurallari,
  HER_YARIYIL,
  donemGecisi,
  herYariyil,
  kapaliKonu,
  kayitSinirlari,
  konuSayisi,
  kosulBol,
  kuralGorunumu,
  kuralGruplari,
  ulusalGecerli,
  type Alan,
  type Dayanak,
  type Deger,
  type KuralAlani,
  type KuralGorunumu,
  type Universite,
} from '../_cekirdek/kurum-kurallari.ts';
import {
  juriDurumu,
  metinMaddeleri,
  simdiki,
  type AsamaId,
  type Duzey,
  type JuriDurumu,
  type Yolculuk,
} from '../_cekirdek/yolculuk.ts';
import { doldur, gun } from './asama-metni.ts';
import { Kapali } from './AsamaParcalari.tsx';
import type { KurVerisi } from './kur-verisi.ts';
import { enstituleri, enstituyle, kayitla, kurumdan } from './kurum.ts';
import { SozBaglami, useKurum } from './KurumBaglami.tsx';
import { UniversiteSec } from './KurumSec.tsx';
import type { Gorunum } from './yol-gorunumu.ts';
import { BASLIK, YONETMELIK } from './yol-sabitleri.ts';

const K = tr.yol.kurum;

/** The reading date of a source may be a month. */
const tarih = (s: string) =>
  s.length > 7
    ? gun(s)
    : new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
        new Date(s),
      );

function Dis({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="kazu-gizli"> ({tr.orada.yeniSekme})</span>
    </a>
  );
}

/** Dismissal is said on the closed card too. */
const sayac = (g: KuralGorunumu) =>
  !g.degerler.some((d) => d.sonuc)
    ? sayisi(g)
    : g.degerler.length > 1
      ? `${sayisi(g)}, ${K.sayac.sonuc}`
      : K.sayac.sonuc;
const sayisi = (g: KuralGorunumu) =>
  g.yok
    ? g.ulusal
      ? K.sayac.ulusal
      : K.sayac.yok
    : g.alan === HER_YARIYIL && konuSayisi(g.degerler) > 1
      ? doldur(K.sayac.konu, { n: konuSayisi(g.degerler) })
      : g.degerler.length > 1
        ? doldur(K.sayac.var, { n: g.degerler.length })
        : K.sayac.tek;

/** What the texts of a rule part the students by, in the words of the data (kurum-ayrimi.ts). */
export function ayrimSozu(g: KuralGorunumu): string | null {
  const ayrilan = g.degerler.filter((d) => d.uygulanir);
  if (!ayrilan.length) return null;
  // The student has answered: whom each text left is for stands on it.
  if (g.kayitBelli) return null;
  // Different subjects that hold together, some of them not for everybody.
  if (g.alan === HER_YARIYIL && ayrilan.length < g.degerler.length) return K.kosulluKonu;
  const turler = ayrimlari([
    ...ayrilan.map((d) => d.uygulanir?.kime ?? ''),
    ...g.eksikler.map((e) => e.kime),
  ]);
  const T =
    new Set(ayrilan.map((d) => d.uygulanir?.kime)).size > 1 || g.degerler.length > ayrilan.length
      ? K.ayrim
      : K.kosullu;
  const [ilk, ...oburleri] = turler;
  if (!ilk || turler.includes('baska')) return T.baska;
  if (!oburleri.length && (ilk === 'kayit' || ilk === 'donem')) return T[ilk];
  const l = turler.flatMap((t) => (t === 'baska' ? [] : [K.ayrimTuru[t]]));
  return doldur(T.liste, { liste: new Intl.ListFormat('tr-TR').format(l) });
}

/** Quotations of the other articles a sentence rests on. */
function Dayanaklar({ liste, u }: { liste: readonly Dayanak[]; u: Universite | null }) {
  return liste.map((x, i) => {
    const y = u?.kaynaklar.find((z) => z.id === x.kaynak);
    const yer = doldur(K.yer, { ad: y?.ad ?? '', madde: x.madde });
    return (
      <div key={i}>
        <p>{y ? <Dis href={y.url}>{yer}</Dis> : yer}</p>
        <blockquote>{x.alinti}</blockquote>
      </div>
    );
  });
}

/**
 * The words of the source, which come with the first one that is opened. Until then, and when they do not come, the
 * article and its address are still here.
 */
function Sozu({ no, baslik, kaynaklar, u }: SozOzellikleri) {
  const { sozler, hata, iste } = useContext(SozBaglami);
  const soz = sozler?.[no];
  return (
    <details onToggle={(e) => e.currentTarget.open && iste()}>
      <summary>{baslik}</summary>
      {soz ? (
        <>
          {soz.alinti ? <blockquote>{soz.alinti}</blockquote> : null}
          <Dayanaklar liste={soz.dayanaklar ?? []} u={u} />
        </>
      ) : hata ? (
        <div role="alert">
          <p>{K.sozYuklenemedi}</p>
          <ul className="yol-sonuc">
            {u?.kaynaklar
              .filter((x) => kaynaklar.includes(x.id))
              .map((x) => (
                <li key={x.id}>
                  <Dis href={x.url}>{x.ad}</Dis>
                </li>
              ))}
          </ul>
          <button type="button" className="kazu-metin-dugme" onClick={iste}>
            {tr.yol.kur.kurumArama.yeniden}
          </button>
        </div>
      ) : (
        <p role="status">{K.sozYukleniyor}</p>
      )}
    </details>
  );
}
interface SozOzellikleri {
  no: number;
  baslik: string;
  /** Ids of the sources, linked to when the words do not come. */
  kaynaklar: readonly string[];
  u: Universite | null;
}

/** The first conditions in sight, the others one tap away. How many those are is said: without them the rule is incomplete. */
function Kosullar({ d, kisa, tezde }: { d: Deger; kisa: boolean; tezde: boolean }) {
  const { acik, kalan, son } = kosulBol(d, kisa, tezde);
  const maddeler = (l: readonly string[]) => (
    <ul className="kural__ozet">
      {l.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  );
  return (
    <>
      {acik.length ? (
        <>
          <p>
            <strong>{K.kosullar}</strong>
          </p>
          {maddeler(acik)}
        </>
      ) : null}
      {kalan.length ? (
        <details>
          <summary>{doldur(acik.length ? K.oburKosullar : K.kosullarGor, { n: kalan.length })}</summary>
          {maddeler(kalan)}
        </details>
      ) : null}
      {son.length ? maddeler(son) : null}
    </>
  );
}

const ILISIK = /ilişi[kğ]/iu;
/** What a dismissal is, said once on a screen, before the first rule that speaks of it. */
function IlisikNe({ kurallar }: { kurallar: readonly KuralGorunumu[] }) {
  const gecer = (g: KuralGorunumu) => {
    const A = K.alan[g.alan];
    return (
      g.degerler.some((d) => d.sonuc || ILISIK.test([d.ozet, ...(d.kosullar ?? [])].join(' '))) ||
      (g.ulusal !== null && 'ulusal' in A && ILISIK.test(A.ulusal))
    );
  };
  return kurallar.some(gecer) ? <p className="kazu-soluk">{K.ilisikNe}</p> : null;
}

/** One text: whom it is for, what it says with its conditions and what follows, where it stands and when it was read. */
function Metin({
  d,
  u,
  kisa,
  tezde,
  kimsiz = false,
}: {
  d: Deger;
  u: Universite | null;
  kisa: boolean;
  tezde: boolean;
  /** The text before it is for the same students. */
  kimsiz?: boolean;
}) {
  const kaynak = u?.kaynaklar.find((x) => x.id === d.kaynak);
  const herkes = !d.uygulanir && !d.birimler;
  const kime = (
    <p>
      <strong>{K.kime}</strong>{' '}
      {[
        d.birimler ? doldur(K.yalniz, { birim: d.birimler.join(', ') }) : null,
        d.uygulanir ? `${d.uygulanir.kime}.` : d.birimler ? null : K.kimeHerkes,
      ]
        .filter(Boolean)
        .join(' ')}
    </p>
  );
  return (
    <div className="kural__metin">
      {/* A text for some students says so before anything else. */}
      {herkes || kimsiz ? null : kime}
      <p className="kural__ozet">{d.ozet}</p>
      <Kosullar d={d} kisa={kisa} tezde={tezde} />
      {d.sonuc ? (
        <p className="kural__not">
          <strong>{K.sonucBasligi}</strong> {K.sonuc[d.sonuc]}
        </p>
      ) : null}
      {herkes ? kime : null}
      {kaynak ? (
        <p className="kazu-soluk">
          <Dis href={kaynak.url}>{doldur(K.yer, { ad: kaynak.ad, madde: d.madde })}</Dis>
          <br />
          {doldur(K.okundu, { tarih: tarih(kaynak.okumaTarihi) })} {d.yok === 'daha-siki' ? K.dahaSiki : null}
        </p>
      ) : null}
      <Sozu
        no={d.soz}
        baslik={d.dayanakSayisi ? doldur(K.sozuCok, { n: d.dayanakSayisi }) : K.sozu}
        kaynaklar={[d.kaynak]}
        u={u}
      />
    </div>
  );
}

/**
 * One rule: what the text says and, always with it, whom it binds, where it stands and when it was read. Without a text:
 * why there is none, the national rule where it holds, and the question for the institute.
 */
export function Kural({
  g,
  u,
  kisa = false,
  dersBitti = false,
}: {
  g: KuralGorunumu;
  u: Universite | null;
  /** On the map: without `oncelikli` the conditions are closed. What follows from the rule never is. */
  kisa?: boolean;
  /** The courses are behind: what is about the thesis comes first. */
  dersBitti?: boolean;
}) {
  const A = K.alan[g.alan];
  const ulusal =
    'ulusal' in A && g.ulusal ? { metin: doldur(A.ulusal, { n: g.ulusal[0] }), m: g.ulusal[1] } : null;
  const ayrim = ayrimSozu(g);
  const gecis = donemGecisi(g);
  const surekli = g.alan === HER_YARIYIL;
  const tezde = dersBitti && g.alan === 'azamiSure';
  const metinler = (l: readonly Deger[]) =>
    l.map((d, i) => (
      <Metin
        key={d.soz}
        d={d}
        u={u}
        kisa={kisa}
        tezde={tezde}
        // The subjects of one regulation stand together: whom they are for is said once.
        kimsiz={surekli && !d.birimler && !!d.uygulanir && l[i - 1]?.uygulanir?.kime === d.uygulanir.kime}
      />
    ));
  const kapali = g.degerler.filter((d) => surekli && kapaliKonu(d, dersBitti));
  return (
    <div className="kural">
      {ayrim ? <p>{ayrim}</p> : null}
      {gecis ? (
        <p>
          <strong>{doldur(K.donemGecisi, { donem: gecis })}</strong>
        </p>
      ) : null}
      {metinler(g.degerler.filter((d) => !kapali.includes(d)))}
      {kapali.length ? (
        <details>
          <summary>{doldur(K.dersKonulari, { n: konuSayisi(kapali) })}</summary>
          {metinler(kapali)}
        </details>
      ) : null}
      {g.ayri.length ? <p className="kural__not">{doldur(K.ayri, { liste: g.ayri.join(', ') })}</p> : null}
      {g.eksikler.length ? (
        <>
          <p>{K.eksik}</p>
          <ul>
            {g.eksikler.map((e) => (
              <li key={e.kime}>
                <strong>{e.kime}:</strong> {e.neden}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {g.yok ? (
        <p>
          {doldur(K.yok[g.yok.durum], { liste: g.yok.enstituler.join(', ') })} {g.yok.neden}
        </p>
      ) : null}
      {g.yok && g.yok.soz !== null ? (
        <Sozu no={g.yok.soz} baslik={K.sozu} kaynaklar={g.yok.kaynaklar} u={u} />
      ) : null}
      {g.uygulanmayan?.length ? (
        <details>
          <summary>
            {doldur(K.uygulanmayan, { n: surekli ? konuSayisi(g.uygulanmayan) : g.uygulanmayan.length })}
          </summary>
          {metinler(g.uygulanmayan)}
        </details>
      ) : null}
      {ulusal ? (
        <p>
          <strong>{doldur(K.ulusal, { madde: ulusal.m })}</strong> {ulusal.metin}{' '}
          <Dis href={YONETMELIK}>{K.ulusalKaynak}</Dis>
        </p>
      ) : null}
      {g.sor ? (
        <p>
          <strong>{K.sorulacak}</strong> {A.soru}
        </p>
      ) : null}
    </div>
  );
}

const sinirTuru = (sinir: string) =>
  sinir.includes(' ') ? 'donem' : /^\d{4}-\d{2}-\d{2}$/.test(sinir) ? 'gun' : 'yil';
const kayitAdi = (sinir: string, yon: 'once' | 'sonra') => {
  const tur = sinirTuru(sinir);
  return doldur(K.kayitSor[tur][yon], { sinir: tur === 'gun' ? gun(sinir) : sinir });
};
/**
 * "When did you enrol?", asked once where the texts part the students by a date. The answer stays in this browser with
 * the university, holds for every rule and can be changed here.
 */
function KayitSorusu({ kurallar }: { kurallar: readonly KuralGorunumu[] }) {
  const { kurum, sec } = useKurum();
  const no = useId();
  const S = K.kayitSor;
  const hepsi = kayitSinirlari(kurallar);
  // A text with two dates asks about the second once the first is answered.
  const ilkAcik = hepsi.find((x) => !kurum.kayit?.[x]);
  const gorunen = hepsi.filter((x) => kurum.kayit?.[x] || x === ilkAcik);
  return gorunen.map((sinir) => {
    const c = kurum.kayit?.[sinir];
    const soru = doldur(S.soru, { once: kayitAdi(sinir, 'once') });
    const yaz = (v: KayitCevabi | null) => {
      sec(kayitla(kurum, sinir, v));
      document.getElementById(`${no}-${sinir}`)?.focus();
    };
    return (
      <div
        key={sinir}
        id={`${no}-${sinir}`}
        className="kurum-kayit"
        role="group"
        tabIndex={-1}
        aria-label={soru}
      >
        {c ? (
          <p>
            {c === 'emin-degil' ? S.eminCevap : doldur(S.cevap, { cevap: kayitAdi(sinir, c) })}{' '}
            <button type="button" className="kazu-metin-dugme" onClick={() => yaz(null)}>
              {S.degistir}
            </button>
          </p>
        ) : (
          <>
            <p>
              <strong>{soru}</strong> {S.neden}
            </p>
            <p className="kazu-sor__eylem">
              {(['once', 'sonra'] as const).map((yon) => (
                <button key={yon} type="button" className="kazu-ikincil" onClick={() => yaz(yon)}>
                  {yon === 'once' ? S.onceKisa : S.sonraKisa[sinirTuru(sinir)]}
                </button>
              ))}
              <button type="button" className="kazu-metin-dugme" onClick={() => yaz('emin-degil')}>
                {S.emin}
              </button>
            </p>
          </>
        )}
      </div>
    );
  });
}

/** What holds for every rule under it: how far the data goes, the year of enrolment, and that it may be out of date. */
function Uyarilar({
  duzey,
  kisa = false,
  haritada = false,
}: {
  duzey: Duzey;
  kisa?: boolean;
  /** The map says in one line that nothing was read. */
  haritada?: boolean;
}) {
  const { bilgi, paket, hata, yeniden, kayit } = useKurum();
  if (!bilgi) return null;
  const { u, tur } = bilgi;
  const not = u?.duzeyNotlari[duzey];
  return (
    <>
      {hata ? (
        <div role="alert" className="yol-uyari">
          <p>{K.yuklenemedi}</p>
          <button type="button" className="kazu-metin-dugme" onClick={yeniden}>
            {tr.yol.kur.kurumArama.yeniden}
          </button>
        </div>
      ) : !paket ? (
        <p role="status">{K.yukleniyor}</p>
      ) : !kayit ? (
        <p>{K.bulunamadi}</p>
      ) : null}
      {tur === 'kktc' || tur === 'vakif-myo' ? (
        <p className="kural__not">{kisa ? K.ulusalYokKisa : K.ulusalYok[tur]}</p>
      ) : paket && !u && !kisa && !haritada ? (
        <p className="kural__not">{K.okunmamis}</p>
      ) : null}
      {not ? <p className="kural__not">{not}</p> : null}
      {u && eskidi(u.okumaTarihi, new Date()) ? (
        <p className="kural__not">{doldur(K.eski, { tarih: tarih(u.okumaTarihi) })}</p>
      ) : null}
    </>
  );
}

/** On the first screen: the rules that count now, each closed under its name, and the way to all of them. */
export function KurumKarti({
  y,
  simdi,
  git,
}: {
  y: Yolculuk;
  simdi: AsamaId | null;
  git: (g: Gorunum) => void;
}) {
  const { kurum, bilgi, paket } = useKurum();
  const { alanlar: asamaninki, erken } = haritaKurallari(simdi, y.tamam, y.duzey);
  // After the defence the decision says which rules are left; after a rejection none of them is a job.
  const juri = simdi === 'sonrasi' ? juriDurumu(y) : null;
  const kararin = juri === 'ret' ? [] : juri && KARARIN_KURALI[juri];
  const alanlar = kararin ? asamaninki.filter((a) => kararin.includes(a)) : asamaninki;
  const surekli = bilgi && juri !== 'ret' ? herYariyil(bilgi, y.duzey) : null;
  const ac = () => git({ t: 'kurallar' });
  const kurallar = bilgi
    ? [...alanlar, ...(erken ? [ERKEN] : [])].map((a) => kuralGorunumu(bilgi, a, y.duzey))
    : [];
  /** Nothing was read, and the national limits hold: one line instead of a paragraph at every return. */
  const okunmadi = !!bilgi && !!paket && !bilgi.u && ulusalGecerli(bilgi.tur);
  return (
    <section className="kurum-karti" aria-labelledby="kazu-kurum">
      <h3 id="kazu-kurum">{K.baslik}</h3>
      {bilgi ? (
        <>
          <p>
            <strong>{kurum.ad}</strong>
          </p>
          {/* Before the notes: a question below the first screen is not seen. */}
          {paket ? <KayitSorusu kurallar={[...kurallar, ...(surekli ? [surekli] : [])]} /> : null}
          <Uyarilar duzey={y.duzey} haritada />
          {paket ? (
            <>
              <IlisikNe kurallar={kurallar} />
              <div className="yol-kartlar">
                {kurallar.map((g) => {
                  const once = erken && g.alan === ERKEN;
                  return (
                    <Kapali
                      key={`${kurum.universite ?? ''}/${kurum.enstitu ?? ''}/${g.alan}`}
                      baslik={once ? K.erken : K.alan[g.alan].ad}
                      sayac={sayac(g)}
                    >
                      {once ? <p>{K.erkenNe}</p> : null}
                      <Kural g={g} u={bilgi.u} kisa dersBitti={!!y.tamam.dersler} />
                    </Kapali>
                  );
                })}
              </div>
            </>
          ) : null}
          <p>
            {okunmadi ? K.okunmamisKisa : K.sonSoz}{' '}
            <button type="button" className="kazu-metin-dugme" onClick={ac}>
              {okunmadi ? K.sorulacaklarAc : K.hepsi}
            </button>
          </p>
        </>
      ) : (
        <>
          <p>{K.secin}</p>
          <button type="button" className="kazu-ikincil" onClick={ac}>
            {K.sec}
          </button>
        </>
      )}
    </section>
  );
}

/** What comes back every semester, beside the jobs of this one. Nothing is shown where no text says it. */
export function HerYariyilKarti({ y }: { y: Yolculuk }) {
  const { kurum, bilgi } = useKurum();
  const g = bilgi && herYariyil(bilgi, y.duzey);
  if (!g) return null;
  return (
    <Kapali
      key={`${kurum.universite ?? ''}/${kurum.enstitu ?? ''}`}
      baslik={K.alan[HER_YARIYIL].ad}
      sayac={sayac(g)}
    >
      <Kural g={g} u={bilgi.u} kisa dersBitti={!!y.tamam.dersler} />
    </Kapali>
  );
}

/** What each decision of the jury needs of the rules of the last stage. A rejection is written beside the correction. */
const KARARIN_KURALI: Partial<Record<JuriDurumu, readonly Alan[]>> = {
  kabul: ['savunmaSonrasi'],
  duzeltme: ['duzeltme'],
  yeniden: ['duzeltme'],
  ret: ['duzeltme'],
};
/** The one question of the last stage where the rule of the decision stands open; the others name it. */
const KURALIN_SORUSU: Partial<Record<JuriDurumu, string>> = { kabul: 'cilt', duzeltme: 'karar' };
/** At a stage: its rules, closed on a question screen so that the question keeps the phone's screen. */
export function AsamaninKurallari({
  a,
  y,
  soru,
  onSoru,
}: {
  a: AsamaId;
  y: Yolculuk;
  /** The question on the screen; without one the stage stands in one list, its rules open. */
  soru?: string;
  /** Leads to the question where the rule stands open; its name is the text of the button. */
  onSoru?: { ad: (soru: string) => string; git: (soru: string) => void };
}) {
  const { bilgi, paket } = useKurum();
  const d = y.duzey;
  const juri = a === 'sonrasi' ? juriDurumu(y) : null;
  const yalniz = juri ? KARARIN_KURALI[juri] : undefined;
  const yer = juri ? KURALIN_SORUSU[juri] : undefined;
  // After a rejection the text of the university on it stays within reach, but it is no job and does not open by itself.
  const acik = juri !== 'ret' && (soru ? soru === yer : true);
  const alanlar = asamaKurallari(a, d).filter((x) => !yalniz || yalniz.includes(x));
  if (!bilgi || !paket || !alanlar.length) return null;
  if (soru && yer && soru !== yer && onSoru)
    return (
      <p>
        {K.kuralNerede}{' '}
        <button type="button" className="kazu-metin-dugme" onClick={() => onSoru.git(yer)}>
          {onSoru.ad(yer)}
        </button>
      </p>
    );
  const kurallar = alanlar.map((x) => kuralGorunumu(bilgi, x, d));
  return (
    <Kapali
      baslik={!bilgi.u ? K.adimdaUlusal : juri === 'ret' ? K.retKurali : K.adimda}
      sayac={
        kurallar.some((g) => g.degerler.some((x) => x.sonuc))
          ? K.sayac.sonuc
          : doldur(K.adimdaSayi, { n: kurallar.length })
      }
      acik={acik}
    >
      <Uyarilar duzey={d} kisa />
      <KayitSorusu kurallar={kurallar} />
      <IlisikNe kurallar={kurallar} />
      {/* What was decided comes first; the university's own text is about a correction and what follows after it. */}
      {juri === 'ret' && ulusalGecerli(bilgi.tur) ? (
        <p>
          <strong>{doldur(K.ulusal, { madde: metinMaddeleri(d).ret })}</strong> {K.retNe}{' '}
          <Dis href={YONETMELIK}>{K.ulusalKaynak}</Dis>
        </p>
      ) : null}
      {kurallar.map((g) => (
        <div key={g.alan}>
          <h3>{juri === 'ret' ? K.retteDuzeltme : K.alan[g.alan].ad}</h3>
          <Kural g={g} u={bilgi.u} dersBitti={!!y.tamam.dersler} />
        </div>
      ))}
      <p>{K.sonSoz}</p>
    </Kapali>
  );
}

/** The rule that was read, beside the field where the student writes what the institute said. */
export function OkunanKural({ alan, d }: { alan: Alan; d: Duzey }) {
  const { bilgi } = useKurum();
  if (!bilgi?.u) return null;
  const g = kuralGorunumu(bilgi, alan, d);
  return g.degerler.length ? <Kural g={g} u={bilgi.u} /> : null;
}

/** All rules in one place, the questions for the institute, and the choice itself. */
export function KurumSayfasi({
  y,
  veri,
  onOgrendim,
}: {
  y: Yolculuk;
  veri: KurVerisi;
  /** To the card where the student writes what the institute said. */
  onOgrendim: () => void;
}) {
  const d = useKurum();
  const { kurum, bilgi, kayit, paket } = d;
  const [secerken, setSecerken] = useState(false);
  const [bildirim, setBildirim] = useState('');
  const kimlik = useId();
  const enstituler = enstituleri(paket, kurum);
  const bitti = (oldu: boolean, m = '') => {
    setBildirim(oldu ? m : K.kaydedilemedi);
    setSecerken(false);
    document.getElementById(BASLIK)?.focus();
  };
  const gruplar = bilgi
    ? kuralGruplari(y.duzey).map((g) => ({
        id: g.id,
        kurallar: g.alanlar.map((a) => kuralGorunumu(bilgi, a, y.duzey)),
      }))
    : [];
  /** The stage of the student comes first. Every rule is closed: the page is a list to find one in. */
  const simdi: readonly KuralAlani[] = haritaKurallari(simdiki(y)?.id ?? null, y.tamam, y.duzey).alanlar;
  const kurali = gruplar.flatMap((g) => g.kurallar);
  /** Only where the data know this rule at all: older data say nothing about it, not that it was not found. */
  const surekli = bilgi?.u?.alanlar[HER_YARIYIL] ? [kuralGorunumu(bilgi, HER_YARIYIL, y.duzey)] : [];
  const bolumler = [
    {
      id: 'simdiki',
      ad: K.simdiki,
      kurallar: [...simdi.flatMap((a) => kurali.filter((x) => x.alan === a)), ...surekli],
    },
    ...gruplar.map((g) => ({
      id: g.id,
      ad: K.gruplar[g.id],
      kurallar: g.kurallar.filter((x) => !simdi.includes(x.alan)),
    })),
  ].filter((b) => b.kurallar.length);
  const sorular = [...kurali, ...surekli].filter((x) => x.sor).map((x) => K.alan[x.alan].soru);
  return (
    <section className="kurum-sayfasi" aria-labelledby={BASLIK}>
      <h2 id={BASLIK} tabIndex={-1}>
        {K.baslik}
      </h2>
      <p role="status" className="yol-bildirim">
        {bildirim}
      </p>
      {secerken || !bilgi || (d.liste && !kayit) ? (
        <>
          <p>{bilgi && d.liste && !kayit ? K.bulunamadi : K.secin}</p>
          <UniversiteSec
            metin={veri.metin}
            durum={d}
            secili={kurum}
            onSec={(u) => bitti(d.sec(u.id === kurum.universite ? kurum : kurumdan(u)))}
          />
          {secerken ? (
            <p>
              <button type="button" className="kazu-metin-dugme" onClick={() => bitti(true)}>
                {K.vazgec}
              </button>
            </p>
          ) : null}
        </>
      ) : (
        <>
          <p>
            <strong>{kurum.ad}</strong>
          </p>
          {enstituler.length ? (
            <label className="kazu-alan">
              <span>{K.enstituSoru}</span>
              <select
                value={kurum.enstitu ?? ''}
                onChange={(e) => {
                  const enstitu = e.target.value || undefined;
                  if (kayit) setBildirim(d.sec(enstituyle(kurum, enstitu)) ? '' : K.kaydedilemedi);
                }}
              >
                <option value="">{K.enstituSecilmedi}</option>
                {enstituler.map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
                <option value={BASKA_ENSTITU}>{veri.metin.enstituBaska}</option>
              </select>
            </label>
          ) : null}
          <p className="yol-yollar">
            <button type="button" className="kazu-metin-dugme" onClick={() => setSecerken(true)}>
              {K.degistir}
            </button>
            <button type="button" className="kazu-metin-dugme" onClick={() => bitti(d.sec({}), K.silindi)}>
              {K.sil}
            </button>
          </p>
          <Uyarilar duzey={y.duzey} />
          {paket ? (
            <>
              <p>
                {K.bolum} <strong>{K.sonSoz}</strong>
              </p>
              <ul className="yol-sonuc">
                {bilgi.u ? (
                  <li>
                    <Dis href={bilgi.u.resmiSayfa}>{K.resmiSayfa}</Dis>
                  </li>
                ) : kayit?.site ? (
                  <li>
                    <Dis href={kayit.site}>{K.site}</Dis>
                  </li>
                ) : null}
                {bilgi.u?.tezKilavuzu ? (
                  <li>
                    <Dis href={bilgi.u.tezKilavuzu.url}>{K.kilavuz}</Dis>. {bilgi.u.tezKilavuzu.not}
                  </li>
                ) : null}
                {ulusalGecerli(bilgi.tur) ? (
                  <li>
                    <Dis href={YONETMELIK}>{K.ulusalKaynak}</Dis>
                  </li>
                ) : null}
              </ul>
              <KayitSorusu kurallar={bolumler.flatMap((g) => g.kurallar)} />
              <IlisikNe kurallar={bolumler.flatMap((g) => g.kurallar)} />
              {bolumler.map((g) => (
                <section key={g.id} aria-labelledby={`${kimlik}-${g.id}`}>
                  <h3 id={`${kimlik}-${g.id}`}>{g.ad}</h3>
                  <div className="yol-kartlar">
                    {g.kurallar.map((x) => (
                      <Kapali
                        key={`${kurum.universite ?? ''}/${kurum.enstitu ?? ''}/${x.alan}`}
                        baslik={K.alan[x.alan].ad}
                        sayac={sayac(x)}
                      >
                        <Kural g={x} u={bilgi.u} dersBitti={!!y.tamam.dersler} />
                      </Kapali>
                    ))}
                  </div>
                </section>
              ))}
              {/* Without rules the questions are what the page is for, so they stay open there. */}
              {!sorular.length ? null : bilgi.u ? (
                <div className="yol-kartlar">
                  <Kapali baslik={K.sorular.baslik} sayac={doldur(K.sorular.sayac, { n: sorular.length })}>
                    <Sorular sorular={sorular} duzey={y.duzey} basliksiz />
                  </Kapali>
                </div>
              ) : (
                <Sorular sorular={sorular} duzey={y.duzey} />
              )}
              <p>
                <button type="button" className="kazu-ikincil" onClick={onOgrendim}>
                  {K.ogrendim}
                </button>
              </p>
              {bilgi.u ? (
                <div className="yol-kartlar">
                  <Kapali baslik={K.kaynaklar} sayac={String(bilgi.u.kaynaklar.length)}>
                    <ul className="yol-sonuc">
                      {bilgi.u.kaynaklar.map((x) => (
                        <li key={x.id}>
                          <Dis href={x.url}>{x.ad}</Dis> {doldur(K.okundu, { tarih: tarih(x.okumaTarihi) })}{' '}
                          {x.sonDegisiklik
                            ? doldur(K.sonDegisiklik, { tarih: tarih(x.sonDegisiklik) })
                            : null}{' '}
                          {x.guncellikNotu}
                        </li>
                      ))}
                    </ul>
                  </Kapali>
                </div>
              ) : null}
            </>
          ) : null}
        </>
      )}
      <p className="kazu-soluk">{K.gizli}</p>
    </section>
  );
}

/** Questions for the institute as a letter to copy. */
export function Sorular({
  sorular,
  duzey,
  giris: acilis = K.sorular.giris,
  ne = K.sorular.ne,
  basliksiz = false,
}: {
  sorular: readonly string[];
  duzey: Duzey;
  giris?: string;
  ne?: string | null;
  /** It stands in a card that has the title. */
  basliksiz?: boolean;
}) {
  const S = K.sorular;
  const [durum, setDurum] = useState<'kopyalandi' | 'kopyalanamadi' | null>(null);
  const giris = doldur(acilis, { program: tr.yol.duzey[duzey] });
  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText([giris, '', ...sorular.map((s, i) => `${i + 1}. ${s}`)].join('\n'));
      setDurum('kopyalandi');
    } catch {
      setDurum('kopyalanamadi');
    }
  };
  return (
    <section aria-label={S.baslik}>
      {basliksiz ? null : <h3>{S.baslik}</h3>}
      {ne ? <p>{ne}</p> : null}
      <div className="kurum-sorular">
        <p>{giris}</p>
        <ol>
          {sorular.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </div>
      <button type="button" className="kazu-ikincil" onClick={() => void kopyala()}>
        {S.kopyala}
      </button>
      <p role="status">{durum ? S[durum] : null}</p>
    </section>
  );
}
