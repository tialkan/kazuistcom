'use client';

import { useContext, useId, useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  asamaKurallari,
  BASKA_ENSTITU,
  ERKEN,
  eskidi,
  haritaKurallari,
  HER_YARIYIL,
  herYariyil,
  kosulBol,
  kuralGorunumu,
  kuralGruplari,
  ulusalGecerli,
  type Alan,
  type Dayanak,
  type KuralAlani,
  type KuralGorunumu,
  type Universite,
} from '../_cekirdek/kurum-kurallari.ts';
import { simdiki, type AsamaId, type Duzey, type JuriDurumu, type Yolculuk } from '../_cekirdek/yolculuk.ts';
import { doldur, gun } from './asama-metni.ts';
import { Kapali } from './AsamaParcalari.tsx';
import type { KurVerisi } from './kur-verisi.ts';
import { enstituleri, kurumdan } from './kurum.ts';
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
    : g.degerler.length > 1
      ? doldur(g.alan === HER_YARIYIL ? K.sayac.konu : K.sayac.var, { n: g.degerler.length })
      : K.sayac.tek;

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
function Kosullar({ d, kisa }: { d: KuralGorunumu['degerler'][number]; kisa: boolean }) {
  const { acik, kalan } = kosulBol(d, kisa);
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

/**
 * One rule: what the text says and, always with it, whom it binds, where it stands and when it was read. Without a text:
 * why there is none, the national rule where it holds, and the question for the institute.
 */
export function Kural({
  g,
  u,
  kisa = false,
}: {
  g: KuralGorunumu;
  u: Universite | null;
  /** On the map: without `oncelikli` the conditions are closed. What follows from the rule never is. */
  kisa?: boolean;
}) {
  const A = K.alan[g.alan];
  const ulusal =
    'ulusal' in A && g.ulusal ? { metin: doldur(A.ulusal, { n: g.ulusal[0] }), m: g.ulusal[1] } : null;
  return (
    <div className="kural">
      {/* The texts of every semester are different subjects that hold together, not one rule for each group of students. */}
      {g.degerler.some((d) => d.uygulanir) ? (
        <p>{g.alan === HER_YARIYIL ? K.kosulluKonu : g.degerler.length > 1 ? K.ayrim : K.kosullu}</p>
      ) : null}
      {g.degerler.map((d, i) => {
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
          <div key={i} className="kural__metin">
            {/* A text for some students says so before anything else. */}
            {herkes ? null : kime}
            <p className="kural__ozet">{d.ozet}</p>
            <Kosullar d={d} kisa={kisa} />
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
                {doldur(K.okundu, { tarih: tarih(kaynak.okumaTarihi) })}{' '}
                {d.yok === 'daha-siki' ? K.dahaSiki : null}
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
      })}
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
  const { alanlar, erken } = haritaKurallari(simdi, y.tamam, y.duzey);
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
                      <Kural g={g} u={bilgi.u} kisa />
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
export function HerYariyilKarti({ duzey }: { duzey: Duzey }) {
  const { kurum, bilgi } = useKurum();
  const g = bilgi && herYariyil(bilgi, duzey);
  if (!g) return null;
  return (
    <Kapali
      key={`${kurum.universite ?? ''}/${kurum.enstitu ?? ''}`}
      baslik={K.alan[HER_YARIYIL].ad}
      sayac={sayac(g)}
    >
      <Kural g={g} u={bilgi.u} kisa />
    </Kapali>
  );
}

/** What each decision of the jury needs of the rules of the last stage. A rejection is written beside the correction. */
export const KARARIN_KURALI: Partial<Record<JuriDurumu, readonly Alan[]>> = {
  kabul: ['savunmaSonrasi'],
  duzeltme: ['duzeltme'],
  yeniden: ['duzeltme'],
  ret: ['duzeltme'],
};
/** At a stage: its rules, closed on a question screen so that the question keeps the phone's screen. */
export function AsamaninKurallari({
  a,
  d,
  acik = false,
  yalniz,
}: {
  a: AsamaId;
  d: Duzey;
  acik?: boolean;
  /** Those of them that belong to this question. */
  yalniz?: readonly Alan[] | undefined;
}) {
  const { bilgi, paket } = useKurum();
  const alanlar = asamaKurallari(a, d).filter((x) => !yalniz || yalniz.includes(x));
  if (!bilgi || !paket || !alanlar.length) return null;
  const kurallar = alanlar.map((x) => kuralGorunumu(bilgi, x, d));
  return (
    <Kapali
      baslik={bilgi.u ? K.adimda : K.adimdaUlusal}
      sayac={
        kurallar.some((g) => g.degerler.some((x) => x.sonuc))
          ? K.sayac.sonuc
          : doldur(K.adimdaSayi, { n: kurallar.length })
      }
      acik={acik}
    >
      <Uyarilar duzey={d} kisa />
      <IlisikNe kurallar={kurallar} />
      {kurallar.map((g) => (
        <div key={g.alan}>
          <h3>{K.alan[g.alan].ad}</h3>
          <Kural g={g} u={bilgi.u} />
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
            onSec={(u) => bitti(d.sec(kurumdan(u, u.id === kurum.universite ? kurum.enstitu : undefined)))}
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
                  if (kayit) setBildirim(d.sec(kurumdan(kayit, enstitu)) ? '' : K.kaydedilemedi);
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
                        <Kural g={x} u={bilgi.u} />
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
