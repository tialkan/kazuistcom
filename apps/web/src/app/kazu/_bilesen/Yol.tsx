'use client';

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  alanYaz,
  asamalar,
  azamiYariyil,
  beyanBilgisi,
  beyanYaz,
  coz,
  disiplini,
  DUZEYLER,
  duzeltmeSonGun,
  EN_COK_SAYILMAYAN,
  ENSTITU_KURALLARI,
  enstituKurali,
  isAlani,
  izinEksik,
  izinGerekir,
  kur,
  metinMaddeleri,
  niteligi,
  oneriSonGun,
  ayEkle,
  sayilmayan,
  simdiki,
  sorulanAsamalar,
  sure,
  VERI_KAYNAKLARI,
  veriKaynagi,
  veriKaynagiSec,
  type Asama,
  type AsamaId,
  type Duzey,
  type Yolculuk,
} from '../_cekirdek/yolculuk.ts';
import type { PmDugum } from '../_cekirdek/analiz.ts';
import { bagi, yerelKopya, type Bag, type Icerik } from '../_cekirdek/hesap.ts';
import { hukukDisi, type Disiplin } from '../_cekirdek/disiplin.ts';
import { Betiksiz } from './Betiksiz.tsx';
import { Beyan } from './Beyan.tsx';
import { DisiplinSec, DisiplinSorulari } from './Disiplin.tsx';
import { HesapCubugu, HesaptanAc, useHesap } from './Hesap.tsx';
import { KazuYuzu } from './KazuYuzu.tsx';
import { KazuyaSor } from './KazuyaSor.tsx';
import { KuralIsi } from './Kural.tsx';
import { OradaAc } from './OradaAc.tsx';
import {
  DonemKarti,
  EnstituKarti,
  enstituNo,
  EnstituOzeti,
  NitelikSec,
  OneriKarari,
  Sonuclar,
} from './YolKartlari.tsx';
import { Kolaj, type KolajAdi } from '../../_kolaj/Kolaj.tsx';
import '../yol/yol.css';

const Y = tr.yol;
const ANAHTAR = 'kazu.yol.v1';
const YONETMELIK = 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=21510&MevzuatTur=7&MevzuatTertip=5';
const ETIK_YONERGE = 'https://www.yok.gov.tr/documents/documents/68fb63b8b2511.pdf';
const doldur = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => String(v[k] ?? m));
const gun = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

type AlanMetni = { etiket: string; ipucu?: string };
type AsamaMetni = { ad: string; ne: string; is: Record<string, string>; alan?: Record<string, AlanMetni> };
/** A master's proposal shares the fields of the doctoral one; its text and jobs are its own. */
const metin = (id: AsamaId, d: Duzey): AsamaMetni =>
  d === 'yl' && id === 'oneri' ? { ...Y.asamaYl.oneri, alan: Y.asama.oneri.alan } : Y.asama[id];
/** Fills in the article a text rests on; a master's and a doctorate rest on different ones. */
const maddeli = (s: string, d: Duzey) => doldur(s, metinMaddeleri(d));

/** Fields that are not free text. */
const ALAN_TURU: Record<string, 'date' | 'text'> = {
  'izinler.basvuru': 'date',
  'izinler.onayTarihi': 'date',
  'izinler.onaySayisi': 'text',
};
/** Element ids "the next job" can lead to. */
const alanNo = (a: AsamaId, k: string) => `kazu-alan-${a}-${k}`;
const isNo = (a: AsamaId, n: string) => `kazu-is-${a}-${n}`;
const TAMAMLA = 'kazu-tamamla';

type Guncelle = (d: Yolculuk | ((onceki: Yolculuk) => Yolculuk)) => void;
/** Stages whose fields Kazu reads; the stage and the instruction share the name. */
const SORULAN = ['konu', 'yeterlik', 'oneri', 'izleme', 'savunma'] as const;

