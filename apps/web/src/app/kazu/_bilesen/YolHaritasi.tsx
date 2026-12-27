'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  acikIsler,
  alanYaz,
  asamaIsaretle,
  beyanBilgisi,
  beyanYaz,
  coz,
  disiplini,
  donemAnahtari,
  donemIsleri,
  ENSTITU_KURALLARI,
  enstituKurali,
  gorunenAsamalar,
  isAlani,
  isSirasi,
  izinEksik,
  izinGerekir,
  izlemeEksik,
  kur,
  metinMaddeleri,
  niteligi,
  geriDonus,
  oneriKarari,
  oneriSonGun,
  ayEkle,
  savunmaKarari,
  sayilmayan,
  simdiki,
  sure,
  VERI_KAYNAKLARI,
  veriKaynagiIsaretle,
  veriKaynaklari,
  yayinaDayali,
  yontemi,
  type Asama,
  type AsamaId,
  type Duzey,
  type Yolculuk,
  type Yontem,
} from '../_cekirdek/yolculuk.ts';
import type { PmDugum } from '../_cekirdek/analiz.ts';
import { bekleyenler, type Kimden } from '../_cekirdek/duzeltme.ts';
import { bagi, tarayiciDeposu, yerelKopya, type Bag, type Belge, type Icerik } from '../_cekirdek/hesap.ts';
import { Ayrilanlar } from '../_editor/Ayrilanlar.tsx';
import type { Ayrilan } from '../_editor/depo.ts';
import { yedekIndir } from '../_editor/Koruma.tsx';
import { hukukDisi } from '../_cekirdek/disiplin.ts';
import { Beyan } from './Beyan.tsx';
import { DisiplinSec, DisiplinSorulari } from './Disiplin.tsx';
import { DuzeltmeListesi, duzeltmeSayaci, useDuzeltmeler, type YazmaIstegi } from './DuzeltmeListesi.tsx';
import { HesapCubugu, useHesap } from './Hesap.tsx';
import { KazuYuzu } from './KazuYuzu.tsx';
import { KazuyaSor } from './KazuyaSor.tsx';
import { Kur, type KurCevabi } from './Kur.tsx';
import { KuralIsi } from './Kural.tsx';
import { OradaAc } from './OradaAc.tsx';
import {
  DonemKarti,
  EnstituKarti,
  enstituNo,
  EnstituOzeti,
  GeriDonusTeklifi,
  Kart,
  MebIzni,
  NitelikSec,
  OneriKarari,
  SAVUNMA_KARARI,
  SavunmaKarari,
  Sonuclar,
} from './YolKartlari.tsx';
import { YolYedegi } from './YolYedegi.tsx';
import { YontemSec, YontemSorulari } from './Yontem.tsx';
import { Kolaj, type KolajAdi } from '../../_kolaj/Kolaj.tsx';
import { kutu } from './taslak.ts';
import { YOL_ANAHTARI } from './yol-anahtari.ts';
import { yolAyir, yolKopyalari, yolKopyasiniSil } from './yol-kopyalari.ts';
import type { KurVerisi } from './kur-verisi.ts';

const Y = tr.yol;
const YONETMELIK = 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=21510&MevzuatTur=7&MevzuatTertip=5';
const ETIK_YONERGE = 'https://www.yok.gov.tr/documents/documents/68fb63b8b2511.pdf';
const doldur = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => String(v[k] ?? m));
const gun = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

type AlanMetni = { etiket: string; ipucu?: string };
/** What the method changes in the data stage: two jobs, two labels and a hint. */
type YontemFarki = { deneme: string; plan?: string; cozum: string; ulasilan: string; sapma?: string };
type AsamaMetni = { ad: string; ne: string; is: Record<string, string>; alan?: Record<string, AlanMetni> };
/**
 * A master's proposal shares the fields of the doctoral one; its text and jobs are its own. At the defence only hints
 * differ, by level and by method: the label goes to the model with the answer, the hint does not. The labels of the data
 * stage may follow the method, because nothing of that stage is sent. With published texts only, the stage is about
 * sources; with a permission, its first job no longer invites a change of the approved instrument.
 */
