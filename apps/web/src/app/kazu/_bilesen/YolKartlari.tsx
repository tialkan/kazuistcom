'use client';

import { useId, type ReactNode } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  alanYaz,
  donemAnahtari,
  donemIsleri,
  ENSTITU_KURALLARI,
  enstituAdresi,
  enstituKurali,
  ayEkle,
  geriDon,
  geriDonus,
  juriDurumu,
  metinMaddeleri,
  NITELIKLER,
  niteligi,
  ONERI_KARARLARI,
  oneriKarari,
  oneriKararSonGun,
  SAVUNMA_KARARLARI,
  SAVUNMA_TARIHI,
  savunmaTarihi,
  savunmaKarariYaz,
  type AsamaId,
  type JuriDurumu,
  type Yolculuk,
} from '../_cekirdek/yolculuk.ts';
import { ulusalGecerli, type Alan } from '../_cekirdek/kurum-kurallari.ts';
import { doldur, gun, sonGunMetni } from './asama-metni.ts';
import { useKurum } from './KurumBaglami.tsx';
import { OkunanKural } from './KurumKurallari.tsx';

const Y = tr.yol;
type Guncelle = (d: (onceki: Yolculuk) => Yolculuk) => void;
export const enstituNo = (k: string) => `kazu-enstitu-${k}`;

export function Kart({
  baslik,
  sayac,
  acik,
  onAcik,
  children,
}: {
  baslik: string;
  sayac: string;
  acik: boolean;
  onAcik: (a: boolean) => void;
  children: ReactNode;
}) {
  return (
    <details className="yol-kart" open={acik} onToggle={(e) => onAcik(e.currentTarget.open)}>
      <summary>
        {baslik} <small className="kazu-soluk">{sayac}</small>
      </summary>
      {children}
    </details>
  );
}

/** Registration, the monthly meeting, the summary and a doctorate's report: the jobs that come back every semester. */
export function DonemKarti({
  y,
  guncelle,
  onIzleme,
  onDuzeltme,
  ...kart
}: {
  y: Yolculuk;
  guncelle: Guncelle;
  /** Opens the stage where the monitoring report is written. */
  onIzleme: () => void;
  /** Opens the correction list, where the decisions of a meeting are written. */
  onDuzeltme: () => void;
  acik: boolean;
  onAcik: (a: boolean) => void;
}) {
  const D = Y.donem;
  const isler = donemIsleri(y);
  const ozet = `donem.${y.yariyil}.ozetMetni`;
  const metin = {
    yontemDersi: D.yontemDersi,
    izleme: D.izleme,
    kayit: D.kayit[y.duzey === 'yl' ? 'yl' : 'dr'],
    gorusme: D.gorusme,
    ozet: D.ozet,
  };
  const biten = isler.filter((is) => y.isler[donemAnahtari(y, is)]).length;
  return (
    <Kart {...kart} baslik={D.baslik} sayac={doldur(D.sayac, { n: biten, toplam: isler.length })}>
      <p className="kazu-soluk">{D.ne}</p>
      <ul className="kazu-kontrol">
        {isler.map((is) => (
          <li key={is}>
            <label>
              <input
                type="checkbox"
                checked={!!y.isler[donemAnahtari(y, is)]}
                onChange={(e) => {
                  const bitti = e.target.checked;
                  guncelle((s) => {
                    const no = donemAnahtari(s, is);
                    const kalan = Object.entries(s.isler).filter(([k]) => k !== no);
                    return {
                      ...s,
                      isler: Object.fromEntries(bitti ? [...kalan, [no, true as const]] : kalan),
                    };
                  });
                }}
              />{' '}
              {metin[is]}
            </label>
          </li>
        ))}
      </ul>
      <label className="kazu-alan">
        <span>{D.ozetMetni}</span>
        <textarea
          rows={3}
          value={y.alanlar[ozet] ?? ''}
          placeholder={D.ozetIpucu}
          onChange={(e) => {
            const v = e.target.value;
            guncelle((s) => alanYaz(s, ozet, v));
          }}
        />
      </label>
      <p className="yol-kart__git">
        {isler.includes('izleme') ? (
          <button type="button" className="kazu-metin-dugme" onClick={onIzleme}>
            {Y.izlemeUyari.git}
          </button>
        ) : null}
        <button type="button" className="kazu-metin-dugme" onClick={onDuzeltme}>
          {tr.duzeltme.ac}
        </button>
      </p>
    </Kart>
  );
}