export function Yol({ hesapAcik, tanitim }: { hesapAcik: boolean; tanitim: ReactNode }) {
  const [hazir, setHazir] = useState(false);
  const [y, setY] = useState<Yolculuk | null>(null);
  const [kuruyor, setKuruyor] = useState(false);
  const [kayitHatasi, setKayitHatasi] = useState(false);
  const [surum, setSurum] = useState(0);
  const [yerel] = useState(() => yerelKopya(ANAHTAR));
  // The latest journey: Kazu's answer arrives seconds later and must not undo what was typed meanwhile.
  const son = useRef<Yolculuk | null>(null);
  useEffect(() => {
    son.current = coz(JSON.stringify(yerel.oku()));
    setY(son.current);
    setHazir(true);
  }, [yerel]);
  const guncelle: Guncelle = (d) => {
    const yeni = typeof d === 'function' ? (son.current ? d(son.current) : null) : d;
    if (!yeni) return;
    son.current = yeni;
    setY(yeni);
    setKayitHatasi(!yerel.yaz(yeni));
    hesap.islem.current?.degisti();
  };
  /** The account's journey replaces the one on the page; the form fields are drawn again from it. */
  const uygula = (i: Icerik, bag: Bag) => {
    const yeni = coz(JSON.stringify(i.body));
    if (!yeni || !yerel.yaz(yeni, bag)) return false;
    son.current = yeni;
    setY(yeni);
    setKuruyor(false);
    setSurum((n) => n + 1);
    setKayitHatasi(false);
    return true;
  };
  const hesap = useHesap(hesapAcik && !!y, {
    tur: 'yolculuk',
    yerel,
    govde: () => ({ ...son.current }),
    icerik: () => ({ title: Y.baslik, body: { ...son.current } }),
    uygula,
  });
  // The title and the introduction are in the server's HTML and stay where they are. The setup form keeps its room
  // there, unseen: this browser may hold a journey already, and then the form is not what comes next.
  return (
    <div className="kazu kazu-yol">
      <header className="kazu-ust">
        <Link href="/" className="kazu-marka">
          Kazuist
        </Link>
        <Link href="/kazu" className="kazu-ust__bag">
          {Y.masa}
        </Link>
      </header>
      <div role="alert">{kayitHatasi ? <p className="kazu-uyari">{Y.kaydedilemedi}</p> : null}</div>
      <div className="kazu-yol__ic">
        <h1>{Y.baslik}</h1>
        <p className="kazu-soluk">{Y.aciklama}</p>
        <Betiksiz />
        {y ? <HesapCubugu tur="yolculuk" durum={hesap.durum} islem={hesap.islem} /> : null}
        {!y || kuruyor ? (
          <Kur
            key={hazir ? 'hazir' : 'bekliyor'}
            y={y}
            bekliyor={!hazir}
            tanitim={y ? null : tanitim}
            hesaptan={hesapAcik && !y ? <HesaptanAc tur="yolculuk" onAc={(b) => uygula(b, bagi(b))} /> : null}
            onKur={(...cevap) => {
              guncelle(kur(y, ...cevap));
              setKuruyor(false);
            }}
          />
        ) : (
          <Harita key={surum} y={y} guncelle={guncelle} onDegistir={() => setKuruyor(true)} />
        )}
      </div>
    </div>
  );
}

