'use client';

/** The parts of a stage, the same on the screen of one question and in the list of the whole stage. */
import { useId, useState, type ReactNode } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import { hukukDisi } from '../_cekirdek/disiplin.ts';
import { gonderilir } from '../_cekirdek/yol-sorusu.ts';
import {
  alanYaz,
  disiplini,
  izinEksik,
  niteligi,
  VERI_KAYNAKLARI,
  veriKaynagiIsaretle,
  veriKaynaklari,
  type Asama,
  type AsamaId,
  type Yolculuk,
} from '../_cekirdek/yolculuk.ts';
import { doldur, gun, maddeli, metin, type AlanMetni } from './asama-metni.ts';
import { KazuyaSor } from './KazuyaSor.tsx';
import { YontemDegisti } from './Yontem.tsx';

const Y = tr.yol;
const ETIK_YONERGE = 'https://www.yok.gov.tr/documents/documents/68fb63b8b2511.pdf';
export type Guncelle = (d: Yolculuk | ((onceki: Yolculuk) => Yolculuk)) => void;

export const alanNo = (a: AsamaId, k: string) => `kazu-alan-${a}-${k}`;
export const isNo = (a: AsamaId, n: string) => `kazu-is-${a}-${n}`;

/** Fields that are not free text. */
const ALAN_TURU: Record<string, 'date' | 'text'> = {
  'izinler.basvuru': 'date',
  'izinler.onayTarihi': 'date',
  'izinler.onaySayisi': 'text',
};

/** Fields of a stage; every key is stored as it is typed. `acikIpucu`: the hint stays in sight while writing. */
export function Alanlar({
  a,
  alanlar,
  y,
  guncelle,
  acikIpucu = false,
}: {
  a: AsamaId;
  alanlar: readonly [string, AlanMetni][];
  y: Yolculuk;
  guncelle: Guncelle;
  acikIpucu?: boolean;
}) {
  return alanlar.map(([k, f]) => {
    const tur = ALAN_TURU[`${a}.${k}`];
    const no = alanNo(a, k);
    const gitmez = !gonderilir(a, k);
    const ipucu = acikIpucu || gitmez ? f.ipucu : undefined;
    const ortak = {
      id: no,
      value: y.alanlar[`${a}.${k}`] ?? '',
      onChange: (e: { target: { value: string } }) => {
        const v = e.target.value;
        guncelle((s) => alanYaz(s, `${a}.${k}`, v));
      },
      ...(f.ipucu && !ipucu ? { placeholder: f.ipucu } : {}),
      ...(ipucu || gitmez ? { 'aria-describedby': `${no}-ipucu` } : {}),
    };
    return (
      <div key={k} className="yol-alan">
        <label className={tur ? 'kazu-alan yol-kisa' : 'kazu-alan'}>
          <span>{f.etiket}</span>
          {tur ? <input type={tur} {...ortak} /> : <textarea rows={3} {...ortak} />}
        </label>
        {ipucu || gitmez ? (
          <p id={`${no}-ipucu`} className="kazu-soluk">
            {ipucu} {gitmez ? Y.soru.gitmez : null}
          </p>
        ) : null}
      </div>
    );
  });
}

/** Jobs with a box to tick. */
export function IsListesi({
  a,
  isler,
  y,
  guncelle,
}: {
  a: AsamaId;
  isler: readonly (readonly [string, string])[];
  y: Yolculuk;
  guncelle: Guncelle;
}) {
  return (
    <ul className="kazu-kontrol">
      {isler.map(([n, ad]) => (
        <li key={n}>
          <label>
            <input
              id={isNo(a, n)}
              type="checkbox"
              checked={!!y.isler[`${a}.${n}`]}
              onChange={(e) => {
                const acik = e.target.checked;
                guncelle((s) => ({ ...s, isler: isaret(s.isler, `${a}.${n}`, acik) }));
              }}
            />{' '}
            {maddeli(ad, y.duzey)}
          </label>
        </li>
      ))}
    </ul>
  );
}
/** Sets or removes one mark; a removed mark leaves no key behind. */
const isaret = (kayit: Record<string, true>, anahtar: string, acik: boolean): Record<string, true> => ({
  ...Object.fromEntries(Object.entries(kayit).filter(([k]) => k !== anahtar)),
  ...(acik ? { [anahtar]: true as const } : {}),
});

/** Stages whose fields Kazu reads; the stage and the instruction share the name. */
const SORULAN = ['konu', 'yeterlik', 'oneri', 'izleme', 'savunma'] as const;
export const kazuOkur = (id: AsamaId): boolean => SORULAN.some((g) => g === id);

