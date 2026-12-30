'use client';

import { useEffect, useRef, useState, type ComponentType } from 'react';
import Link from 'next/link';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  beklerkenPlan,
  beklerkenYap,
  danismanaSor,
  danismanaSorulacak,
  gorusmeSirasi,
  kimGerekir,
  siradakiEkran,
  sorular,
} from '../_cekirdek/yol-sorusu.ts';
import {
  alanYaz,
  asamaBitti,
  asamaIsaretle,
  beyanBilgisi,
  beyanYaz,
  ciltBekler,
  coz,
  disiplini,
  gecenSoruldu,
  gecenSorulduYaz,
  isIsaretle,
  savunmaTarihi,
  yenidenSavundu,
  type GecenIs,
  donemAnahtari,
  donemIsleri,
  ENSTITU_KURALLARI,
  enstituKurali,
  gorunenAsamalar,
  duzeltmeGelir,
  konuBulunur,
  konuDurumu,
  konusuzYaz,
  IZIN_HEPSI,
  izinBekliyor,
  izinCevapla,
  izinEksik,
  izinGerekir,
  izinSorulur,
  izlemeEksik,
  kur,
  onayKaydiEksik,
  juriDurumu,
  sayilmayan,
  simdiki,
  sureSoruldu,
  sureSorulduYaz,
  yolSeridi,
  veriKaynaklari,
  type Asama,
  type AsamaId,
  type Yolculuk,
} from '../_cekirdek/yolculuk.ts';
import { bekleyenler, doluSatirlar, type Kimden } from '../_cekirdek/duzeltme.ts';
import { bagi, tarayiciDeposu, yerelKopya, type Bag, type Belge, type Icerik } from '../_cekirdek/hesap.ts';
import { Ayrilanlar } from '../_editor/Ayrilanlar.tsx';
import type { Ayrilan } from '../_editor/depo.ts';
import { yedekIndir } from '../_editor/Koruma.tsx';
import {
  acikIsleri,
  doldur,
  ilkCumle,
  isleri,
  kurumSonucu,
  maddeli,
  metin,
  sonGun,
  teslimHesaplanir,
  teslimSonGun,
  sureMetni,
} from './asama-metni.ts';
import {
  Alanlar,
  AsamaKazu,
  Dayanak,
  IsListesi,
  isNo,
  IzinUyarisi,
  Kapali,
  Tarih,
  VeriKaynagi,
  type Guncelle,
} from './AsamaParcalari.tsx';
import { Beyan } from './Beyan.tsx';
import { DisiplinSec, DisiplinSorulari } from './Disiplin.tsx';
import { DuzeltmeListesi, duzeltmeSayaci, useDuzeltmeler, type YazmaIstegi } from './DuzeltmeListesi.tsx';
import { HesapCubugu, useHesap } from './Hesap.tsx';
import { KazuYuzu } from './KazuYuzu.tsx';
import type { Kur as KurBileseni, KurCevabi } from './Kur.tsx';
import { KurumSaglayici, useKurum } from './KurumBaglami.tsx';
import { GecenSure, SureIsi, YariyilSorusu } from './KararKartlari.tsx';
import { AsamaninKurallari, HerYariyilKarti, KurumKarti, KurumSayfasi } from './KurumKurallari.tsx';
import { KuralIsi } from './Kural.tsx';
import { OradaAc } from './OradaAc.tsx';
import { atlananCevap } from '../_cekirdek/yorum.ts';
import { SorulacakListe, type Sorulacak } from './SorulacakListe.tsx';
import { Esleme, eslemeMetni } from './Esleme.tsx';
import { SoruDegisti } from './SoruDegisti.tsx';
import { arastirmaSorusu, WordIndir } from './WordIndir.tsx';
import {
  DonemKarti,
  Kart,
  EnstituKarti,
  enstituNo,
  EnstituOzeti,
  GeriDonusTeklifi,
  MebIzni,
  NitelikSec,
  OneriKarari,
  Sonuclar,
} from './YolKartlari.tsx';
import {
  KonuBul,
  konuKaydiVar,
  MASA,
  soruBasligi,
  UstSatir,
  YeterlikTarihi,
  YolSorusu,
  type Yollar,
} from './YolSorusu.tsx';
import { YolYedegi } from './YolYedegi.tsx';
import { YontemSec, YontemSorulari } from './Yontem.tsx';
import { Kolaj, type KolajAdi } from '../../_kolaj/Kolaj.tsx';
import { kutu } from './taslak.ts';
import { BASLIK } from './yol-sabitleri.ts';
import { YOL_ANAHTARI } from './yol-anahtari.ts';
import { useGorunum } from './yol-gorunumu.ts';
import { yolAyir, yolKopyalari, yolKopyasiniSil } from './yol-kopyalari.ts';
import { kurSil } from './kur-kaydi.ts';
import type { KurVerisi } from './kur-verisi.ts';

const Y = tr.yol;
/** Whose requests a stage brings. */
const KIMDEN_GELIR: Partial<Record<AsamaId, Kimden>> = {
  izleme: 'komite',
  yazim: 'danisman',
  sonrasi: 'juri',
};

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

/** Said while the entry still holds them: the next save writes only the answers that were read. */
const atlananMetni = (kayit: unknown): string | null => {
  const n = atlananCevap((kayit as { yorumlar?: unknown } | null)?.yorumlar);
  return n ? doldur(tr.sor.atlanan, { n }) : null;
};

