'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  acikEkranlar,
  beklerkenYap,
  cevaplandi,
  danismanaSor,
  danismanaSorulacak,
  ekrandakiIsler,
  ekranKaydet,
  IZIN_SORULDU,
  kimGerekir,
  sorular,
  type Soru,
} from '../_cekirdek/yol-sorusu.ts';
import {
  alanYaz,
  asamaIsaretle,
  beyanBilgisi,
  beyanYaz,
  disiplini,
  duzeltmeyeBasla,
  geriDonus,
  juriDurumu,
  isAcik,
  izinEksik,
  izlemeEksik,
  oneriKarari,
  savunmaTarihi,
  veriKaynaklari,
  yayinaDayali,
  yontemi,
  type Asama,
  type AsamaId,
  type Yolculuk,
} from '../_cekirdek/yolculuk.ts';
import {
  doldur,
  kurumSonucu,
  maddeli,
  metin,
  sonGunMetni,
  sureMetni,
  teslimHesaplanir,
  teslimSonGun,
} from './asama-metni.ts';
import {
  Alanlar,
  AsamaKazu,
  Dayanak,
  IsListesi,
  IzinUyarisi,
  Kapali,
  kazuOkur,
  Tarih,
  VeriKaynagi,
  type Guncelle,
} from './AsamaParcalari.tsx';
import { Beyan } from './Beyan.tsx';
import { DisiplinSec, DisiplinSorulari } from './Disiplin.tsx';
import { kutu } from './taslak.ts';
import { Esleme, eslemeMetni } from './Esleme.tsx';
import { OradaAc } from './OradaAc.tsx';
import { SoruDegisti } from './SoruDegisti.tsx';
import { arastirmaSorusu, WordIndir } from './WordIndir.tsx';
import {
  DuzeltmeyeDonus,
  EnstituOzeti,
  GeriDonusTeklifi,
  KARAR_TARIHI,
  MebIzni,
  NitelikSec,
  OneriKarari,
  SavunmaKarari,
  Sonuclar,
} from './YolKartlari.tsx';
import { useKurum } from './KurumBaglami.tsx';
import { MasaIsareti, RetEkrani } from './KararKartlari.tsx';
import { AsamaninKurallari } from './KurumKurallari.tsx';
import { BASLIK, YONETMELIK } from './yol-sabitleri.ts';
import type { Gorunum, Yaninda } from './yol-gorunumu.ts';
import { useYorumAcik } from './yorum-acik.tsx';
import { YontemSec, YontemSorulari } from './Yontem.tsx';

const Y = tr.yol;
const S = Y.soru;
/** The saved draft opens at once; without one the start screen of the desk does. */
export const MASA = '/kazu#devam';

type EkranMetni = { soru: string; neden: string; bitis: string };
export const metni = (s: Soru): EkranMetni =>
  (S.ekran as Record<string, Record<string, EkranMetni>>)[s.metin]?.[s.id] ?? {
    soru: '',
    neden: '',
    bitis: '',
  };
export const soruBasligi = (s: Soru) => metni(s).soru;

export interface Yollar {
  git: (g: Gorunum, yaninda?: Pick<Yaninda<never>, 'mesaj' | 'hedef'>) => void;
  /** Opens the correction list; `yeni` on a line to write on. */
  duzeltmeye: (yeni: boolean) => void;
  enstituye: () => void;
  /** Somebody can have asked for a correction by now. */
  duzeltmeOlur: boolean;
}

/** Where the desk holds what the question asks for, with the job it would finish. */
const MASADAN: Readonly<Record<string, readonly ['iddia' | 'kontrol', string]>> = {
  'yazim/iddia': ['iddia', '1'],
  'teslim/kontrol': ['kontrol', '1'],
};