function Kur({
  y,
  bekliyor,
  tanitim,
  hesaptan,
  onKur,
}: {
  y: Yolculuk | null;
  /** The page does not know yet whether there is a journey to open. */
  bekliyor: boolean;
  tanitim: ReactNode;
  hesaptan: ReactNode;
  onKur: (
    d: Duzey,
    yariyil: number,
    bitenler: AsamaId[],
    ek: { sayilmayan: number; disiplin: Disiplin | null },
  ) => void;
}) {
  const kimlik = useId();
  const [duzey, setDuzey] = useState<Duzey>(y?.duzey ?? 'yl');
  const [yariyil, setYariyil] = useState(y?.yariyil ?? 1);
  const [sayilmaz, setSayilmaz] = useState(y ? sayilmayan(y) : 0);
  const [disiplin, setDisiplin] = useState<Disiplin | null>(y ? disiplini(y) : null);
  const sorulan = sorulanAsamalar(duzey);
  const [isaretli, setIsaretli] = useState<ReadonlySet<AsamaId>>(
    () => new Set((Object.keys(y?.tamam ?? {}) as AsamaId[]).filter((id) => sorulan.includes(id))),
  );
  const bitenler = sorulan.filter((id) => isaretli.has(id));
  const [hicbiri, setHicbiri] = useState(!!y?.durumSoruldu && !bitenler.length);
  const [secilmedi, setSecilmedi] = useState(false);
  const ilkKutu = useRef<HTMLInputElement>(null);
  // One more than the longest programme, so a student past the limit can say so and see the warning, and the semesters
  // an institute may leave out of the count on top.
  const secenek = Array.from({ length: azamiYariyil(duzey) + 1 + EN_COK_SAYILMAYAN }, (_, i) => i + 1);
  const secilen = Math.min(yariyil, secenek.length);
  const enCok = Math.min(EN_COK_SAYILMAYAN, secilen - 1);
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    if (!bitenler.length && !hicbiri) {
      setSecilmedi(true);
      ilkKutu.current?.focus();
      return;
    }
    onKur(duzey, secilen, bitenler, { sayilmayan: Math.min(sayilmaz, enCok), disiplin });
  };
  return (
    <div className="kazu-giris kazu-yol__kur">
      <form
        className={`kazu-giris__kutu${bekliyor ? ' kazu-giris__kutu--bekliyor' : ''}`}
        aria-labelledby={`${kimlik}-soru`}
        onSubmit={gonder}
      >
        <h2 id={`${kimlik}-soru`}>{Y.kur.soru}</h2>
        <p className="kazu-soluk">{Y.kur.alt}</p>
        <label className="kazu-alan">
          <span>{Y.kur.duzey}</span>
          <select value={duzey} onChange={(e) => setDuzey(e.target.value as Duzey)}>
            {DUZEYLER.map((d) => (
              <option key={d} value={d}>
                {Y.duzey[d]}
              </option>
            ))}
          </select>
        </label>
        <label className="kazu-alan">
          <span>{Y.kur.yariyil}</span>
          <select
            value={secilen}
            onChange={(e) => setYariyil(Number(e.target.value))}
            aria-describedby="kazu-yariyil-ipucu"
          >
            {secenek.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <small id="kazu-yariyil-ipucu" className="kazu-soluk">
            {maddeli(Y.kur.yariyilIpucu, duzey)}
          </small>
        </label>
        {enCok ? (
          <label className="kazu-alan">
            <span>{Y.kur.sayilmayan}</span>
            <select
              value={Math.min(sayilmaz, enCok)}
              onChange={(e) => setSayilmaz(Number(e.target.value))}
              aria-describedby={`${kimlik}-sayilmayan`}
            >
              {Array.from({ length: enCok + 1 }, (_, n) => (
                <option key={n} value={n}>
                  {n || Y.kur.sayilmayanYok}
                </option>
              ))}
            </select>
            <small id={`${kimlik}-sayilmayan`} className="kazu-soluk">
              {Y.kur.sayilmayanIpucu}
            </small>
          </label>
        ) : null}
        <DisiplinSec deger={disiplin} onDegis={setDisiplin} />
        <fieldset className="yol-secim" aria-describedby={`${kimlik}-ipucu ${kimlik}-hata`}>
          <legend>{Y.kur.bitenler}</legend>
          <p id={`${kimlik}-ipucu`} className="kazu-soluk">
            {Y.kur.bitenlerIpucu}
          </p>
          {sorulan.map((id, i) => (
            <label key={id}>
              <input
                ref={i ? undefined : ilkKutu}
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
                {duzey === 'yl' && id === 'oneri'
                  ? Y.kur.bitenYl.oneri
                  : Y.kur.biten[id as keyof typeof Y.kur.biten]}
              </span>
            </label>
          ))}
          <p className="yol-secim__ya">{Y.kur.yaDa}</p>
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
            <span>{Y.kur.hicbiri}</span>
          </label>
          <p id={`${kimlik}-hata`} role="alert" className="yol-secim__hata">
            {secilmedi ? Y.kur.secin : null}
          </p>
        </fieldset>
        <button type="submit" className="kazu-birincil">
          {Y.kur.basla}
        </button>
        {hesaptan}
      </form>
      {tanitim}
      <Kolaj ad="yol" className="kolaj kazu-kolaj" boyut="(min-width: 60rem) 34rem, 10rem" />
    </div>
  );
}