/** "Kazu'ya sor" for a whole stage, whichever of its questions is open. */
export function AsamaKazu({ a, y, guncelle }: { a: AsamaId; y: Yolculuk; guncelle: Guncelle }) {
  const gorev = SORULAN.find((g) => g === a);
  if (!gorev) return null;
  const disiplin = disiplini(y);
  const nitelik = niteligi(y);
  return (
    <KazuyaSor
      gorev={gorev}
      // The research question goes along, so an answer that drifts away from it can be seen.
      alanlar={[
        ...(a === 'konu'
          ? []
          : [
              {
                ad: 'konu.soru',
                etiket: Y.asama.konu.alan.soru.etiket,
                metin: y.alanlar['konu.soru'] ?? '',
              },
            ]),
        ...Object.entries(metin(a, y).alan ?? {})
          .filter(([k]) => gonderilir(a, k))
          .map(([k, f]) => ({ ad: `${a}.${k}`, etiket: f.etiket, metin: y.alanlar[`${a}.${k}`] ?? '' })),
      ]}
      baglam={[
        `${Y.duzey[y.duzey]}, ${y.yariyil}. yarıyıl`,
        ...(disiplin ? [`${tr.disiplin.etiket}: ${tr.disiplin.ad[disiplin]}`] : []),
        ...(nitelik ? [doldur(Y.nitelik.baglam, { ad: Y.nitelik.secenek[nitelik] })] : []),
      ].join('. ')}
      dal={{
        duzey: y.duzey === 'yl' ? 'yl' : 'dr',
        ...(hukukDisi(disiplin) ? { hukukDisi: true as const } : {}),
      }}
      cevap={y.yorumlar[a]}
      onCevap={(c) => guncelle((s) => ({ ...s, yorumlar: { ...s.yorumlar, [a]: c } }))}
    />
  );
}

/** What the stage rests on. */
export function Dayanak({ a }: { a: Asama }) {
  return (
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
  );
}

/**
 * No data before the written permission: said in the stages where it could be forgotten, finished or not. `kisa`: the full
 * text stood on a screen before this one, so one line keeps saying it, with the way to the permissions.
 */
export function IzinUyarisi({
  a,
  y,
  onIzinler,
  kisa = false,
}: {
  a: AsamaId;
  y: Yolculuk;
  onIzinler: () => void;
  kisa?: boolean;
}) {
  if (!izinEksik(y) || (a !== 'izinler' && a !== 'veri' && a !== 'yazim')) return null;
  if (kisa)
    return (
      <p className="yol-izin-kisa" role="note">
        <strong>{Y.izin.kisa}</strong>{' '}
        {a === 'izinler' ? null : (
          <button type="button" className="kazu-metin-dugme" onClick={onIzinler}>
            {Y.izin.git}
          </button>
        )}
      </p>
    );
  return (
    <div className="yol-uyari" role="note">
      <p>{Y.izin.eksik}</p>
      {a === 'izinler' ? (
        <p>{Y.izin.beklerken}</p>
      ) : (
        <button type="button" className="kazu-metin-dugme" onClick={onIzinler}>
          {Y.izin.git}
        </button>
      )}
    </div>
  );
}

/** Where the data comes from, every source that applies. "Only published sources" finishes the stage with that one mark. */
export function VeriKaynagi({
  y,
  guncelle,
  onSonraki,
  soruda = false,
}: {
  y: Yolculuk;
  guncelle: Guncelle;
  /** On the screen of this one question: its heading already asks it, and several notes are closed. */
  soruda?: boolean;
  /** Shown as a button once published sources have finished the stage. */
  onSonraki?: () => void;
}) {
  const ad = useId();
  const secili = veriKaynaklari(y);
  const notlar = secili.map((v) => <p key={v}>{Y.izin.not[v]}</p>);
  return (
    <fieldset className="yol-secim" aria-describedby={`${ad}-ipucu`}>
      <legend className={soruda ? 'kazu-gizli' : undefined}>{Y.izin.soru}</legend>
      <p id={`${ad}-ipucu`} className="kazu-soluk">
        {Y.izin.ipucu}
      </p>
      {VERI_KAYNAKLARI.map((v) => (
        <label key={v}>
          <input
            type="checkbox"
            checked={secili.includes(v)}
            onChange={(e) => {
              const acik = e.target.checked;
              guncelle((s) => veriKaynagiIsaretle(s, v, acik));
            }}
          />
          <span>{Y.izin.kaynak[v]}</span>
        </label>
      ))}
      {soruda && secili.length > 1 ? (
        <Kapali baslik={Y.soru.izinNotlari} sayac={String(secili.length)}>
          {notlar}
        </Kapali>
      ) : (
        <div role="status">{notlar}</div>
      )}
      <div role="status">
        <YontemDegisti y={y} />
      </div>
      {onSonraki && secili.includes('yayin') && y.tamam.izinler ? (
        <button type="button" className="kazu-birincil" onClick={onSonraki}>
          {Y.sonraki}
        </button>
      ) : null}
    </fieldset>
  );
}

/** A date and the limit that follows from it. */
export function Tarih({
  etiket,
  deger,
  sonuc,
  metin: m,
  onDegis,
}: {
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
        <input type="date" value={deger} onChange={(e) => onDegis(e.target.value)} />
      </label>
      <p role="status">{sonuc ? doldur(m, { tarih: gun(sonuc) }) : null}</p>
    </div>
  );
}

/** Closed until wanted. `tembel`: what is inside starts with the first opening and then stays. */
export function Kapali({
  baslik,
  sayac,
  acik = false,
  tembel = false,
  children,
}: {
  baslik: string;
  /** What it says about itself while closed. */
  sayac?: string;
  /** Open from the start: something of the student is inside. */
  acik?: boolean;
  tembel?: boolean;
  children: ReactNode;
}) {
  const [ilk] = useState(acik);
  const [acildi, setAcildi] = useState(acik || !tembel);
  return (
    <details className="yol-kart" open={ilk} onToggle={(e) => e.currentTarget.open && setAcildi(true)}>
      <summary>
        {baslik} {sayac ? <small className="kazu-soluk">{sayac}</small> : null}
      </summary>
      {acildi ? children : null}
    </details>
  );
}