/** What only the institute can say. The card asks and keeps the answers with the page and the day they were read. */
/** The read rules that answer a question of this card. */
const OKUNAN: Partial<Record<(typeof ENSTITU_KURALLARI)[number], Alan>> = {
  oran: 'benzerlik',
  yayin: 'yayinSarti',
  teslim: 'teslimSavunma',
};
export function EnstituKarti({
  y,
  guncelle,
  ...kart
}: {
  y: Yolculuk;
  guncelle: Guncelle;
  acik: boolean;
  onAcik: (a: boolean) => void;
}) {
  const E = Y.enstitu;
  const kimlik = useId();
  const yaz = (k: string, v: string) => guncelle((s) => alanYaz(s, `enstitu.${k}`, v));
  const ham = (k: string) => y.alanlar[`enstitu.${k}`] ?? '';
  const adres = enstituAdresi(y);
  const okuma = ayEkle(ham('okuma'), 0);
  const dolu = ENSTITU_KURALLARI.filter((k) => enstituKurali(y, k)).length;
  return (
    <Kart {...kart} baslik={E.baslik} sayac={doldur(E.sayac, { n: dolu, toplam: ENSTITU_KURALLARI.length })}>
      <p className="kazu-soluk">{E.ne}</p>
      {ENSTITU_KURALLARI.map((k) => (
        <div key={k}>
          <label className="kazu-alan">
            <span>{E.alan[k].etiket}</span>
            <input
              id={enstituNo(k)}
              value={ham(k)}
              placeholder={E.alan[k].ipucu}
              onChange={(e) => yaz(k, e.target.value)}
            />
          </label>
          {OKUNAN[k] ? <OkunanKural alan={OKUNAN[k]} d={y.duzey} /> : null}
        </div>
      ))}
      <label className="kazu-alan">
        <span>{E.adres}</span>
        <input
          type="url"
          value={ham('adres')}
          placeholder={E.adresIpucu}
          aria-describedby={`${kimlik}-adres`}
          onChange={(e) => yaz('adres', e.target.value)}
        />
      </label>
      <p id={`${kimlik}-adres`} role="status">
        {adres ? (
          <a href={adres} target="_blank" rel="noopener noreferrer">
            {E.ac}
            <span className="kazu-gizli"> ({tr.orada.yeniSekme})</span>
          </a>
        ) : ham('adres').trim() ? (
          E.adresHata
        ) : null}
      </p>
      <label className="kazu-alan yol-kisa">
        <span>{E.okuma}</span>
        <input type="date" value={ham('okuma')} onChange={(e) => yaz('okuma', e.target.value)} />
      </label>
      <p role="status" className="kazu-soluk">
        {okuma ? doldur(E.okundu, { tarih: gun(okuma) }) : null}
      </p>
    </Kart>
  );
}