/** Over every view but the first: the way back, and the correction list, which no stage stands in the way of. */
export function UstSatir({
  git,
  duzeltmeye,
  duzeltmeOlur,
}: Pick<Yollar, 'git'> & Partial<Pick<Yollar, 'duzeltmeye' | 'duzeltmeOlur'>>) {
  return (
    <p className="yol-ust">
      <button type="button" className="kazu-metin-dugme" onClick={() => git({ t: 'harita' })}>
        {S.harita}
      </button>
      {duzeltmeye && duzeltmeOlur ? (
        <button type="button" className="kazu-metin-dugme" onClick={() => duzeltmeye(true)}>
          {S.duzeltmeAldim}
        </button>
      ) : null}
    </p>
  );
}

/** One question of a stage: the question, why it is asked, the field, and one way on. The rest is closed under it. */
export function YolSorusu({
  a,
  soru,
  y,
  guncelle,
  mesaj,
  ...yollar
}: {
  a: Asama;
  soru: Soru;
  y: Yolculuk;
  guncelle: Guncelle;
  /** What happened to the question before this one. */
  mesaj: string | undefined;
} & Yollar) {
  const { git } = yollar;
  const yorumAcik = useYorumAcik();
  const haritaya = (m?: string) => git({ t: 'harita' }, m ? { mesaj: m } : {});
  const liste = sorular(a.id, y);
  const i = liste.findIndex((s) => s.id === soru.id);
  const sonraki = liste[i + 1];
  const onceki = liste[i - 1];
  const m = metin(a.id, y);
  const t = metni(soru);
  const [kaynaksiz, setKaynaksiz] = useState(false);
  const [soruluyor, setSoruluyor] = useState(false);
  const araRef = useRef<HTMLDivElement>(null);
  const hepsiAcik = acikEkranlar(a.id, y);
  /** A permission is missing: the stage ends in waiting for it, and that question is no reason to ask about open ones. */
  const bekler = a.id === 'izinler' && izinEksik(y);
  const acik = bekler ? hepsiAcik.filter((s) => s.id !== 'onay') : hepsiAcik;
  const ara = soruluyor && acik.length > 0;
  useEffect(() => {
    if (ara) araRef.current?.focus();
  }, [ara]);

  const soruya = (s: Soru, m?: string) => git({ t: 'soru', asama: a.id, soru: s.id }, m ? { mesaj: m } : {});
  const bitir = () => {
    guncelle((s) => asamaIsaretle(s, a.id, true));
    haritaya(bekler ? Y.izin.bekliyorMesaj : doldur(S.bitti, { asama: m.ad }));
  };
  /** The last question ends the stage only for a thesis that was accepted. */
  const juri = a.id === 'sonrasi' ? juriDurumu(y) : null;
  const bitmez = !!juri && juri !== 'kabul';
  const karar = juri && soru.id === 'karar' ? juri : null;
  const [tarihsiz, setTarihsiz] = useState(false);
  const { bilgi } = useKurum();
  /** The day a last day is counted from; asked for only where one can be counted. */
  const tarihEksik =
    karar === 'duzeltme'
      ? !y.duzeltmeTarihi
      : karar === 'kabul' && !savunmaTarihi(y) && teslimHesaplanir(y, bilgi);
  const kaynakYok = a.id === 'izinler' && !veriKaynaklari(y).length;
  /** A box on this screen is not ticked: the button says that the job stays open, and so does the next screen. */
  const isKaldi = (s: Yolculuk) => soru.elle.some((n) => isAcik(a.id, n, s));
  const kaydet = () => {
    if (kaynakYok) return setKaynaksiz(true);
    if (karar === 'yok' || karar === 'yeniden') return haritaya(Y.juri.bekliyorMesaj);
    if (karar && tarihEksik) {
      setTarihsiz(true);
      return document.getElementById(KARAR_TARIHI)?.focus();
    }
    if (karar === 'duzeltme' && sonraki) {
      const acilir = !!geriDonus(y, 'sonrasi');
      guncelle(duzeltmeyeBasla);
      return soruya(sonraki, acilir ? Y.juri.acildi : undefined);
    }
    const yeni = ekranKaydet(y, a.id, soru);
    guncelle((s) => ekranKaydet(s, a.id, soru));
    if (sonraki)
      return soruya(
        sonraki,
        isKaldi(yeni) ? S.isKaldi : cevaplandi(a.id, soru, yeni) ? undefined : S.bosKaldi,
      );
    if (bitmez || (yeni.tamam[a.id] && !bekler)) return haritaya();
    if (acikEkranlar(a.id, yeni).some((s) => !bekler || s.id !== 'onay')) return setSoruluyor(true);
    bitir();
  };
  /** Without an advisor there is nobody to ask yet: the question is only passed. */
  const danismansiz = a.id === 'danisman';
  const gec = () => {
    if (!danismansiz) guncelle((s) => danismanaSor(s, a.id, soru.id, true));
    const bildirim = danismansiz ? S.bosKaldi : S.listede;
    if (sonraki) soruya(sonraki, bildirim);
    else haritaya(bildirim);
  };
  const bitenler = liste.length - hepsiAcik.length;
  const kim = kimGerekir(a.id, soru, y);
  /** The job under the heading asks the advisor and the institute in its own words. */
  const kendiSoyler = a.id === 'izinler' && soru.id === 'kurul';
  // The committee has decided: nothing is waited for.
  const kararli = a.id === 'oneri' && soru.id === 'ver' && !!oneriKarari(y);
  return (
    <>
      <UstSatir {...yollar} />
      <section className="kazu-yol__asama yol-soru" aria-labelledby={BASLIK}>
        <h2 id={BASLIK} tabIndex={-1}>
          <span className="yol-ilerleme">
            {doldur(kaynakYok ? S.ilerlemeKisa : S.ilerleme, { asama: m.ad, n: i + 1, t: liste.length })}
          </span>{' '}
          {t.soru}
        </h2>
        <p>
          {karar === 'ret' ? null : t.neden} {kararli || karar === 'ret' ? null : t.bitis}{' '}
          {kim === 'siz' || kararli || kendiSoyler || karar === 'ret' ? null : <strong>{Y.kim[kim]}</strong>}
        </p>
        <p role="status" className="yol-bildirim yol-kaldi">
          {mesaj}
        </p>
        {/* With the permission missing, the full warning already keeps the student from collecting. */}
        {(a.id === 'konu' && soru.id !== 'soru') || (a.id === 'veri' && !izinEksik(y)) ? (
          <SoruDegisti y={y} guncelle={guncelle} git={git} odak={BASLIK} kisa />
        ) : null}
        <Icerik a={a.id} soru={soru} y={y} guncelle={guncelle} {...yollar} />
        <div role="alert">
          {kaynaksiz && kaynakYok ? <p className="yol-secim__hata">{Y.izin.ilkIs}</p> : null}
          {tarihsiz && tarihEksik ? (
            <p className="yol-secim__hata">
              {karar === 'kabul' ? Y.juri.savunmaTarihGerek : Y.juri.tarihGerek}
            </p>
          ) : null}
        </div>
        {ara ? (
          <div
            ref={araRef}
            tabIndex={-1}
            className="yol-uyari yol-acik-is"
            role="group"
            aria-labelledby="kazu-acik-is"
          >
            <p id="kazu-acik-is">
              <strong>{doldur(S.acik.baslik, { n: acik.length, t: liste.length })}</strong>
            </p>
            <ul>
              {acik.map((s) => (
                <li key={s.id}>{soruBasligi(s)}</li>
              ))}
            </ul>
            <p>{S.acik.ne}</p>
            <p className="kazu-sor__eylem">
              <button
                type="button"
                className="kazu-birincil"
                onClick={() => {
                  setSoruluyor(false);
                  if (acik[0]) soruya(acik[0]);
                }}
              >
                {S.acik.don}
              </button>
              <button type="button" className="kazu-ikincil" onClick={bitir}>
                {bekler ? Y.izin.bekliyorum : S.acik.gec}
              </button>
            </p>
          </div>
        ) : (
          <button type="button" className="kazu-birincil yol-ileri" onClick={kaydet}>
            {kaynakYok
              ? S.kaydet
              : karar === 'yok' || karar === 'yeniden'
                ? Y.juri.sonra
                : sonraki
                  ? isKaldi(y)
                    ? S.kaydetAcik
                    : S.kaydet
                  : bekler
                    ? Y.izin.bekliyorum
                    : bitmez || y.tamam[a.id]
                      ? S.don
                      : S.bitir}
          </button>
        )}
        <p className="yol-yollar">
          {karar || cevaplandi(a.id, soru, y) ? null : (
            <button type="button" className="kazu-metin-dugme" onClick={gec}>
              {danismansiz ? S.gec : S.danisman}
            </button>
          )}
          {onceki ? (
            <button type="button" className="kazu-metin-dugme" onClick={() => soruya(onceki)}>
              {S.onceki}
            </button>
          ) : null}
        </p>
        <AsamaninKurallari
          key={juri ?? ''}
          a={a.id}
          y={y}
          soru={soru.id}
          onSoru={{
            ad: (id) => soruBasligi(liste.find((x) => x.id === id) ?? soru),
            git: (id) => git({ t: 'soru', asama: a.id, soru: id }),
          }}
        />
        <Takildim a={a.id} soru={soru} y={y} git={git} danismansiz={danismansiz} />
        <Kapali baslik={doldur(S.sorulari, { n: bitenler, t: liste.length })}>
          <ol className="yol-sorular">
            {liste.map((s) => (
              <li key={s.id} aria-current={s.id === soru.id ? 'step' : undefined}>
                <button type="button" className="kazu-metin-dugme" onClick={() => soruya(s)}>
                  {soruBasligi(s)}
                </button>
                <small className="kazu-soluk">
                  {cevaplandi(a.id, s, y)
                    ? S.durum.tamam
                    : danismanaSorulacak(y).some((x) => x.asama === a.id && x.ekran.id === s.id)
                      ? S.durum.sorulacak
                      : S.durum.acik}
                </small>
              </li>
            ))}
          </ol>
          <button type="button" className="kazu-ikincil" onClick={() => git({ t: 'liste', asama: a.id })}>
            {S.tumu}
          </button>
        </Kapali>
        <Kapali baslik={S.dayanak}>
          <AsamaNedeni a={a} y={y} />
        </Kapali>
        {kazuOkur(a.id) ? (
          <Kapali baslik={!yorumAcik ? tr.kural.sorularBaslik : y.yorumlar[a.id] ? S.kazuVar : S.kazu} tembel>
            <AsamaKazu a={a.id} y={y} guncelle={guncelle} />
          </Kapali>
        ) : null}
      </section>
    </>
  );
}