/** Sets or removes one mark; a removed mark leaves no key behind. */
const isaret = (kayit: Record<string, true>, anahtar: string, acik: boolean): Record<string, true> => ({
  ...Object.fromEntries(Object.entries(kayit).filter(([k]) => k !== anahtar)),
  ...(acik ? { [anahtar]: true as const } : {}),
});

/** The next job of a stage and the element it is done in. */
function ilkIs(id: AsamaId, y: Yolculuk): { metin: string; yer: string } {
  if (id === 'izinler' && !izinGerekir(y)) return { metin: Y.izin.ilkIs, yer: alanNo(id, 'veri') };
  const [n, is] = Object.entries(metin(id, y.duzey).is).find(([k]) => !y.isler[`${id}.${k}`]) ?? [];
  if (!n || !is) return { metin: Y.sonIs, yer: TAMAMLA };
  const alan = isAlani(id, n);
  return { metin: maddeli(is, y.duzey), yer: alan ? alanNo(id, alan) : isNo(id, n) };
}

function sureMetni(a: Asama, y: Yolculuk): { gecti: boolean; metin: string } | null {
  const s = sure(a, y);
  if (!s) return null;
  const ek = sayilmayan(y);
  const m = doldur(s.tur === 'gecti' && ek ? Y.sure.gectiSayilmayan : Y.sure[s.tur], {
    // The student counts every semester, so the limit is written on the same count.
    n: (a.yariyil ?? 0) + ek,
    madde: a.madde.split(',')[0] ?? a.madde,
    ...(s.tur === 'kalan' ? { kalan: s.yariyil } : {}),
  });
  return {
    gecti: s.tur === 'gecti',
    metin:
      ek && s.tur !== 'gecti'
        ? `${m}. ${doldur(a.id === 'savunma' ? Y.sure.eklendi : Y.sure.eklendiAra, { s: ek })}`.replace(
            '..',
            '.',
          )
        : m,
  };
}