function metin(id: AsamaId, y: Yolculuk): AsamaMetni {
  const yl = y.duzey === 'yl';
  const yontem = yontemi(y);
  if (yl && id === 'oneri') return { ...Y.asamaYl.oneri, alan: Y.asama.oneri.alan };
  if (id === 'savunma') {
    const m = Y.asama.savunma;
    const orneklem = yontem && (Y.yontem.savunma as Partial<Record<Yontem, string>>)[yontem];
    return {
      ...m,
      alan: {
        ...m.alan,
        ...(yl ? { katki: { ...m.alan.katki, ipucu: Y.asamaYl.savunma.ipucu.katki } } : {}),
        ...(orneklem ? { orneklem: { ...m.alan.orneklem, ipucu: orneklem } } : {}),
      },
    };
  }
  if (id === 'veri' && yayinaDayali(y)) return Y.asamaYayin.veri;
  if (id === 'veri') {
    const m = izinGerekir(y) ? izinliVeri(yontem) : Y.asama.veri;
    if (!yontem) return m;
    const f: YontemFarki = Y.yontem.veri[yontem];
    return {
      ...m,
      is: { ...m.is, ...(izinGerekir(y) ? {} : { '1': f.deneme }), ...(f.plan ? { '2': f.plan } : {}) },
      alan: {
        ...m.alan,
        cozum: { ...m.alan.cozum, etiket: f.cozum },
        ulasilan: { ...m.alan.ulasilan, etiket: f.ulasilan },
        ...(f.sapma ? { sapma: { ...m.alan.sapma, ipucu: f.sapma } } : {}),
      },
    };
  }
  return Y.asama[id];
}
/** The data stage of a student whose instrument was approved. A laboratory or a text still has its own first trial. */
function izinliVeri(yontem: Yontem | null): typeof Y.asama.veri {
  const m = Y.asama.veri;
  const kendi = yontem === 'deney' || yontem === 'metin' ? Y.yontem.veri[yontem].deneme : null;
  return {
    ...m,
    is: { ...m.is, '1': kendi ? `${kendi} ${Y.veri.degisiklik}` : Y.veri.denemeIzinli },
    alan: { ...m.alan, deneme: { ...m.alan.deneme, etiket: Y.veri.denemeIzinliAlan } },
  };
}
/** The jobs of a stage as the student sees them, in order. */
function isleri(id: AsamaId, y: Yolculuk): [string, string][] {
  const { is } = metin(id, y);
  return isSirasi(id, Object.keys(is), y).map((n) => [n, is[n] ?? '']);
}
/** Those of them that are still open. The permissions show their jobs only when a permission is certain. */
function acikIsleri(id: AsamaId, y: Yolculuk): [string, string][] {
  if (id === 'izinler' && !izinGerekir(y)) return [];
  const { is } = metin(id, y);
  return acikIsler(id, Object.keys(is), y).map((n) => [n, is[n] ?? '']);
}
/** Fills in the article a text rests on; a master's and a doctorate rest on different ones. */
const maddeli = (s: string, d: Duzey) => doldur(s, metinMaddeleri(d));

/** Fields that are not free text. */
const ALAN_TURU: Record<string, 'date' | 'text'> = {
  'izinler.basvuru': 'date',
  'izinler.onayTarihi': 'date',
  'izinler.onaySayisi': 'text',
};
/** Element ids "the next job" can lead to. */
/** Enough to recognise a job by, where the full text stands on the same page; "m. 4" ends no sentence. */
const ilkCumle = (s: string) => /^.*?[.?](?=\s+\p{Lu}|$)/u.exec(s)?.[0] ?? s;

const alanNo = (a: AsamaId, k: string) => `kazu-alan-${a}-${k}`;
const isNo = (a: AsamaId, n: string) => `kazu-is-${a}-${n}`;
const TAMAMLA = 'kazu-tamamla';
const DUZELTME_KARTI = 'kazu-duzeltme-karti';
/** Not an element: the job is done on a line of the correction list. */
const LISTE = 'duzeltme-listesi';
/** Whose requests a stage brings. */
const KIMDEN_GELIR: Partial<Record<AsamaId, Kimden>> = {
  izleme: 'komite',
  yazim: 'danisman',
  sonrasi: 'juri',
};