/** A way on without artificial intelligence and without waiting: what others do here, and another job meanwhile. */
function Takildim({
  a,
  soru,
  y,
  git,
  danismansiz,
}: { a: AsamaId; soru: Soru; y: Yolculuk; danismansiz: boolean } & Pick<Yollar, 'git'>) {
  const T = Y.takildim;
  const baska = beklerkenYap(y, a, soru.id);
  return (
    <Kapali baslik={T.baslik}>
      <ul className="yol-takildim">
        {Object.entries(T.asama[a]).map(([n, x]) => (
          <li key={n}>{x}</li>
        ))}
      </ul>
      <p>{danismansiz ? T.sorHoca : T.sor}</p>
      {baska ? (
        <p>
          {T.baska}{' '}
          <button
            type="button"
            className="kazu-metin-dugme"
            onClick={() => git({ t: 'soru', asama: baska.asama, soru: baska.ekran.id })}
          >
            {soruBasligi(baska.ekran)}
          </button>
        </p>
      ) : null}
    </Kapali>
  );
}

function AsamaNedeni({ a, y }: { a: Asama; y: Yolculuk }) {
  const { bilgi } = useKurum();
  const sure = sureMetni(a, y, bilgi);
  return (
    <>
      <p>{maddeli(metin(a.id, y).ne, y.duzey)}</p>
      <p>{Y.asamaSonu[a.id]}</p>
      {sure ? <p className={sure.gecti ? 'kazu-sure kazu-sure--gecti' : 'kazu-sure'}>{sure.metin}</p> : null}
      <Sonuclar y={y} asama={a.id} />
      <Dayanak a={a} y={y} />
      <p className="kazu-soluk">
        {Y.not}{' '}
        <a href={YONETMELIK} target="_blank" rel="noopener noreferrer">
          {Y.kaynak}
        </a>
      </p>
    </>
  );
}