function Harita({ y, guncelle, onDegistir }: { y: Yolculuk; guncelle: Guncelle; onDegistir: () => void }) {
  const liste = asamalar(y.duzey);
  const simdi = simdiki(y);
  const [secili, setSecili] = useState<AsamaId>(simdi?.id ?? 'sonrasi');
  // On a phone the stage opens below the list, so a chosen stage takes the focus and scrolls into view.
  const [odak, setOdak] = useState(false);
  const sec = (id: AsamaId) => {
    setSecili(id);
    setOdak(true);
  };
  const [donemAcik, setDonemAcik] = useState(false);
  const [enstituAcik, setEnstituAcik] = useState(false);
  // A new object on every tap, so a second tap leads there again.
  const [hedef, setHedef] = useState<{ yer: string } | null>(null);
  useEffect(() => {
    const e = hedef && document.getElementById(hedef.yer);
    if (!e) return;
    e.focus({ preventScroll: true });
    e.scrollIntoView({ block: 'center' });
  }, [hedef]);
  const asama = liste.find((a) => a.id === secili) ?? simdi ?? liste[0];
  const is = simdi ? ilkIs(simdi.id, y) : null;
  const eksik = izinEksik(y);
  const alan = disiplini(y);
  if (!asama) return null;
  return (
    <>
      <p className="kazu-soluk">
        {[Y.duzey[y.duzey], `${y.yariyil}. yarıyıl`, ...(alan ? [tr.disiplin.ad[alan]] : [])].join(', ')}{' '}
        <button type="button" className="kazu-metin-dugme" onClick={onDegistir}>
          {Y.degistir}
        </button>
      </p>
      {y.durumSoruldu ? null : (
        <div className="yol-durum">
          <p>{Y.durumYok}</p>
          <button type="button" className="kazu-ikincil" onClick={onDegistir}>
            {Y.durumIsaretle}
          </button>
        </div>
      )}
      <section className="kazu-yol__simdi" aria-labelledby="kazu-simdi">
        <KazuYuzu className="kazu-yuz kazu-yuz--buyuk" />
        <h2 id="kazu-simdi">{Y.simdi}</h2>
        {simdi ? (
          <>
            <p className="kazu-yol__buyuk">{metin(simdi.id, y.duzey).ad}</p>
            {is ? (
              <>
                <p id="kazu-siradaki">
                  <strong>{Y.siradaki}:</strong> {is.metin}
                </p>
                <button
                  type="button"
                  className="kazu-birincil yol-ise-git"
                  aria-describedby="kazu-siradaki"
                  onClick={() => {
                    setSecili(simdi.id);
                    // The field takes the focus here, not the title of the stage.
                    setOdak(false);
                    setHedef({ yer: is.yer });
                  }}
                >
                  {Y.iseGit}
                </button>
              </>
            ) : null}
          </>
        ) : (
          <p className="kazu-yol__buyuk">{Y.bitti}</p>
        )}
        <KuralIsi />
      </section>
      <div className="yol-kartlar">
        <DonemKarti y={y} guncelle={guncelle} acik={donemAcik} onAcik={setDonemAcik} />
        <EnstituKarti y={y} guncelle={guncelle} acik={enstituAcik} onAcik={setEnstituAcik} />
      </div>
      <div className="kazu-yol__iki">
        <nav aria-label={Y.asamalar}>
          <ol className="kazu-asamalar">
            {liste.map((a, i) => {
              const s = sureMetni(a, y);
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    className={y.tamam[a.id] ? 'tamam' : ''}
                    aria-current={asama.id === a.id ? 'step' : undefined}
                    onClick={() => sec(a.id)}
                  >
                    <span className="kazu-no">{i + 1}</span>
                    <span>
                      {metin(a.id, y.duzey).ad}
                      {y.tamam[a.id] ? <span className="kazu-gizli">, {Y.tamam}</span> : null}
                      {s ? (
                        <small className={s.gecti ? 'kazu-sure kazu-sure--gecti' : 'kazu-sure'}>
                          {s.metin}
                        </small>
                      ) : null}
                      {a.id === 'izinler' && eksik ? (
                        <small className="yol-uyari">{Y.izin.eksikKisa}</small>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        <AsamaAyrinti
          key={asama.id}
          a={asama}
          y={y}
          guncelle={guncelle}
          odak={odak}
          onSonraki={(yeni) => sec(simdiki(yeni)?.id ?? 'sonrasi')}
          onIzinler={() => sec('izinler')}
          onEnstitu={() => {
            setEnstituAcik(true);
            const ilk = ENSTITU_KURALLARI.find((k) => !enstituKurali(y, k)) ?? ENSTITU_KURALLARI[0];
            setHedef({ yer: enstituNo(ilk) });
          }}
        />
      </div>
      <footer className="kazu-soluk kazu-yol__not">
        <p>{Y.sinir}</p>
        <p>
          {Y.not}{' '}
          <a href={YONETMELIK} target="_blank" rel="noopener noreferrer">
            {Y.kaynak}
          </a>
        </p>
      </footer>
    </>
  );
}

function AsamaAyrinti({
  a,
  y,
  odak,
  guncelle,
  onSonraki,
  onIzinler,
  onEnstitu,
}: {
  a: Asama;
  y: Yolculuk;
  odak: boolean;
  guncelle: Guncelle;
  onSonraki: (y: Yolculuk) => void;
  onIzinler: () => void;
  onEnstitu: () => void;
}) {
  const m = metin(a.id, y.duzey);
  const disiplin = disiplini(y);
  const nitelik = niteligi(y);
  const yl = y.duzey === 'yl';
  const s = sureMetni(a, y);
  const baslikRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (odak) baslikRef.current?.focus();
    // The section is keyed by stage: this runs once for each stage that opens.
  }, []);
  const isaretle = (n: string, acik: boolean) =>
    guncelle({ ...y, isler: isaret(y.isler, `${a.id}.${n}`, acik) });
  const tamamla = () => {
    const bitti = !y.tamam[a.id];
    const yeni = { ...y, tamam: isaret(y.tamam, a.id, bitti) };
    guncelle(yeni);
    if (bitti) onSonraki(yeni);
  };
  // The permissions stage has nothing to do until the student has said that a permission is needed.
  const isVar = a.id !== 'izinler' || izinGerekir(y);
  const alanlar = isVar ? Object.entries(m.alan ?? {}) : [];
  const gorev = SORULAN.find((g) => g === a.id);
  return (
    <section className="kazu-yol__asama" aria-labelledby="kazu-asama">
      <Kolaj ad={kolajAdi(a.id)} className="kolaj kazu-asama__kolaj" boyut="9rem" />
      <h2 id="kazu-asama" ref={baslikRef} tabIndex={-1}>
        {m.ad}
      </h2>
      <p>{maddeli(m.ne, y.duzey)}</p>
      {s ? <p className={s.gecti ? 'kazu-sure kazu-sure--gecti' : 'kazu-sure'}>{s.metin}</p> : null}
      {!yl && (a.id === 'yeterlik' || a.id === 'oneri') ? (
        <Tarih
          etiket={Y.tarih.yeterlik}
          deger={y.yeterlikTarihi}
          sonuc={oneriSonGun(y)}
          metin={Y.tarih.oneriSon}
          onDegis={(v) => guncelle({ ...y, yeterlikTarihi: v })}
        />
      ) : null}
      {yl && a.id === 'oneri' ? (
        <Tarih
          kimlik={alanNo('oneri', 'sonTarih')}
          etiket={Y.tarih.kurumSon}
          deger={y.alanlar['oneri.sonTarih'] ?? ''}
          sonuc={ayEkle(y.alanlar['oneri.sonTarih'] ?? '', 0)}
          metin={Y.tarih.kurumSonuc}
          onDegis={(v) => guncelle((s) => alanYaz(s, 'oneri.sonTarih', v))}
        />
      ) : null}
      {!yl && a.id === 'oneri' ? <OneriKarari y={y} guncelle={guncelle} /> : null}
      {a.id === 'sonrasi' ? (
        <Tarih
          etiket={Y.tarih.duzeltme}
          deger={y.duzeltmeTarihi}
          sonuc={duzeltmeSonGun(y)}
          metin={maddeli(Y.tarih.duzeltmeSon, y.duzey)}
          onDegis={(v) => guncelle({ ...y, duzeltmeTarihi: v })}
        />
      ) : null}
      {a.id === 'izinler' ? <VeriKaynagi y={y} guncelle={guncelle} onSonraki={() => onSonraki(y)} /> : null}
      {izinEksik(y) && (a.id === 'izinler' || a.id === 'yazim') ? (
        <div className="yol-uyari" role="note">
          <p>{Y.izin.eksik}</p>
          {a.id === 'izinler' ? (
            <p>{Y.izin.beklerken}</p>
          ) : (
            <button type="button" className="kazu-metin-dugme" onClick={onIzinler}>
              {Y.izin.git}
            </button>
          )}
        </div>
      ) : null}
      {a.id === 'konu' ? (
        disiplin ? (
          <DisiplinSorulari disiplin={disiplin} />
        ) : (
          <DisiplinSec deger={null} onDegis={(d) => guncelle((s) => alanYaz(s, 'kur.disiplin', d ?? ''))} />
        )
      ) : null}
      <Sonuclar y={y} asama={a.id} />
      {isVar ? (
        <>
          <h3>{Y.isler}</h3>
          <ul className="kazu-kontrol">
            {Object.entries(m.is).map(([n, ad]) => (
              <li key={n}>
                <label>
                  <input
                    id={isNo(a.id, n)}
                    type="checkbox"
                    checked={!!y.isler[`${a.id}.${n}`]}
                    onChange={(e) => isaretle(n, e.target.checked)}
                  />{' '}
                  {maddeli(ad, y.duzey)}
                </label>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {a.id === 'yazim' || a.id === 'teslim' ? (
        <Link id={alanNo(a.id, 'masa')} href="/kazu" className="kazu-ikincil kazu-yol__bag">
          {Y.masayaGit}
        </Link>
      ) : null}
      {a.id === 'konu' ? <OradaAc /> : null}
      {a.id === 'konu' && !yl ? <NitelikSec y={y} guncelle={guncelle} /> : null}
      {a.id === 'teslim' ? <EnstituOzeti y={y} onAc={onEnstitu} /> : null}
      {alanlar.length ? (
        <>
          <h3>{Y.calisma}</h3>
          <p className="kazu-soluk">{Y.calismaAlt}</p>
          {alanlar.map(([k, f]) => {
            const tur = ALAN_TURU[`${a.id}.${k}`];
            const ortak = {
              id: alanNo(a.id, k),
              value: y.alanlar[`${a.id}.${k}`] ?? '',
              onChange: (e: { target: { value: string } }) =>
                guncelle(alanYaz(y, `${a.id}.${k}`, e.target.value)),
              ...(f.ipucu ? { placeholder: f.ipucu } : {}),
            };
            return (
              <label key={k} className={tur ? 'kazu-alan yol-kisa' : 'kazu-alan'}>
                <span>{f.etiket}</span>
                {tur ? <input type={tur} {...ortak} /> : <textarea rows={3} {...ortak} />}
              </label>
            );
          })}
          {gorev ? (
            <KazuyaSor
              gorev={gorev}
              // The research question goes along, so an answer that drifts away from it can be seen.
              alanlar={[
                ...(a.id === 'konu'
                  ? []
                  : [
                      {
                        ad: 'konu.soru',
                        etiket: Y.asama.konu.alan.soru.etiket,
                        metin: y.alanlar['konu.soru'] ?? '',
                      },
                    ]),
                ...alanlar.map(([k, f]) => ({
                  ad: `${a.id}.${k}`,
                  etiket: f.etiket,
                  metin: y.alanlar[`${a.id}.${k}`] ?? '',
                })),
              ]}
              baglam={[
                `${Y.duzey[y.duzey]}, ${y.yariyil}. yarıyıl`,
                ...(disiplin ? [`${tr.disiplin.etiket}: ${tr.disiplin.ad[disiplin]}`] : []),
                ...(nitelik ? [doldur(Y.nitelik.baglam, { ad: Y.nitelik.secenek[nitelik] })] : []),
              ].join('. ')}
              dal={{ duzey: yl ? 'yl' : 'dr', ...(hukukDisi(disiplin) ? { hukukDisi: true as const } : {}) }}
              cevap={y.yorumlar[a.id]}
              onCevap={(c) => guncelle((s) => ({ ...s, yorumlar: { ...s.yorumlar, [a.id]: c } }))}
            />
          ) : null}
          {a.id === 'izinler' ? null : (
            <WordIndir
              ad={m.ad}
              alanlar={alanlar.map(([k, f]) => [f.etiket, y.alanlar[`${a.id}.${k}`] ?? ''])}
            />
          )}
        </>
      ) : null}
      {a.id === 'teslim' ? <Beyan bilgi={beyanBilgisi(y)} onDegis={(p) => guncelle(beyanYaz(y, p))} /> : null}
      <p className="kazu-soluk">
        {a.kurum ? Y.dayanakKurum : doldur(a.etik ? Y.dayanakEtik : Y.dayanak, { madde: a.madde })}
        {a.etik ? (
          <>
            {' '}
            <a href={ETIK_YONERGE} target="_blank" rel="noopener noreferrer">
              {Y.etikKaynak}
            </a>
          </>
        ) : null}
      </p>
      {/* Without a permission to get, the answer about the data finishes the permissions stage, not this button. */}
      {isVar ? (
        <button
          id={TAMAMLA}
          type="button"
          className={y.tamam[a.id] ? 'kazu-ikincil' : 'kazu-birincil'}
          onClick={tamamla}
        >
          {y.tamam[a.id] ? Y.geriAl : Y.tamamla}
        </button>
      ) : null}
    </section>
  );
}

/** The permissions stage shares the sealed letter with the proposal. */
const kolajAdi = (id: AsamaId): KolajAdi => (id === 'izinler' ? 'asama-oneri' : `asama-${id}`);

/** Where the data comes from. "Only published sources" finishes the stage with that one mark. */
function VeriKaynagi({ y, guncelle, onSonraki }: { y: Yolculuk; guncelle: Guncelle; onSonraki: () => void }) {
  const ad = useId();
  const secili = veriKaynagi(y);
  return (
    <fieldset className="yol-secim" aria-describedby={`${ad}-ipucu`}>
      <legend>{Y.izin.soru}</legend>
      <p id={`${ad}-ipucu`} className="kazu-soluk">
        {Y.izin.ipucu}
      </p>
      {VERI_KAYNAKLARI.map((v, i) => (
        <label key={v}>
          <input
            id={i ? undefined : alanNo('izinler', 'veri')}
            type="radio"
            name={ad}
            checked={secili === v}
            onChange={() => guncelle(veriKaynagiSec(y, v))}
          />
          <span>{Y.izin.kaynak[v]}</span>
        </label>
      ))}
      <div role="status">{secili ? <p>{Y.izin.not[secili]}</p> : null}</div>
      {secili === 'yayin' && y.tamam.izinler ? (
        <button type="button" className="kazu-birincil" onClick={onSonraki}>
          {Y.sonraki}
        </button>
      ) : null}
    </fieldset>
  );
}

function Tarih({
  kimlik,
  etiket,
  deger,
  sonuc,
  metin: m,
  onDegis,
}: {
  kimlik?: string;
  etiket: string;
  deger: string;
  sonuc: string | null;
  metin: string;
  onDegis: (v: string) => void;
}) {
  return (
    <div className="kazu-yol__tarih">
      <label className="kazu-alan">
        <span>{etiket}</span>
        <input id={kimlik} type="date" value={deger} onChange={(e) => onDegis(e.target.value)} />
      </label>
      <p role="status">{sonuc ? doldur(m, { tarih: gun(sonuc) }) : null}</p>
    </div>
  );
}

/** The filled fields of a stage as a Word document: one heading per question, one paragraph per line. */
function WordIndir({ ad, alanlar }: { ad: string; alanlar: [string, string][] }) {
  const [durum, setDurum] = useState<'bos' | 'hazirlaniyor' | 'hata'>('bos');
  const dolu = alanlar.filter(([, v]) => v.trim());
  const indir = async () => {
    setDurum('hazirlaniyor');
    try {
      const { dosyaAdi, taslakDocx } = await import('../_cekirdek/docx-aktar.ts');
      const govde: PmDugum = {
        type: 'doc',
        content: dolu.flatMap(([etiket, v]) => [
          { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: etiket }] },
          ...v
            .split(/\n+/)
            .filter((x) => x.trim())
            .map((x) => ({ type: 'paragraph', content: [{ type: 'text', text: x.trim() }] })),
        ]),
      };
      const bayt = await taslakDocx(govde, ad);
      const url = URL.createObjectURL(new Blob([bayt as BlobPart]));
      const bag = document.createElement('a');
      bag.href = url;
      bag.download = dosyaAdi(ad);
      bag.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setDurum('bos');
    } catch {
      setDurum('hata');
    }
  };
  return (
    <p>
      <button
        type="button"
        className="kazu-ikincil"
        disabled={!dolu.length || durum === 'hazirlaniyor'}
        onClick={() => void indir()}
      >
        {durum === 'hazirlaniyor' ? Y.hazirlaniyor : Y.word}
      </button>
      <span role="alert">{durum === 'hata' ? ` ${Y.wordHata}` : null}</span>
    </p>
  );
}