type Guncelle = (d: Yolculuk | ((onceki: Yolculuk) => Yolculuk)) => void;
/** Stages whose fields Kazu reads; the stage and the instruction share the name. */
const SORULAN = ['konu', 'yeterlik', 'oneri', 'izleme', 'savunma'] as const;

const hamKayit = (): string | null => {
  try {
    return tarayiciDeposu()?.getItem(YOL_ANAHTARI) ?? null;
  } catch {
    return null;
  }
};
/** What this browser holds: a journey, nothing, or an entry this version cannot open. */
export function kayitDurumu(): 'var' | 'yok' | 'okunamadi' {
  const ham = hamKayit();
  return ham === null ? 'yok' : coz(ham) ? 'var' : 'okunamadi';
}
/** Makes room for a new journey: the entry this version cannot open is kept apart. False when it could not be. */
export async function okunamayaniAyir(): Promise<boolean> {
  const ham = hamKayit();
  if (ham === null) return true;
  if (!(await yolAyir(ham, 'okunamadi'))) return false;
  if (hamKayit() === ham) kutu()?.removeItem(YOL_ANAHTARI);
  return true;
}
/** Said by Yol.tsx, which has no texts of its own before this file is here. */
export const KAYIT_METNI = Y.sekme;

/**
 * Writes the journey of the account in this browser; false when it cannot be opened or stored. Another one that is here
 * by now (a second tab) is kept apart.
 */
export async function hesaptanYaz(b: Belge): Promise<boolean> {
  const y = coz(JSON.stringify(b.body));
  if (!y) return false;
  if (kayitDurumu() === 'okunamadi' && !(await okunamayaniAyir())) return false;
  const kopya = yerelKopya(YOL_ANAHTARI);
  const eski = kopya.oku();
  if (eski && !(await yolAyir(JSON.stringify(eski), 'degistirildi'))) return false;
  return kopya.yaz(y, bagi(b));
}

/**
 * The journey itself, from what this browser holds or from the answers just given (`kurulum`). It is loaded by Yol.tsx,
 * which has made sure that one of the two is there.
 */