/** What the question is answered with. */
function Icerik({
  a,
  soru,
  y,
  guncelle,
  git,
  duzeltmeye,
  enstituye,
}: { a: AsamaId; soru: Soru; y: Yolculuk; guncelle: Guncelle } & Yollar) {
  const m = metin(a, y);
  const yl = y.duzey === 'yl';
  const yer = `${a}/${soru.id}`;
  const masadan = MASADAN[yer];
  const disiplin = disiplini(y);
  const yontem = yontemi(y);
  const karar = yer === 'oneri/ver' && !yl ? oneriKarari(y) : null;
  const kaynaklar = veriKaynaklari(y);
  const alanlari = (l: readonly string[]) =>
    l.flatMap((k) => (m.alan?.[k] ? [[k, m.alan[k]] as [string, (typeof m.alan)[string]]] : []));
  const is = (n: string) => [n, n === IZIN_SORULDU ? S.izinSoruldu : (m.is[n] ?? '')] as const;
  const son = sorular(a, y).at(-1)?.id === soru.id;
  const { bilgi } = useKurum();
  const teslim = teslimSonGun(y, bilgi);
  const istegeYazili = soru.istege.some((k) => !!y.alanlar[`${a}.${k}`]?.trim());
  return (
    <>
      {/* In the permissions the choice of the source and the question about the approval say it; the questions between them
          are about the application. */}
      {a === 'izinler' && soru.id !== 'onay' ? null : (
        <IzinUyarisi
          a={a}
          y={y}
          kisa={a !== 'izinler'}
          onIzinler={() => git({ t: 'soru', asama: 'izinler', soru: 'onay' })}
        />
      )}
      {yer === 'danisman/ilgi' || yer === 'konu/gozlem' ? <KonuBul /> : null}
      {yer === 'izinler/kaynak' ? <VeriKaynagi y={y} guncelle={guncelle} soruda /> : null}
      {yer === 'oneri/yontem' ? <YontemSec y={y} guncelle={guncelle} /> : null}
      {yer === 'sonrasi/karar' ? <SavunmaKarari y={y} guncelle={guncelle} /> : null}
      {yer === 'sonrasi/karar' ? (
        <DuzeltmeyeDonus y={y} guncelle={guncelle} adi={(id) => metin(id, y).ad} />
      ) : null}
      {yer === 'sonrasi/karar' && juriDurumu(y) === 'ret' ? <RetEkrani y={y} /> : null}
      {yer === 'sonrasi/cilt' && teslim ? <p className="yol-son-gun">{teslim.metin}</p> : null}
      {masadan ? <MasaIsareti a={a} neye={masadan[0]} is={masadan[1]} y={y} guncelle={guncelle} /> : null}
      {yer === 'oneri/ver' && yl ? (
        <Tarih
          etiket={Y.tarih.kurumSon}
          deger={y.alanlar['oneri.sonTarih'] ?? ''}
          sonuc={kurumSonucu(y)}
          onDegis={(v) => guncelle((s) => alanYaz(s, 'oneri.sonTarih', v))}
        />
      ) : null}
      {yer === 'yeterlik/hazir' || (yer === 'oneri/ver' && !yl && !karar) ? (
        <YeterlikTarihi y={y} guncelle={guncelle} kisa={a === 'oneri'} />
      ) : null}
      {a === 'teslim' && izlemeEksik(y) && (soru.id === 'kontrol' || son) ? (
        <div className="yol-uyari" role="note">
          <p>{Y.izlemeUyari.metin}</p>
          <button
            type="button"
            className="kazu-metin-dugme"
            onClick={() => git({ t: 'soru', asama: 'izleme', soru: 'yapilan' })}
          >
            {Y.izlemeUyari.git}
          </button>
        </div>
      ) : null}
      {ekrandakiIsler(a, soru).map((n) => (
        <p key={n} className="kazu-soluk">
          {maddeli(m.is[n] ?? '', y.duzey)}
        </p>
      ))}
      <Alanlar a={a} alanlar={alanlari(soru.alanlar)} y={y} guncelle={guncelle} acikIpucu />
      {!soru.elle.length || (karar && geriDonus(y, 'oneri')) ? null : karar ? (
        // The committee has decided: what follows from it comes first, the jobs before it are closed. Going back starts them
        // anew, so they are not here while that is offered.
        <Kapali
          baslik={S.oneriIsleri}
          sayac={`${soru.elle.filter((n) => !isAcik(a, n, y)).length} / ${soru.elle.length}`}
        >
          <IsListesi a={a} isler={soru.elle.map(is)} y={y} guncelle={guncelle} />
        </Kapali>
      ) : (
        <IsListesi a={a} isler={soru.elle.map(is)} y={y} guncelle={guncelle} />
      )}
      {yer === 'konu/onay' && !yl ? <NitelikSec y={y} guncelle={guncelle} /> : null}
      {yer === 'veri/deneme' && kaynaklar.includes('insan') ? (
        <p className="kazu-soluk">{Y.veri.insan}</p>
      ) : null}
      {soru.git === 'masa' ? (
        <p>
          <Link href={MASA} className="kazu-ikincil kazu-yol__bag">
            {Y.masayaGit}
          </Link>
        </p>
      ) : soru.git === 'duzeltme' ? (
        <p>
          <button type="button" className="kazu-ikincil" onClick={() => duzeltmeye(true)}>
            {tr.duzeltme.ac}
          </button>
        </p>
      ) : null}
      {a === 'oneri' && son ? (
        <GeriDonusTeklifi
          y={y}
          guncelle={guncelle}
          adi={(id) => metin(id, y).ad}
          onAcildi={() => git({ t: 'harita' })}
        />
      ) : null}
      {son && !karar && m.alan && a !== 'izinler' && a !== 'sonrasi' && a !== 'danisman' && a !== 'konu' ? (
        <WordIndir
          ad={m.ad}
          bas={a === 'oneri' ? arastirmaSorusu(y) : undefined}
          alanlar={[
            ...Object.entries(m.alan).map(([k, f]): [string, string] => [
              f.etiket,
              y.alanlar[`${a}.${k}`] ?? '',
            ]),
            ...(a === 'oneri' ? eslemeMetni(y) : []),
          ]}
        />
      ) : null}

      {soru.istege.length ? (
        <Kapali
          baslik={
            S.istege[
              a === 'danisman'
                ? 'danisman/ozet'
                : a === 'konu'
                  ? 'konu/soru'
                  : yayinaDayali(y)
                    ? 'veriYayin/ulasilan'
                    : 'veri/ulasilan'
            ]
          }
          // Two more fields would make the screen of the data too long; closed, it says that something is inside.
          {...(!istegeYazili ? {} : a === 'konu' ? { acik: true } : { sayac: S.istegeYazili })}
        >
          <Alanlar a={a} alanlar={alanlari(soru.istege)} y={y} guncelle={guncelle} acikIpucu />
        </Kapali>
      ) : null}
      {yer === 'konu/soru' ? (
        <Kapali baslik={S.alan}>
          {disiplin ? (
            <DisiplinSorulari disiplin={disiplin} />
          ) : (
            <DisiplinSec deger={null} onDegis={(d) => guncelle((s) => alanYaz(s, 'kur.disiplin', d ?? ''))} />
          )}
        </Kapali>
      ) : null}
      {yer === 'konu/yakin' ? (
        <Kapali baslik={S.ara}>
          <OradaAc />
        </Kapali>
      ) : null}
      {yer === 'oneri/yontem' ? <Esleme y={y} guncelle={guncelle} /> : null}
      {yer === 'oneri/yontem' ? (
        <Kapali baslik={S.yontem}>
          <YontemSorulari y={y} />
        </Kapali>
      ) : null}
      {yer === 'veri/cozum' ? (
        <Kapali baslik={doldur(S.yontemSec, { ad: yontem ? Y.yontem.ad[yontem] : Y.yontem.yok })}>
          <YontemSec y={y} guncelle={guncelle} />
        </Kapali>
      ) : null}
      {yer === 'oneri/ver' && !yl ? (
        <Kapali baslik={Y.karar.baslik} acik={!!karar}>
          <OneriKarari y={y} guncelle={guncelle} basliksiz />
        </Kapali>
      ) : null}
      {yer === 'izinler/kurul' ? (
        <Kapali baslik={Y.izin.meb.baslik}>
          <MebIzni basliksiz />
        </Kapali>
      ) : null}
      {yer === 'teslim/bicim' ? (
        <Kapali baslik={Y.enstitu.baslik}>
          <EnstituOzeti y={y} onAc={enstituye} basliksiz />
        </Kapali>
      ) : null}
      {yer === 'teslim/beyan' ? (
        <Kapali baslik={S.beyan}>
          <Beyan bilgi={beyanBilgisi(y)} onDegis={(p) => guncelle((s) => beyanYaz(s, p))} />
        </Kapali>
      ) : null}
    </>
  );
}