/** The same answers where they are needed: before the thesis is handed in. */
export function EnstituOzeti({
  y,
  onAc,
  basliksiz = false,
}: {
  y: Yolculuk;
  onAc: () => void;
  basliksiz?: boolean;
}) {
  const E = Y.enstitu;
  const dolu = ENSTITU_KURALLARI.filter((k) => enstituKurali(y, k));
  const eksik = ENSTITU_KURALLARI.filter((k) => !enstituKurali(y, k));
  return (
    <>
      {basliksiz ? null : <h3>{E.baslik}</h3>}
      {dolu.length ? (
        <dl className="yol-ozet">
          {dolu.map((k) => (
            <div key={k}>
              <dt>{E.alan[k].etiket}</dt>
              <dd>{enstituKurali(y, k)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {eksik.length ? (
        <div className="yol-uyari" role="note">
          <p>{E.eksik}</p>
          <ul>
            {eksik.map((k) => (
              <li key={k}>{E.alan[k].etiket}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <p>
        <button type="button" className="kazu-ikincil" onClick={onAc}>
          {E.kartiAc}
        </button>
      </p>
      <p className="kazu-soluk">{E.oranNot}</p>
    </>
  );
}

/** Read on 27 December 2026. It repealed the circular 2024/41 (art. 20), copies of which are still in circulation. */
const MEB_YONERGESI = 'https://mevzuat.meb.gov.tr/dosyalar/2275.pdf';
/** What the ministry of education asks of a study in its schools, on top of the ethics board. */
export function MebIzni({ basliksiz = false }: { basliksiz?: boolean }) {
  const M = Y.izin.meb;
  return (
    <div className="yol-meb">
      {basliksiz ? null : <h3>{M.baslik}</h3>}
      <p>{M.ne}</p>
      <ul className="yol-sonuc">
        {Object.entries(M.liste).map(([n, s]) => (
          <li key={n}>{s}</li>
        ))}
      </ul>
      <p>
        <a href={MEB_YONERGESI} target="_blank" rel="noopener noreferrer">
          {M.kaynak}
          <span className="kazu-gizli"> ({tr.orada.yeniSekme})</span>
        </a>
      </p>
    </div>
  );
}

/** The committee's decision on a doctoral proposal and the last day that follows from it. */
export function OneriKarari({
  y,
  guncelle,
  basliksiz = false,
}: {
  y: Yolculuk;
  guncelle: Guncelle;
  basliksiz?: boolean;
}) {
  const K = Y.karar;
  const karar = oneriKarari(y);
  const { bilgi } = useKurum();
  const son = oneriKararSonGun(y);
  const ulusal = !bilgi || ulusalGecerli(bilgi.tur);
  return (
    <div className="kazu-yol__tarih">
      {basliksiz ? null : <h3>{K.baslik}</h3>}
      <label className="kazu-alan">
        <span>{K.soru}</span>
        <select
          value={karar ?? ''}
          onChange={(e) => {
            const v = e.target.value;
            guncelle((s) => alanYaz(v ? s : alanYaz(s, 'oneri.kararTarihi', ''), 'oneri.karar', v));
          }}
        >
          <option value="">{K.yok}</option>
          {ONERI_KARARLARI.map((k) => (
            <option key={k} value={k}>
              {K.secenek[k]}
            </option>
          ))}
        </select>
      </label>
      {karar ? (
        <label className="kazu-alan">
          <span>{K.tarih}</span>
          <input
            type="date"
            value={y.alanlar['oneri.kararTarihi'] ?? ''}
            onChange={(e) => {
              const v = e.target.value;
              guncelle((s) => alanYaz(s, 'oneri.kararTarihi', v));
            }}
          />
        </label>
      ) : null}
      <p role="status">
        {karar && son
          ? ulusal
            ? `${doldur(K.son[karar], { tarih: gun(son) })} ${Y.kurum.tahmini}`
            : Y.kurum.tarih.yok
          : null}
      </p>
    </div>
  );
}

/**
 * The jury's decision; the limit for a corrected thesis follows from its date. After a second defence the first decision
 * is history: the field is empty again and offers what a second one can be.
 */
export function SavunmaKarari({ y, guncelle }: { y: Yolculuk; guncelle: Guncelle }) {
  const K = Y.savunmaKarar;
  const j = juriDurumu(y);
  const { bilgi } = useKurum();
  const son = sonGunMetni('duzeltme', y.duzeltmeTarihi, y.duzey, bilgi);
  const secenekler = SAVUNMA_KARARLARI.filter((k) => j !== 'yeniden' || k !== 'duzeltme');
  return (
    <div className="kazu-yol__tarih">
      {j === 'yeniden' ? <p>{Y.juri.yenidenNot}</p> : null}
      <label className="kazu-alan">
        <span>{K.soru}</span>
        <select
          value={j === 'yok' || j === 'yeniden' ? '' : j}
          onChange={(e) => {
            const v = SAVUNMA_KARARLARI.find((k) => k === e.target.value) ?? null;
            guncelle((s) => savunmaKarariYaz(s, v));
          }}
        >
          <option value="">{K.yok}</option>
          {secenekler.map((k) => (
            <option key={k} value={k}>
              {K.secenek[k]}
            </option>
          ))}
        </select>
      </label>
      {j === 'duzeltme' ? (
        <>
          <label className="kazu-alan">
            <span>{K.tarih}</span>
            <input
              type="date"
              id={KARAR_TARIHI}
              value={y.duzeltmeTarihi}
              onChange={(e) => {
                const v = e.target.value;
                // The decision is written down with it: an emptied date alone would take the decision away.
                guncelle((s) => ({ ...savunmaKarariYaz(s, 'duzeltme'), duzeltmeTarihi: v }));
              }}
            />
          </label>
          <p role="status">{son}</p>
        </>
      ) : null}
      {j === 'kabul' ? (
        <>
          <label className="kazu-alan">
            <span>{K.savunmaTarih}</span>
            <input
              type="date"
              id={KARAR_TARIHI}
              value={savunmaTarihi(y)}
              onChange={(e) => {
                const v = e.target.value;
                guncelle((s) => alanYaz(s, SAVUNMA_TARIHI, v));
              }}
            />
          </label>
          <p role="status">{sonGunMetni('savunmaSonrasi', savunmaTarihi(y), y.duzey, bilgi)}</p>
        </>
      ) : null}
    </div>
  );
}
export const KARAR_TARIHI = 'kazu-karar-tarihi';

/** On the screen of the jury's decision: what "save" opens again, and the way out for a thesis defended again already. */
export function DuzeltmeyeDonus({
  y,
  guncelle,
  adi,
}: {
  y: Yolculuk;
  guncelle: Guncelle;
  adi: (id: AsamaId) => string;
}) {
  const teklif = geriDonus(y, 'sonrasi');
  if (!teklif) return null;
  return (
    <div className="yol-uyari" role="note">
      <p>{doldur(Y.juri.acilir, { liste: teklif.asamalar.map(adi).join(', ') })}</p>
      <button
        type="button"
        className="kazu-metin-dugme"
        onClick={() => guncelle((s) => geriDon(s, 'sonrasi', false))}
      >
        {Y.juri.hayir}
      </button>
    </div>
  );
}

/** Stages to do again after the committee's decision on the proposal: offered, never done by itself. */
export function GeriDonusTeklifi({
  y,
  guncelle,
  adi,
  onAcildi,
}: {
  y: Yolculuk;
  guncelle: Guncelle;
  adi: (id: AsamaId) => string;
  onAcildi: (y: Yolculuk) => void;
}) {
  const teklif = geriDonus(y, 'oneri');
  if (!teklif) return null;
  const N = Y.donus;
  return (
    <div className="yol-uyari" role="note">
      <p>
        <strong>{N.baslik}.</strong> {N.oneri}
      </p>
      <p>{doldur(N.asamalar, { liste: teklif.asamalar.map(adi).join(', ') })}</p>
      <p className="kazu-sor__eylem">
        <button
          type="button"
          className="kazu-birincil"
          onClick={() => {
            guncelle((s) => geriDon(s, 'oneri', true));
            onAcildi(geriDon(y, 'oneri', true));
          }}
        >
          {N.ac}
        </button>
        <button
          type="button"
          className="kazu-metin-dugme"
          onClick={() => guncelle((s) => geriDon(s, 'oneri', false))}
        >
          {N.hayir}
        </button>
      </p>
    </div>
  );
}

/** Which of the three qualities of article 15/6 the doctoral thesis aims at. */
export function NitelikSec({ y, guncelle }: { y: Yolculuk; guncelle: Guncelle }) {
  const N = Y.nitelik;
  const ad = useId();
  const secili = niteligi(y);
  return (
    <fieldset className="yol-secim" aria-describedby={`${ad}-ipucu`}>
      <legend>{N.soru}</legend>
      <p id={`${ad}-ipucu`} className="kazu-soluk">
        {N.ipucu}
      </p>
      {NITELIKLER.map((n) => (
        <label key={n}>
          <input
            type="radio"
            name={ad}
            checked={secili === n}
            onChange={() => guncelle((s) => alanYaz(s, 'konu.nitelik', n))}
          />
          <span>{N.secenek[n]}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Which of the consequences of the last stage belong to the decision; all of them while there is none. */
const KARARIN_SONUCU: Partial<Record<JuriDurumu, readonly string[]>> = {
  kabul: ['2'],
  duzeltme: ['1'],
  ret: ['1', 'yl', 'drl'],
};
/** Limits and consequences of a stage. The keys `yl` and `drl` hold for that programme only. */
export function Sonuclar({
  y,
  asama,
  baslik = Y.sonucBaslik,
}: {
  y: Yolculuk;
  asama: string;
  baslik?: string;
}) {
  // The master's proposal is the institute's matter; the regulation's articles are about the doctoral one.
  if (!(asama in Y.sonuc) || (asama === 'oneri' && y.duzey === 'yl')) return null;
  const liste = Object.entries(Y.sonuc[asama as keyof typeof Y.sonuc]).filter(
    ([k]) =>
      ((k !== 'yl' && k !== 'drl') || k === y.duzey) &&
      (asama !== 'sonrasi' || KARARIN_SONUCU[juriDurumu(y)]?.includes(k) !== false),
  );
  return (
    <>
      <h3>{baslik}</h3>
      <ul className="yol-sonuc">
        {liste.map(([k, s]) => (
          <li key={k}>{doldur(s, metinMaddeleri(y.duzey))}</li>
        ))}
      </ul>
    </>
  );
}