export function YolHaritasi({
  hesapAcik,
  veri,
  kurulum,
  ilkBildirim = null,
}: {
  hesapAcik: boolean;
  veri: KurVerisi;
  kurulum: KurCevabi | null;
  ilkBildirim?: string | null;
}) {
  const [yerel, setYerel] = useState(() => yerelKopya(YOL_ANAHTARI));
  const [y, setY] = useState<Yolculuk>(
    () =>
      (kurulum ? null : coz(JSON.stringify(yerel.oku()))) ??
      kur(null, kurulum?.duzey ?? 'yl', kurulum?.yariyil ?? 1, kurulum?.bitenler ?? [], kurulum ?? {}),
  );
  const [kuruyor, setKuruyor] = useState(false);
  const [kayitHatasi, setKayitHatasi] = useState(false);
  const [surum, setSurum] = useState(0);
  // The latest journey: Kazu's answer arrives seconds later and must not undo what was typed meanwhile.
  const son = useRef(y);
  // Before the account copy starts (`useHesap` below), which reads what is stored.
  /**
   * This page fell behind another tab: it shows what it had, writes nothing, and keeps that text apart. `ayriliyor` until
   * the copy is there.
   */
  const [geride, setGeride] = useState<'ayriliyor' | 'saklandi' | 'saklanamadi' | null>(null);
  const [taslaksiz, setTaslaksiz] = useState(false);
  const [bildirim, setBildirim] = useState(ilkBildirim);
  const [kopyalar, setKopyalar] = useState<Ayrilan[]>([]);
  const kopyalariOku = () => void yolKopyalari().then(setKopyalar);
  useEffect(kopyalariOku, []);
  /** Keeps the text on the page apart, with what was typed while the copy was being written. */
  const ekraniAyir = async (neden: Ayrilan['neden']) => {
    for (;;) {
      const v = son.current;
      if (!(await yolAyir(JSON.stringify(v), neden))) return false;
      if (v === son.current) return true;
    }
  };
  const geriKaldi = () => {
    setGeride('ayriliyor');
    void ekraniAyir('baska-sekme').then((oldu) => {
      // Not when the newest one was opened meanwhile.
      setGeride((g) => (g ? (oldu ? 'saklandi' : 'saklanamadi') : g));
      kopyalariOku();
    });
  };
  /** Stores the journey on the page. A refusal is either another tab's newer entry or no room. */
  const sakla = (v: Yolculuk, bag?: Bag | null) => {
    const oldu = yerel.yaz(v, bag);
    if (yerel.eski) geriKaldi();
    return oldu;
  };
  useEffect(() => {
    if (kurulum) setKayitHatasi(!sakla(son.current) && !yerel.eski);
  }, [kurulum, yerel]);
  const [kurNo, setKurNo] = useState(0);
  useEffect(() => {
    const yazildi = (e: StorageEvent) => {
      if (e.key !== YOL_ANAHTARI || e.newValue === null || yerel.eski) return;
      const yeni = coz(e.newValue);
      const ne = yerel.baskaYazdi(e.oldValue, e.newValue, !!yeni);
      if (ne === 'biliniyor') return;
      if (ne === 'geride' || !yeni) return geriKaldi();
      kopyalariOku();
      const fark = JSON.stringify(yeni) !== JSON.stringify(son.current);
      son.current = yeni;
      if (!fark) return;
      setY(yeni);
      setBildirim(kuruyor ? `${Y.sekme.guncellendi} ${Y.sekme.formYenilendi}` : Y.sekme.guncellendi);
      // The setup form holds answers of its own, given over the older journey.
      setKurNo((n) => n + 1);
    };
    window.addEventListener('storage', yazildi);
    return () => window.removeEventListener('storage', yazildi);
  }, [yerel, kuruyor]);
  const kaybolur = kayitHatasi || geride === 'saklanamadi';
  useEffect(() => {
    if (!kaybolur) return;
    const sor = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', sor);
    return () => window.removeEventListener('beforeunload', sor);
  }, [kaybolur]);
  // The setup form is gone and the focus with it: go on at the next job.
  const [kuruldu, setKuruldu] = useState(kurulum ? 1 : 0);
  useEffect(() => {
    if (kuruldu) document.getElementById('kazu-simdi')?.focus();
  }, [kuruldu]);
  const guncelle: Guncelle = (d) => {
    const yeni = typeof d === 'function' ? d(son.current) : d;
    son.current = yeni;
    setY(yeni);
    setKayitHatasi(!sakla(yeni) && !yerel.eski);
    hesap.islem.current?.degisti();
  };
  /** The account's journey replaces the one on the page; the form fields are drawn again from it. */
  const uygula = (i: Icerik, bag: Bag) => {
    const yeni = coz(JSON.stringify(i.body));
    if (!yeni || !sakla(yeni, bag)) return false;
    son.current = yeni;
    setY(yeni);
    setKuruyor(false);
    setSurum((n) => n + 1);
    setKayitHatasi(false);
    return true;
  };
  // A page that fell behind sends nothing to the account either.
  const hesap = useHesap(hesapAcik && !geride, {
    tur: 'yolculuk',
    yerel,
    govde: () => ({ ...son.current }),
    icerik: () => ({ title: Y.baslik, body: { ...son.current } }),
    uygula,
    acilabilir: (i) => coz(JSON.stringify(i.body)) !== null,
  });
  /**
   * The page follows what is stored now: after a backup, a kept copy, or a tab that was ahead. A new copy of the entry
   * starts the account part again, or the page would go on saying that the account holds this text.
   */
  const yenidenAc = () => {
    const kopya = yerelKopya(YOL_ANAHTARI);
    const yeni = coz(JSON.stringify(kopya.oku()));
    kopyalariOku();
    // Deleted, or written by a later version: the page starts over and says what it finds.
    if (!yeni) return window.location.reload();
    setYerel(kopya);
    son.current = yeni;
    setY(yeni);
    setKuruyor(false);
    setSurum((n) => n + 1);
    setGeride(null);
    setKayitHatasi(false);
    setBildirim(null);
  };
  /** The backup of a page that fell behind: what is on the page, and the draft of the desk like any other backup. */
  const geridekiniIndir = async () => {
    try {
      const taslak = await (await import('./yol-yedegi.ts')).masadakiTaslak();
      setTaslaksiz(false);
      yedekIndir(taslak, son.current);
    } catch {
      setTaslaksiz(true);
      yedekIndir(null, son.current, false);
    }
  };
  const gunceliAc = async () => {
    if ((await ekraniAyir('baska-sekme')) || window.confirm(Y.sekme.birakOnay)) yenidenAc();
  };
  const kopyayiAc = async (a: Ayrilan) => {
    const v = coz(a.veri);
    if (!v || !(await ekraniAyir('degistirildi'))) return setBildirim(Y.sekme.saklanamadi);
    // No account link: the copy may be older than the account's and must not be sent over it unasked.
    if (!sakla(v, null)) return setKayitHatasi(!yerel.eski);
    await yolKopyasiniSil(a.no);
    yenidenAc();
  };
  return (
    <>
      {geride ? (
        <GerideUyarisi
          saklanamadi={geride === 'saklanamadi'}
          saklandi={geride === 'saklandi'}
          onGuncel={() => void gunceliAc()}
          taslaksiz={taslaksiz}
          onIndir={() => void geridekiniIndir()}
        />
      ) : null}
      <div className="yol-govde" inert={!!geride}>
        <div role="alert">{kayitHatasi ? <p className="kazu-uyari">{Y.kaydedilemedi}</p> : null}</div>
        <p role="status" className="yol-bildirim">
          {bildirim}
        </p>
        {geride ? null : <HesapCubugu tur="yolculuk" durum={hesap.durum} islem={hesap.islem} />}
        <YolYedegi
          hesapta={hesap.durum?.t === 'kaydedildi'}
          yolculuk={() => son.current}
          onAcildi={() => {
            // The page may hold more than what could be stored, and only what was stored is kept apart by now.
            if (!kayitHatasi) return yenidenAc();
            void ekraniAyir('degistirildi').then((oldu) => (oldu ? yenidenAc() : geriKaldi()));
          }}
        />
        <Ayrilanlar
          liste={kopyalar}
          adsiz={Y.sekme.adsiz}
          onAc={(a) => void kopyayiAc(a)}
          onSil={(a) => {
            if (window.confirm(Y.sekme.silOnay)) void yolKopyasiniSil(a.no).then(kopyalariOku);
          }}
        />
        {kuruyor ? (
          <Kur
            key={kurNo}
            veri={veri}
            ilk={{
              duzey: y.duzey,
              yariyil: y.yariyil,
              sayilmayan: sayilmayan(y),
              disiplin: disiplini(y),
              bitenler: Object.keys(y.tamam) as AsamaId[],
              soruldu: !!y.durumSoruldu,
            }}
            onKur={(c) => {
              guncelle(kur(son.current, c.duzey, c.yariyil, c.bitenler, c));
              setKuruyor(false);
              setKuruldu((n) => n + 1);
            }}
          />
        ) : (
          <Harita key={surum} y={y} guncelle={guncelle} onDegistir={() => setKuruyor(true)} />
        )}
      </div>
    </>
  );
}