/** Yol.tsx puts it around the journey. */
export { YorumAyari } from './yorum-acik.tsx';

type TeklifBileseni = ComponentType<{ y: Yolculuk; guncelle: Guncelle; odak: string }>;

/**
 * The journey itself, from what this browser holds or from the answers just given (`kurulum`). It is loaded by Yol.tsx,
 * which has made sure that one of the two is there.
 */
export function YolHaritasi({
  Kur,
  hesapAcik,
  veri,
  kurulum,
  ilkBildirim = null,
  yedekSozu = null,
  Teklif = null,
}: {
  /** The setup form, given by Yol.tsx: imported here too it becomes a request of its own on the first load. */
  Kur: typeof KurBileseni;
  hesapAcik: boolean;
  veri: KurVerisi;
  kurulum: KurCevabi | null;
  ilkBildirim?: string | null;
  /** What was said while a backup was opened over the form. */
  yedekSozu?: string | null;
  /** The offer of a candidate from /kazu/konu, where candidates are stored (Yol.tsx). */
  Teklif?: TeklifBileseni | null;
}) {
  const [yerel, setYerel] = useState(() => yerelKopya(YOL_ANAHTARI));
  const [y, setY] = useState<Yolculuk>(
    () =>
      (kurulum ? null : coz(JSON.stringify(yerel.oku()))) ??
      kur(null, kurulum?.duzey ?? 'yl', kurulum?.yariyil ?? 1, kurulum?.bitenler ?? [], kurulum ?? {}),
  );
  const gorunum = useGorunum<YazmaIstegi>(!!kurulum);
  const kuruyor = gorunum.g.t === 'program';
  /** The setup form is answered, or the journey under it is another one now. */
  const formuKapat = () => kuruyor && gorunum.git({ t: 'harita' }, {}, true);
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
  // Not read for a new journey: `oku` takes what is stored as seen, and another tab may just have written there.
  const [bildirim, setBildirim] = useState(() => ilkBildirim ?? (kurulum ? null : atlananMetni(yerel.oku())));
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
    // There is a road map, so answers of a setup that was left half way have nothing to wait for.
    if (!kurulum) return kurSil();
    const oldu = sakla(son.current);
    setKayitHatasi(!oldu && !yerel.eski);
    if (oldu) kurSil();
  }, [kurulum, yerel]);
  const [kurNo, setKurNo] = useState(0);
  /** The question the change of the programme opens on, when a button of the map named one. */
  const [kurAdimi, setKurAdimi] = useState<'sayilmayan' | undefined>();
  useEffect(() => {
    if (!kuruyor) setKurAdimi(undefined);
  }, [kuruyor]);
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
  // A new view starts at its top, and its heading takes the focus with it.
  useEffect(() => {
    const e = gorunum.gecis ? document.getElementById(gorunum.hedef ?? BASLIK) : null;
    if (!e) return;
    e.closest('.kazu')?.scrollTo(0, 0);
    e.focus({ preventScroll: true });
    if (gorunum.hedef) e.scrollIntoView({ block: 'center' });
  }, [gorunum.gecis]);
  // The form was just sent from the page's own address.
  useEffect(() => {
    if (kurulum && location.hash) history.replaceState(null, '', location.pathname + location.search);
  }, [kurulum]);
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
    formuKapat();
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
    formuKapat();
    setSurum((n) => n + 1);
    setGeride(null);
    setKayitHatasi(false);
    setBildirim(atlananMetni(kopya.oku()));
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
          {/* Until the student goes anywhere: it asks for the university, which is chosen on another view. */}
          {gorunum.gecis ? null : yedekSozu}
        </p>
        {kuruyor ? (
          <>
            <UstSatir git={gorunum.git} />
            <Kur
              key={kurNo}
              baslikNo={BASLIK}
              veri={veri}
              basla={kurAdimi}
              ilk={{
                duzey: y.duzey,
                yariyil: y.yariyil,
                sayilmayan: sayilmayan(y),
                disiplin: disiplini(y),
                bitenler: Object.keys(y.tamam) as AsamaId[],
                soruldu: !!y.durumSoruldu,
                konusuz: konuDurumu(y),
              }}
              onKur={(c) => {
                guncelle(kur(son.current, c.duzey, c.yariyil, c.bitenler, c));
                formuKapat();
              }}
            />
          </>
        ) : (
          <div className="yol-dar">
            <KurumSaglayici secerken={gorunum.g.t === 'kurallar'}>
              <Harita
                key={surum}
                y={y}
                veri={veri}
                guncelle={guncelle}
                gorunum={gorunum}
                Teklif={Teklif}
                onSayilmayan={() => {
                  setKurAdimi('sayilmayan');
                  gorunum.git({ t: 'program' });
                }}
              />
            </KurumSaglayici>
            {gorunum.g.t === 'harita' ? (
              <Kapali baslik={Y.soru.arac}>
                <YolYedegi
                  hesapta={hesap.durum?.t === 'kaydedildi'}
                  yolculuk={() => son.current}
                  onAcildi={() => {
                    // The page may hold more than what could be stored, and only what was stored is kept apart by now.
                    if (!kayitHatasi) return yenidenAc();
                    void ekraniAyir('degistirildi').then((oldu) => (oldu ? yenidenAc() : geriKaldi()));
                  }}
                />
              </Kapali>
            ) : null}
            {geride ? null : <HesapCubugu tur="yolculuk" durum={hesap.durum} islem={hesap.islem} />}
            <Ayrilanlar
              liste={kopyalar}
              adsiz={Y.sekme.adsiz}
              onAc={(a) => void kopyayiAc(a)}
              onSil={(a) => {
                if (window.confirm(Y.sekme.silOnay)) void yolKopyasiniSil(a.no).then(kopyalariOku);
              }}
            />
          </div>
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

/** One view at a time: the next job with the rest closed under it, a question, a whole stage, or the corrections. */
function Harita({
  y,
  veri,
  guncelle,
  gorunum: { g, git, mesaj, yaz },
  Teklif,
  onSayilmayan,
}: {
  y: Yolculuk;
  veri: KurVerisi;
  onSayilmayan: () => void;
  guncelle: Guncelle;
  gorunum: ReturnType<typeof useGorunum<YazmaIstegi>>;
  Teklif: TeklifBileseni | null;
}) {
  const liste = gorunenAsamalar(y);
  const simdi = simdiki(y);
  const duzeltme = useDuzeltmeler();
  const { bilgi } = useKurum();
  const [enstituAcik, setEnstituAcik] = useState(false);
  const [donemAcik, setDonemAcik] = useState(false);
  const [sorAcik, setSorAcik] = useState(false);
  const a = g.t === 'soru' || g.t === 'liste' ? liste.find((x) => x.id === g.asama) : undefined;
  const kimden = KIMDEN_GELIR[(a ?? simdi)?.id ?? 'sonrasi'] ?? 'danisman';
  const duzeltmeOlur = duzeltmeGelir(y) || doluSatirlar(duzeltme.satirlar).length > 0;
  const yollar: Yollar = {
    git,
    duzeltmeOlur,
    duzeltmeye: (yeni) => git({ t: 'duzeltme' }, yeni ? { yaz: { kimden } } : {}),
    enstituye: () => {
      setEnstituAcik(true);
      const ilk = ENSTITU_KURALLARI.find((k) => !enstituKurali(y, k)) ?? ENSTITU_KURALLARI[0];
      git({ t: 'harita' }, { hedef: enstituNo(ilk) });
    },
  };
  const { duzeltmeye } = yollar;
  if (g.t === 'duzeltme')
    return (
      <>
        <UstSatir git={git} />
        <h2 id={BASLIK} tabIndex={-1}>
          {tr.duzeltme.baslik}
        </h2>
        <p className="kazu-soluk yol-sayac">{duzeltmeSayaci(duzeltme)}</p>
        <DuzeltmeListesi yaz={yaz ?? null} kimden={kimden} />
      </>
    );
  if (g.t === 'kurallar')
    return (
      <>
        <UstSatir git={git} />
        <KurumSayfasi y={y} veri={veri} onOgrendim={yollar.enstituye} />
      </>
    );
  if (a && g.t === 'soru') {
    const soru = sorular(a.id, y).find((s) => s.id === g.soru) ?? siradakiEkran(a.id, y);
    return (
      <YolSorusu
        key={`${a.id}/${soru.id}`}
        a={a}
        soru={soru}
        y={y}
        guncelle={guncelle}
        mesaj={mesaj}
        {...yollar}
      />
    );
  }
  if (a)
    return (
      <>
        <UstSatir {...yollar} />
        <AsamaAyrinti
          key={a.id}
          a={a}
          y={y}
          guncelle={guncelle}
          onKarar={() => git({ t: 'soru', asama: 'sonrasi', soru: 'karar' })}
          onSonraki={(yeni) => {
            const sonraki = simdiki(yeni);
            // With nothing left, the first screen says that the way is finished.
            git(sonraki ? { t: 'liste', asama: sonraki.id } : { t: 'harita' });
          }}
          onAsama={(id) => git({ t: 'liste', asama: id })}
          onDuzeltme={() => duzeltmeye(true)}
          onEnstitu={yollar.enstituye}
          onBekle={() => git({ t: 'harita' }, { mesaj: Y.izin.bekliyorMesaj })}
          onTekTek={() => git({ t: 'soru', asama: a.id, soru: siradakiEkran(a.id, y).id })}
        />
      </>
    );

  const sec = (id: AsamaId) => git({ t: 'soru', asama: id, soru: siradakiEkran(id, y).id });
  const bekleyen = bekleyenler(duzeltme.satirlar).length;
  const alan = disiplini(y);
  const biten = liste.filter((x) => asamaBitti(y, x.id)).length;
  // The questions of the stages, then the corrections the student wants to ask about: the same list everywhere.
  const sorulacak: Sorulacak[] = [
    ...danismanaSorulacak(y).map(({ asama, ekran }) => ({
      no: `${asama}/${ekran.id}`,
      nereden: metin(asama, y).ad,
      soru: soruBasligi(ekran),
      onAc: () => git({ t: 'soru', asama, soru: ekran.id }),
      onCikar: () => guncelle((s) => danismanaSor(s, asama, ekran.id, false)),
    })),
    ...doluSatirlar(duzeltme.satirlar)
      .filter((s) => s.durum === 'soracagim')
      .map((s) => ({
        no: s.id,
        nereden: Y.soru.sorulacaklar.duzeltme,
        soru: [s.yer, s.istek, s.yanit]
          .map((x) => x.trim())
          .filter(Boolean)
          .join('\n'),
        onAc: () => duzeltmeye(false),
      })),
  ];
  // The list of the stages is closed, so a limit that has passed is said here.
  const sureler = liste.flatMap((x) => {
    const s = sureMetni(x, y, bilgi);
    return s && (s.gecti || x.id === simdi?.id) ? [{ id: x.id, ...s }] : [];
  });
  const juri = juriDurumu(y);
  /** The corrected thesis has a last day of its own; beside it the far end of the programme would be a second one. */
  const duzeltmede = juri === 'duzeltme';
  const kararSon = duzeltmede
    ? sonGun('duzeltme', y.duzeltmeTarihi, y.duzey, bilgi)
    : simdi
      ? teslimSonGun(y, bilgi)
      : null;
  /** Accepted, and the day the time for the copies runs from was never written: said until it is. */
  const savunmaGunuYok = !!simdi && ciltBekler(y) && !savunmaTarihi(y) && teslimHesaplanir(y, bilgi);
  const gecenIs: GecenIs = duzeltmede ? 'duzeltme' : 'teslim';
  const gecenGun = kararSon?.gecti ? kararSon.tarih : null;
  const gecen = !!gecenGun && !gecenSoruldu(y, gecenIs, gecenGun);
  const savunma = liste.find((x) => x.id === 'savunma');
  const azami = savunma && sureMetni(savunma, y, bilgi);
  const azamiDoluyor = azami?.tur === 'bu' || azami?.tur === 'gecti';
  const sureIsi = azamiDoluyor && !duzeltmede && juri !== 'ret' && !sureSoruldu(y);
  const sureSatirlari =
    juri === 'ret' ? [] : duzeltmede || sureIsi ? sureler.filter((s) => s.id !== 'savunma') : sureler;
  const is = simdi ? siradakiEkran(simdi.id, y) : null;
  // Two failed reports in a row end the doctorate (21/4), so a report that is still open is said outside its closed card.
  const izlemeAcik =
    juri !== 'ret' && donemIsleri(y).includes('izleme') && !y.isler[donemAnahtari(y, 'izleme')];
  /** The writing is done at the desk, so its stage leads there first. */
  const masada = simdi?.id === 'yazim';
  /** Nothing of the stage can be answered before the meeting. */
  const gorusme = !!simdi && gorusmeSirasi(simdi.id, y);
  /** Finished in an earlier version, or waited for: the permission is said on the first screen until it has come. */
  const izinAcik = juri !== 'ret' && (izinSorulur(y) || (izinBekliyor(y) && !y.tamam.teslim));
  /** The first job of a student without a topic is to find one; the advisor is met with what comes out of it. */
  const konuBul = konuBulunur(y);
  const kim = simdi && is ? kimGerekir(simdi.id, is, y) : 'siz';
  const beklerken = simdi && is && kim !== 'siz' ? beklerkenYap(y, simdi.id, is.id) : null;
  const plan = masada ? beklerkenPlan(y) : null;
  const karara = () => git({ t: 'soru', asama: 'sonrasi', soru: 'karar' });
  const kararBekler = simdi?.id === 'sonrasi' && (juri === 'yok' || juri === 'yeniden');
  const gectiyseEvet = () => {
    if (duzeltmede) {
      guncelle(yenidenSavundu);
      return karara();
    }
    guncelle((s) => isIsaretle(s, 'sonrasi', '2', true));
    document.getElementById(BASLIK)?.focus();
  };
  /** The ordinary job as one line, under the question about the duration. */
  const siradaki = bekleyen ? (
    <button type="button" className="kazu-metin-dugme" onClick={() => duzeltmeye(false)}>
      {Y.bekleyenAc}
    </button>
  ) : konuBul ? (
    <Link href="/kazu/konu">{Y.konuAra.baslik}</Link>
  ) : masada ? (
    <Link href={MASA}>{Y.soru.yaz}</Link>
  ) : simdi && is ? (
    <button type="button" className="kazu-metin-dugme" onClick={() => sec(simdi.id)}>
      {soruBasligi(is)}
    </button>
  ) : null;
  /** A day that is behind comes before everything else on the card. */
  const gecti = !!kararSon?.gecti;
  const yariyilSorusu = (
    <YariyilSorusu
      y={y}
      guncelle={guncelle}
      onBaska={() => git({ t: 'program' })}
      onCevap={(m) => git({ t: 'harita' }, { mesaj: m })}
    />
  );
  return (
    <>
      <p role="status" className="yol-bildirim">
        {mesaj}
      </p>
      <section className="kazu-yol__simdi" aria-labelledby={BASLIK}>
        <KazuYuzu className="kazu-yuz kazu-yuz--buyuk" />
        <h2 id={BASLIK} tabIndex={-1}>
          {Y.simdi}
        </h2>
        {gecti ? null : yariyilSorusu}
        {kararSon && !gecen ? <p className="yol-son-gun">{kararSon.metin}</p> : null}
        {savunmaGunuYok ? (
          <p className="yol-son-gun">
            {Y.juri.savunmaTarihYok}{' '}
            <button type="button" className="kazu-metin-dugme" onClick={karara}>
              {Y.juri.savunmaTarihYaz}
            </button>
          </p>
        ) : null}
        {duzeltmede && azamiDoluyor ? <p className="kazu-sure kazu-sure--gecti">{Y.juri.sureDe}</p> : null}
        {juri === 'ret' ? (
          <>
            <p id="kazu-siradaki" className="kazu-yol__buyuk">
              {Y.juri.ret.kart}
            </p>
            <p>{Y.juri.ret.kartNe}</p>
            <button
              type="button"
              className="kazu-birincil yol-ise-git"
              aria-describedby="kazu-siradaki"
              onClick={karara}
            >
              {Y.juri.ret.git}
            </button>
          </>
        ) : gecen && kararSon ? (
          <GecenSure
            key={gecenGun}
            is={gecenIs}
            y={y}
            sure={kararSon.metin}
            bas={duzeltmede ? y.duzeltmeTarihi : savunmaTarihi(y)}
            onEvet={gectiyseEvet}
            onSordum={() => {
              guncelle((s) => gecenSorulduYaz(s, gecenIs, gecenGun));
              document.getElementById(BASLIK)?.focus();
            }}
            siradaki={duzeltmede ? siradaki : null}
          />
        ) : sureIsi ? (
          <SureIsi
            y={y}
            gecti={azami.gecti}
            sure={azami.metin}
            onSayilmayan={onSayilmayan}
            onSordum={() => {
              guncelle(sureSorulduYaz);
              document.getElementById(BASLIK)?.focus();
            }}
            siradaki={siradaki}
          />
        ) : bekleyen ? (
          <>
            <p className="kazu-yol__buyuk">{Y.soru.duzeltmeIs}</p>
            <p id="kazu-siradaki">{doldur(Y.bekleyen, { n: bekleyen })}</p>
            <button
              type="button"
              className="kazu-birincil yol-ise-git"
              aria-describedby="kazu-siradaki"
              onClick={() => duzeltmeye(false)}
            >
              {Y.bekleyenAc}
            </button>
            {simdi ? (
              <p>
                {Y.soru.yoldakiIs}{' '}
                <button type="button" className="kazu-metin-dugme" onClick={() => sec(simdi.id)}>
                  {metin(simdi.id, y).ad}
                </button>
              </p>
            ) : null}
          </>
        ) : simdi && konuBul ? (
          <>
            <p className="kazu-soluk">{metin(simdi.id, y).ad}</p>
            <p id="kazu-siradaki" className="kazu-yol__buyuk">
              {Y.konuAra.baslik}
            </p>
            <p>{Y.konuAra.ne}</p>
            <Link href="/kazu/konu" className="kazu-birincil yol-ise-git" aria-describedby="kazu-siradaki">
              {konuKaydiVar() ? Y.konuAra.don : Y.konuAra.git}
            </Link>
            {is && simdi.id === 'danisman' ? (
              <p className="yol-kim">
                {Y.konuAra.danisman}{' '}
                <button
                  type="button"
                  className="kazu-metin-dugme"
                  onClick={() => git({ t: 'soru', asama: 'danisman', soru: is.id })}
                >
                  {soruBasligi(is)}
                </button>
              </p>
            ) : null}
          </>
        ) : kararBekler ? (
          <>
            <p id="kazu-siradaki" className="kazu-yol__buyuk">
              {juri === 'yeniden' ? Y.juri.yeniden : Y.juri.bekliyor}
            </p>
            <p>{Y.juri.bekliyorNe}</p>
            <button
              type="button"
              className="kazu-birincil yol-ise-git"
              aria-describedby="kazu-siradaki"
              onClick={karara}
            >
              {Y.juri.yaz}
            </button>
          </>
        ) : simdi && is ? (
          <>
            <p className="kazu-soluk">{metin(simdi.id, y).ad}</p>
            <p id="kazu-siradaki" className="kazu-yol__buyuk">
              {gorusme
                ? doldur(Y.soru.gorusme, { n: sorulacak.length })
                : masada
                  ? izinAcik
                    ? Y.izin.beklerkenIs
                    : Y.soru.yaz
                  : soruBasligi(is)}
            </p>
            {gorusme ? (
              <button
                type="button"
                className="kazu-birincil yol-ise-git"
                aria-describedby="kazu-siradaki"
                onClick={() => {
                  setSorAcik(true);
                  git({ t: 'harita' }, { hedef: SOR_KARTI });
                }}
              >
                {Y.soru.gorusmeAc}
              </button>
            ) : masada ? (
              <Link href={MASA} className="kazu-birincil yol-ise-git" aria-describedby="kazu-siradaki">
                {Y.masayaGit}
              </Link>
            ) : (
              <button
                type="button"
                className="kazu-birincil yol-ise-git"
                aria-describedby="kazu-siradaki"
                onClick={() => sec(simdi.id)}
              >
                {Y.iseGit}
              </button>
            )}
            {plan ? (
              <p className="yol-kim">
                {Y.soru.beklerkenPlan}{' '}
                <button
                  type="button"
                  className="kazu-metin-dugme"
                  onClick={() => git({ t: 'soru', asama: 'veri', soru: plan.id })}
                >
                  {Y.soru.beklerkenPlanAd}
                </button>
              </p>
            ) : null}
            {gorusme || masada || kim === 'siz' ? null : (
              <p className="yol-kim">
                {Y.kim[kim]}
                {beklerken ? (
                  <>
                    {' '}
                    {Y.kim.beklerken}{' '}
                    <button
                      type="button"
                      className="kazu-metin-dugme"
                      onClick={() => git({ t: 'soru', asama: beklerken.asama, soru: beklerken.ekran.id })}
                    >
                      {soruBasligi(beklerken.ekran)}
                    </button>
                  </>
                ) : null}
              </p>
            )}
          </>
        ) : (
          <p className="kazu-yol__buyuk">{Y.bitti}</p>
        )}
        {izinAcik ? (
          <IzinDurumu
            y={y}
            onCevap={(geldi) => {
              guncelle((s) => izinCevapla(s, geldi));
              // The question goes away with the button that answered it.
              document.getElementById(BASLIK)?.focus();
            }}
            onIzinler={() => git({ t: 'soru', asama: 'izinler', soru: 'onay' })}
          />
        ) : null}
        {sureSatirlari.map((s) => (
          <p key={s.id} className={s.gecti ? 'kazu-sure kazu-sure--gecti' : 'kazu-sure'}>
            {s.id === simdi?.id && !konuBul ? null : `${metin(s.id, y).ad}: `}
            {s.metin}
          </p>
        ))}
        {izlemeAcik ? (
          <p>
            {Y.soru.izlemeAcik}{' '}
            <button type="button" className="kazu-metin-dugme" onClick={() => sec('izleme')}>
              {Y.izlemeUyari.git}
            </button>
          </p>
        ) : null}
        <p className="yol-yollar">
          {masada && !bekleyen ? (
            <button type="button" className="kazu-metin-dugme" onClick={() => sec('yazim')}>
              {Y.soru.yazSorular}
            </button>
          ) : null}
          {konuBul && !bekleyen ? (
            <button
              type="button"
              className="kazu-metin-dugme"
              onClick={() => {
                guncelle((s) => konusuzYaz(s, false));
                document.getElementById(BASLIK)?.focus();
              }}
            >
              {Y.konuAra.belli}
            </button>
          ) : null}
          {gecenGun && !gecen ? (
            <button type="button" className="kazu-metin-dugme" onClick={gectiyseEvet}>
              {Y.gecen[gecenIs].evet}
            </button>
          ) : null}
          {duzeltmeOlur ? (
            <button type="button" className="kazu-metin-dugme" onClick={() => duzeltmeye(true)}>
              {Y.soru.duzeltmeAldim}
            </button>
          ) : null}
          {!bekleyen && doluSatirlar(duzeltme.satirlar).length ? (
            <button type="button" className="kazu-metin-dugme" onClick={() => duzeltmeye(false)}>
              {tr.duzeltme.ac}
            </button>
          ) : null}
        </p>
        {gecti ? yariyilSorusu : null}
      </section>
      {juri === 'ret' ? null : <Serit y={y} />}
      <KurumKarti y={y} simdi={simdi?.id ?? null} git={git} />
      <SoruDegisti y={y} guncelle={guncelle} git={git} odak={BASLIK} />
      {Teklif ? <Teklif y={y} guncelle={guncelle} odak={BASLIK} /> : null}
      {y.durumSoruldu ? null : (
        <div className="yol-durum">
          <p>{Y.durumYok}</p>
          <button type="button" className="kazu-ikincil" onClick={() => git({ t: 'program' })}>
            {Y.durumIsaretle}
          </button>
        </div>
      )}
      <div className="yol-kartlar">
        <Kapali
          baslik={Y.soru.asamalar.baslik}
          {...(juri === 'ret' ? {} : { sayac: doldur(Y.soru.asamalar.sayac, { n: biten, t: liste.length }) })}
        >
          <nav aria-label={Y.asamalar}>
            <ol className="kazu-asamalar">
              {liste.map((x, i) => {
                const s = sureMetni(x, y, bilgi);
                return (
                  <li key={x.id}>
                    <button
                      type="button"
                      className={asamaBitti(y, x.id) ? 'tamam' : ''}
                      aria-current={simdi?.id === x.id ? 'step' : undefined}
                      onClick={() => sec(x.id)}
                    >
                      <span className="kazu-no">{i + 1}</span>
                      <span>
                        {metin(x.id, y).ad}
                        {asamaBitti(y, x.id) ? <span className="kazu-gizli">, {Y.tamam}</span> : null}
                        {x.id === 'yazim' ? <small className="kazu-sure">{Y.soru.masada}</small> : null}
                        {s ? (
                          <small className={s.gecti ? 'kazu-sure kazu-sure--gecti' : 'kazu-sure'}>
                            {s.metin}
                          </small>
                        ) : null}
                        {x.id === 'izinler' && izinEksik(y) ? (
                          <small className="yol-uyari">{Y.izin.bekleniyor}</small>
                        ) : x.id === 'izinler' && onayKaydiEksik(y) ? (
                          <small className="yol-uyari">{Y.izin.eksikKisa}</small>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
          <p className="kazu-soluk">
            {[Y.duzey[y.duzey], `${y.yariyil}. yarıyıl`, ...(alan ? [tr.disiplin.ad[alan]] : [])].join(', ')}{' '}
            <button type="button" className="kazu-metin-dugme" onClick={() => git({ t: 'program' })}>
              {Y.degistir}
            </button>
          </p>
          <p className="kazu-soluk">{Y.sinir}</p>
        </Kapali>
        {sorulacak.length ? (
          <div id={SOR_KARTI} tabIndex={-1}>
            <Kart
              baslik={Y.soru.sorulacaklar.baslik}
              sayac={String(sorulacak.length)}
              acik={sorAcik}
              onAcik={setSorAcik}
            >
              <SorulacakListe liste={sorulacak} odak={BASLIK} />
            </Kart>
          </div>
        ) : null}
        {juri === 'ret' ? null : (
          <>
            <DonemKarti
              y={y}
              guncelle={guncelle}
              onIzleme={() => sec('izleme')}
              onDuzeltme={() => duzeltmeye(false)}
              acik={donemAcik}
              onAcik={setDonemAcik}
            />
            <HerYariyilKarti y={y} />
          </>
        )}
        <EnstituKarti y={y} guncelle={guncelle} acik={enstituAcik} onAcik={setEnstituAcik} />
      </div>
      <KuralIsi />
    </>
  );
}

const SOR_KARTI = 'kazu-sorulacaklar';

/** The whole way at a glance: how far, this stage and the next two. The list of all stages stands closed under it. */
function Serit({ y }: { y: Yolculuk }) {
  const { bilgi } = useKurum();
  const s = yolSeridi(y);
  // The limit of the whole programme, before it is the turn of the stage it belongs to. One that has passed is in the card.
  const son = gorunenAsamalar(y).find((a) => a.id === 'savunma');
  const sure =
    son && s && s.duraklar[0]?.id !== son.id && juriDurumu(y) !== 'duzeltme'
      ? sureMetni(son, y, bilgi)
      : null;
  return (
    <section className="yol-serit" aria-label={Y.serit.baslik}>
      {s ? (
        <>
          <p>
            <strong>{Y.serit.baslik}</strong>{' '}
            {doldur(s.biten ? Y.serit.yer : Y.serit.hicbiri, {
              n: s.biten,
              t: s.toplam,
              ek: (Y.serit.ek as Record<string, string>)[s.biten] ?? '',
            })}
          </p>
          <div className="yol-serit__cizgi" aria-hidden="true">
            {gorunenAsamalar(y).map((a) => (
              <span
                key={a.id}
                className={a.id === s.duraklar[0]?.id ? 'simdi' : asamaBitti(y, a.id) ? 'tamam' : ''}
              />
            ))}
          </div>
          <ol>
            {s.duraklar.map((a, i) => (
              <li key={a.id}>
                <span className="kazu-soluk">{i ? Y.serit.sonra : Y.serit.simdi}:</span> {metin(a.id, y).ad}
              </li>
            ))}
            {s.atlanan.length ? (
              <li>
                <span className="kazu-soluk">{Y.serit.atlanan}:</span>{' '}
                {s.atlanan.map((a) => metin(a.id, y).ad).join(', ')}
              </li>
            ) : null}
          </ol>
          {son && sure && !sure.gecti ? (
            <p className="kazu-sure">
              {metin(son.id, y).ad}: {sure.metin}
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

/** The permission is not here: asked once of a journey that says otherwise, then one line and the way to the mark. */
function IzinDurumu({
  y,
  onCevap,
  onIzinler,
}: {
  y: Yolculuk;
  onCevap: (geldi: boolean) => void;
  onIzinler: () => void;
}) {
  const T = Y.izin.sorulsun;
  if (!izinSorulur(y))
    return (
      <p className="yol-izin-kisa" role="note">
        <strong>{Y.izin.kisa}</strong>{' '}
        <button type="button" className="kazu-metin-dugme" onClick={onIzinler}>
          {Y.izin.geldi}
        </button>
      </p>
    );
  return (
    <div className="yol-uyari yol-acik-is" role="group" aria-labelledby="kazu-izin-sor">
      <p id="kazu-izin-sor">
        <strong>{T.baslik}</strong>
      </p>
      <p>{T.ne}</p>
      <p>{Y.izin.hangileri.giris}</p>
      <ul>
        {Object.values(Y.izin.hangileri.liste).map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <p>{Y.izin.kisa}</p>
      <p className="kazu-sor__eylem">
        <button type="button" className="kazu-ikincil" onClick={() => onCevap(true)}>
          {T.evet}
        </button>
        <button type="button" className="kazu-ikincil" onClick={() => onCevap(false)}>
          {T.hayir}
        </button>
      </p>
    </div>
  );
}

function AsamaAyrinti({
  a,
  y,
  guncelle,
  onSonraki,
  onKarar,
  onAsama,
  onDuzeltme,
  onEnstitu,
  onTekTek,
  onBekle,
}: {
  a: Asama;
  y: Yolculuk;
  guncelle: Guncelle;
  onSonraki: (y: Yolculuk) => void;
  /** To the question about the jury's decision, on which everything in the last stage rests. */
  onKarar: () => void;
  onAsama: (id: AsamaId) => void;
  onDuzeltme: () => void;
  onEnstitu: () => void;
  onTekTek: () => void;
  onBekle: () => void;
}) {
  const m = metin(a.id, y);
  const disiplin = disiplini(y);
  const yl = y.duzey === 'yl';
  const { bilgi } = useKurum();
  const s = sureMetni(a, y, bilgi);
  /** A permission is missing: the stage ends in waiting for it. */
  const bekler = a.id === 'izinler' && izinEksik(y);
  const acik = acikIsleri(a.id, y).filter(([n]) => !bekler || (n !== '5' && n !== IZIN_HEPSI));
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
    if (bitti) (bekler ? onBekle : onSonraki)(yeni);
  };
  // The permissions stage has jobs and fields only when a permission is certain. Without one, a student who makes the data
  // or takes an open set still has to ask, so the button stays; "only published" finishes the stage by itself.
  const isler = isleri(a.id, y);
  const juri = a.id === 'sonrasi' ? juriDurumu(y) : null;
  const isVar = a.id !== 'izinler' || izinGerekir(y);
  const kaynaklar = veriKaynaklari(y);
  const tamamlanir = juri
    ? juri === 'kabul'
    : isVar || (kaynaklar.length > 0 && !kaynaklar.includes('yayin'));
  const alanlar = isVar ? Object.entries(m.alan ?? {}) : [];
  return (
    <section className="kazu-yol__asama" aria-labelledby={BASLIK}>
      <Kolaj ad={kolajAdi(a.id)} className="kolaj kazu-asama__kolaj" boyut="9rem" />
      <h2 id={BASLIK} tabIndex={-1}>
        {m.ad}
      </h2>
      <p>
        <button type="button" className="kazu-metin-dugme" onClick={onTekTek}>
          {Y.soru.tekTek}
        </button>
      </p>
      <p>
        {maddeli(m.ne, y.duzey)} {Y.asamaSonu[a.id]}
      </p>
      {a.id === 'danisman' || a.id === 'konu' ? <KonuBul /> : null}
      {s ? <p className={s.gecti ? 'kazu-sure kazu-sure--gecti' : 'kazu-sure'}>{s.metin}</p> : null}
      <AsamaninKurallari a={a.id} y={y} />
      {!yl && (a.id === 'yeterlik' || a.id === 'oneri') ? <YeterlikTarihi y={y} guncelle={guncelle} /> : null}
      {yl && a.id === 'oneri' ? (
        <Tarih
          etiket={Y.tarih.kurumSon}
          deger={y.alanlar['oneri.sonTarih'] ?? ''}
          sonuc={kurumSonucu(y)}
          onDegis={(v) => guncelle((s) => alanYaz(s, 'oneri.sonTarih', v))}
        />
      ) : null}
      {!yl && a.id === 'oneri' ? <OneriKarari y={y} guncelle={guncelle} /> : null}
      {juri ? (
        <p>
          {Y.savunmaKarar.soru}:{' '}
          {juri === 'yok' || juri === 'yeniden' ? Y.savunmaKarar.yok : Y.savunmaKarar.secenek[juri]}{' '}
          <button type="button" className="kazu-ikincil" onClick={onKarar}>
            {Y.juri.yaz}
          </button>
        </p>
      ) : null}
      {a.id === 'oneri' ? (
        <GeriDonusTeklifi y={y} guncelle={guncelle} adi={(id) => metin(id, y).ad} onAcildi={onSonraki} />
      ) : null}
      {a.id === 'izinler' ? <VeriKaynagi y={y} guncelle={guncelle} onSonraki={() => onSonraki(y)} /> : null}
      {a.id === 'izinler' && izinGerekir(y) ? <MebIzni /> : null}
      <IzinUyarisi a={a.id} y={y} onIzinler={() => onAsama('izinler')} />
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
      {a.id === 'oneri' || a.id === 'veri' ? <YontemSec y={y} guncelle={guncelle} /> : null}
      {a.id === 'oneri' ? <YontemSorulari y={y} /> : null}
      <Sonuclar y={y} asama={a.id} />
      {isVar && isler.length ? (
        <>
          <h3>{Y.isler}</h3>
          <IsListesi a={a.id} isler={isler} y={y} guncelle={guncelle} />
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
        <Link href={MASA} className="kazu-ikincil kazu-yol__bag">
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
          <Alanlar a={a.id} alanlar={alanlar} y={y} guncelle={guncelle} />
          {a.id === 'oneri' ? <Esleme y={y} guncelle={guncelle} /> : null}
          <AsamaKazu a={a.id} y={y} guncelle={guncelle} />
          {a.id === 'izinler' ? null : (
            <WordIndir
              ad={m.ad}
              bas={a.id === 'oneri' ? arastirmaSorusu(y) : undefined}
              alanlar={[
                ...alanlar.map(([k, f]): [string, string] => [f.etiket, y.alanlar[`${a.id}.${k}`] ?? '']),
                ...(a.id === 'oneri' ? eslemeMetni(y) : []),
              ]}
            />
          )}
        </>
      ) : null}
      {a.id === 'teslim' ? (
        <Beyan bilgi={beyanBilgisi(y)} onDegis={(p) => guncelle((s) => beyanYaz(s, p))} />
      ) : null}
      <Dayanak a={a} y={y} />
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
              {bekler ? Y.izin.bekliyorum : Y.acikIs.gec}
            </button>
          </p>
        </div>
      ) : tamamlanir ? (
        <button type="button" className={y.tamam[a.id] ? 'kazu-ikincil' : 'kazu-birincil'} onClick={tamamla}>
          {y.tamam[a.id] ? Y.geriAl : bekler ? Y.izin.bekliyorum : Y.tamamla}
        </button>
      ) : null}
    </section>
  );
}

/** The permissions stage shares the sealed letter with the proposal, the data stage the picture of the courses. */
const kolajAdi = (id: AsamaId): KolajAdi =>
  id === 'izinler' ? 'asama-oneri' : id === 'veri' ? 'asama-dersler' : `asama-${id}`;