/** Candidates for a topic are stored in this browser; only whether they are is looked at. */
export const konuKaydiVar = (): boolean => {
  try {
    return kutu()?.getItem('kazu.konu.v1') != null;
  } catch {
    return false;
  }
};

/** A student without a topic is led to the questions that find one. */
export function KonuBul() {
  // Rendered in the browser only (Yol.tsx), so the record may be looked for at once.
  const [kayitVar] = useState(konuKaydiVar);
  return (
    <p>
      <Link href="/kazu/konu" className="yol-konu-bul">
        {kayitVar ? S.konuBulVar : S.konuBul}
      </Link>
    </p>
  );
}

/** `kisa`: a date written before is not asked for again, only the limit that follows from it is said. */
export function YeterlikTarihi({
  y,
  guncelle,
  kisa = false,
}: {
  y: Yolculuk;
  guncelle: Guncelle;
  kisa?: boolean;
}) {
  // Decided once: the field must not go away under the hand that fills it.
  const [yazili] = useState(kisa && !!y.yeterlikTarihi);
  // Once the committee has decided, the limit follows from the decision.
  const { bilgi } = useKurum();
  const son = oneriKarari(y) ? null : sonGunMetni('tezOnerisi', y.yeterlikTarihi, y.duzey, bilgi);
  if (yazili && son) return <p>{son}</p>;
  return (
    <Tarih
      etiket={Y.tarih.yeterlik}
      deger={y.yeterlikTarihi}
      sonuc={son}
      onDegis={(v) => guncelle((s) => ({ ...s, yeterlikTarihi: v }))}
    />
  );
}