/** Over a page that fell behind another tab; it stays in sight, because the student was typing further down. */
function GerideUyarisi({
  saklandi,
  saklanamadi,
  taslaksiz,
  onGuncel,
  onIndir,
}: {
  saklandi: boolean;
  saklanamadi: boolean;
  /** The file just given has no draft in it, because the draft could not be read. */
  taslaksiz: boolean;
  onGuncel: () => void;
  onIndir: () => void;
}) {
  const S = Y.sekme;
  const kutu = useRef<HTMLDivElement>(null);
  // The field that had the focus is out of reach now.
  useEffect(() => kutu.current?.focus({ preventScroll: true }), []);
  return (
    <div className="kazu-sekme yol-geride" role="alert" ref={kutu} tabIndex={-1}>
      <p>
        {S.degisti} {saklandi ? S.saklandi : saklanamadi ? S.saklanamadi : null}{' '}
        {taslaksiz ? S.taslaksiz : null}
      </p>
      <p className="kazu-sor__eylem">
        <button type="button" className="kazu-ikincil" onClick={onGuncel}>
          {S.guncel}
        </button>
        <button type="button" className="kazu-ikincil" onClick={onIndir}>
          {S.indir}
        </button>
      </p>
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
  if (id === 'izinler' && !izinGerekir(y))
    return veriKaynaklari(y).length
      ? { metin: Y.izin.sorIs, yer: TAMAMLA }
      : { metin: Y.izin.ilkIs, yer: alanNo(id, 'veri') };
  const [n, is] = acikIsleri(id, y)[0] ?? [];
  if (!n || !is) return { metin: Y.sonIs, yer: TAMAMLA };
  const alan = isAlani(id, n);
  if (alan === 'duzeltme') return { metin: maddeli(is, y.duzey), yer: LISTE };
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
  const liste = gorunenAsamalar(y);
  const simdi = simdiki(y);
  const [secili, setSecili] = useState<AsamaId>(simdi?.id ?? 'sonrasi');
  // On a phone the stage opens below the list, so a chosen stage takes the focus and scrolls into view.
  const [odak, setOdak] = useState(false);
  const sec = (id: AsamaId) => {
    setSecili(id);
    setOdak(true);
  };
  // Two failed reports in a row end the doctorate (21/4), so a report that is still open is not left behind a closed card.
  const [donemAcik, setDonemAcik] = useState(
    () => donemIsleri(y).includes('izleme') && !y.isler[donemAnahtari(y, 'izleme')],
  );
  const [enstituAcik, setEnstituAcik] = useState(false);
  const duzeltme = useDuzeltmeler();
  const [listeAcik, setListeAcik] = useState(false);
  const [yazma, setYazma] = useState<YazmaIstegi | null>(null);
  const listeyeYaz = (id: AsamaId) => {
    setListeAcik(true);
    setYazma({ kimden: KIMDEN_GELIR[id] ?? 'danisman' });
  };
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
  const bekleyen = bekleyenler(duzeltme.satirlar).length;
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
        <h2 id="kazu-simdi" tabIndex={-1}>
          {Y.simdi}
        </h2>
        {simdi ? (
          <>
            <p className="kazu-yol__buyuk">{metin(simdi.id, y).ad}</p>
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
                    if (is.yer === LISTE) return listeyeYaz(simdi.id);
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
          <Son
            y={y}
            onKarar={() => {
              setSecili('sonrasi');
              setOdak(false);
              setHedef({ yer: SAVUNMA_KARARI });
            }}
          />
        )}
        {bekleyen ? (
          <p className="yol-bekleyen">
            <span>{doldur(Y.bekleyen, { n: bekleyen })}</span>
            <button
              type="button"
              className="kazu-ikincil"
              onClick={() => {
                setListeAcik(true);
                setHedef({ yer: DUZELTME_KARTI });
              }}
            >
              {Y.bekleyenAc}
            </button>
          </p>
        ) : null}
        <KuralIsi />
      </section>
      <div className="yol-kartlar">
        <DonemKarti
          y={y}
          guncelle={guncelle}
          onIzleme={() => sec('izleme')}
          onDuzeltme={() => listeyeYaz('yazim')}
          acik={donemAcik}
          onAcik={setDonemAcik}
        />
        <EnstituKarti y={y} guncelle={guncelle} acik={enstituAcik} onAcik={setEnstituAcik} />
        <div className="yol-genis">
          <Kart
            kimlik={DUZELTME_KARTI}
            baslik={tr.duzeltme.baslik}
            sayac={duzeltmeSayaci(duzeltme)}
            acik={listeAcik}
            onAcik={setListeAcik}
          >
            <DuzeltmeListesi yaz={yazma} kimden={KIMDEN_GELIR[asama.id] ?? 'danisman'} />
          </Kart>
        </div>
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
                      {metin(a.id, y).ad}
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
          onAsama={sec}
          onDuzeltme={() => listeyeYaz(asama.id)}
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
  onAsama,
  onDuzeltme,
  onEnstitu,
}: {
  a: Asama;
  y: Yolculuk;
  odak: boolean;
  guncelle: Guncelle;
  onSonraki: (y: Yolculuk) => void;
  onAsama: (id: AsamaId) => void;
  onDuzeltme: () => void;
  onEnstitu: () => void;
}) {
  const m = metin(a.id, y);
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
    guncelle((s) => ({ ...s, isler: isaret(s.isler, `${a.id}.${n}`, acik) }));
  const acik = acikIsleri(a.id, y);
  // Finishing with open jobs is allowed, but asked about once.
  const [soruluyor, setSoruluyor] = useState(false);
  const soruRef = useRef<HTMLDivElement>(null);
  const sorusu = soruluyor && acik.length > 0 && !y.tamam[a.id];
  useEffect(() => {
    if (sorusu) soruRef.current?.focus();
  }, [sorusu]);
  const tamamla = () => {
    const bitti = !y.tamam[a.id];
    if (bitti && acik.length && !sorusu) return setSoruluyor(true);
    setSoruluyor(false);
    const yeni = asamaIsaretle(y, a.id, bitti);
    guncelle(yeni);
    if (bitti) onSonraki(yeni);
  };
  // The permissions stage has jobs and fields only when a permission is certain. Without one, a student who makes the data
  // or takes an open set still has to ask, so the button stays; "only published" finishes the stage by itself.
  const isVar = a.id !== 'izinler' || izinGerekir(y);
  const kaynaklar = veriKaynaklari(y);
  const tamamlanir = isVar || (kaynaklar.length > 0 && !kaynaklar.includes('yayin'));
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
          // Once the committee has decided, the limit follows from the decision.
          sonuc={oneriKarari(y) ? null : oneriSonGun(y)}
          metin={Y.tarih.oneriSon}
          onDegis={(v) => guncelle((s) => ({ ...s, yeterlikTarihi: v }))}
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
      {a.id === 'sonrasi' ? <SavunmaKarari y={y} guncelle={guncelle} /> : null}
      {a.id === 'oneri' || a.id === 'sonrasi' ? (
        <GeriDonusTeklifi
          y={y}
          yer={a.id}
          guncelle={guncelle}
          adi={(id) => metin(id, y).ad}
          onAcildi={onSonraki}
        />
      ) : null}
      {a.id === 'izinler' ? <VeriKaynagi y={y} guncelle={guncelle} onSonraki={() => onSonraki(y)} /> : null}
      {a.id === 'izinler' && izinGerekir(y) ? <MebIzni /> : null}
      {izinEksik(y) && (a.id === 'izinler' || a.id === 'veri' || a.id === 'yazim') ? (
        <div className="yol-uyari" role="note">
          <p>{Y.izin.eksik}</p>
          {a.id === 'izinler' ? (
            <p>{Y.izin.beklerken}</p>
          ) : (
            <button type="button" className="kazu-metin-dugme" onClick={() => onAsama('izinler')}>
              {Y.izin.git}
            </button>
          )}
        </div>
      ) : null}
      {a.id === 'teslim' && izlemeEksik(y) ? (
        <div className="yol-uyari" role="note">
          <p>{Y.izlemeUyari.metin}</p>
          <button type="button" className="kazu-metin-dugme" onClick={() => onAsama('izleme')}>
            {Y.izlemeUyari.git}
          </button>
        </div>
      ) : null}
      {a.id === 'konu' ? (
        disiplin ? (
          <DisiplinSorulari disiplin={disiplin} />
        ) : (
          <DisiplinSec deger={null} onDegis={(d) => guncelle((s) => alanYaz(s, 'kur.disiplin', d ?? ''))} />
        )
      ) : null}
      {a.id === 'konu' || a.id === 'oneri' || a.id === 'veri' ? (
        <YontemSec y={y} guncelle={guncelle} />
      ) : null}
      {a.id === 'konu' || a.id === 'oneri' ? <YontemSorulari yontem={yontemi(y)} /> : null}
      <Sonuclar y={y} asama={a.id} />
      {isVar ? (
        <>
          <h3>{Y.isler}</h3>
          <ul className="kazu-kontrol">
            {isleri(a.id, y).map(([n, ad]) => (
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
      {a.id === 'veri' && kaynaklar.includes('insan') ? <p className="kazu-soluk">{Y.veri.insan}</p> : null}
      {KIMDEN_GELIR[a.id] ? (
        <p>
          <button type="button" className="kazu-ikincil" onClick={onDuzeltme}>
            {tr.duzeltme.ac}
          </button>
        </p>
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
                guncelle((s) => alanYaz(s, `${a.id}.${k}`, e.target.value)),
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
      {a.id === 'teslim' ? (
        <Beyan bilgi={beyanBilgisi(y)} onDegis={(p) => guncelle((s) => beyanYaz(s, p))} />
      ) : null}
      <p className="kazu-soluk">
        {a.id === 'veri'
          ? Y.veri.dayanak
          : a.kurum
            ? Y.dayanakKurum
            : doldur(a.etik ? Y.dayanakEtik : Y.dayanak, { madde: a.madde })}
        {a.etik ? (
          <>
            {' '}
            <a href={ETIK_YONERGE} target="_blank" rel="noopener noreferrer">
              {Y.etikKaynak}
            </a>
          </>
        ) : null}
      </p>
      {a.id === 'veri' && !(y.alanlar['veri.cozum'] ?? '').trim() ? <p>{Y.veri.cozumBos}</p> : null}
      {sorusu ? (
        <div
          ref={soruRef}
          tabIndex={-1}
          className="yol-uyari yol-acik-is"
          role="group"
          aria-labelledby="kazu-acik-is"
        >
          <p id="kazu-acik-is">
            <strong>{doldur(Y.acikIs.baslik, { n: acik.length, toplam: isleri(a.id, y).length })}</strong>
          </p>
          <ul>
            {acik.map(([n, ad]) => (
              <li key={n}>{ilkCumle(maddeli(ad, y.duzey))}</li>
            ))}
          </ul>
          <p>{Y.acikIs.ne}</p>
          <p className="kazu-sor__eylem">
            <button
              type="button"
              className="kazu-birincil"
              onClick={() => {
                setSoruluyor(false);
                document.getElementById(isNo(a.id, acik[0]?.[0] ?? ''))?.focus();
              }}
            >
              {Y.acikIs.don}
            </button>
            <button type="button" className="kazu-ikincil" onClick={tamamla}>
              {Y.acikIs.gec}
            </button>
          </p>
        </div>
      ) : tamamlanir ? (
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

/** All stages are done. Congratulations are for a thesis that no decision sends back. */
function Son({ y, onKarar }: { y: Yolculuk; onKarar: () => void }) {
  const karar = savunmaKarari(y);
  if (karar !== 'duzeltme' && karar !== 'ret') return <p className="kazu-yol__buyuk">{Y.bitti}</p>;
  return (
    <>
      <p>{karar === 'ret' ? Y.son.ret : geriDonus(y, 'sonrasi') ? Y.donus.sonrasi : Y.son.duzeltme}</p>
      <button type="button" className="kazu-birincil yol-ise-git" onClick={onKarar}>
        {Y.son.git}
      </button>
    </>
  );
}

/** The permissions stage shares the sealed letter with the proposal, the data stage the picture of the courses. */
const kolajAdi = (id: AsamaId): KolajAdi =>
  id === 'izinler' ? 'asama-oneri' : id === 'veri' ? 'asama-dersler' : `asama-${id}`;

/** Where the data comes from, every source that applies. "Only published sources" finishes the stage with that one mark. */
function VeriKaynagi({ y, guncelle, onSonraki }: { y: Yolculuk; guncelle: Guncelle; onSonraki: () => void }) {
  const ad = useId();
  const secili = veriKaynaklari(y);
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
            type="checkbox"
            checked={secili.includes(v)}
            onChange={(e) => guncelle((s) => veriKaynagiIsaretle(s, v, e.target.checked))}
          />
          <span>{Y.izin.kaynak[v]}</span>
        </label>
      ))}
      <div role="status">
        {secili.map((v) => (
          <p key={v}>{Y.izin.not[v]}</p>
        ))}
      </div>
      {secili.includes('yayin') && y.tamam.izinler ? (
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
