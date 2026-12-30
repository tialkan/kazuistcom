'use client';

/** Cards that stand before the ordinary job: the semester, the duration, a rejection, and what the desk already holds. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import { ulusalGecerli } from '../_cekirdek/kurum-kurallari.ts';
import {
  azamiYariyil,
  EN_COK_SAYILMAYAN,
  isIsaretle,
  isIsaretli,
  metinMaddeleri,
  type AsamaId,
  type GecenIs,
  type Yolculuk,
} from '../_cekirdek/yolculuk.ts';
import { doldur, gun } from './asama-metni.ts';
import type { Guncelle } from './AsamaParcalari.tsx';
import { useKurum } from './KurumBaglami.tsx';
import { Sorular } from './KurumKurallari.tsx';
import { masayaBak, type MasaDurumu } from './masa-durumu.ts';
import { sorulduYaz, sorulsunMu, yariyilSoylendi } from './yariyil-gunu.ts';
import { Sonuclar } from './YolKartlari.tsx';

const Y = tr.yol;

/** "Are you still in semester n?" No calendar is guessed; the student says it with one tap. */
export function YariyilSorusu({
  y,
  guncelle,
  onBaska,
  onCevap,
}: {
  y: Yolculuk;
  guncelle: Guncelle;
  onBaska: () => void;
  /** The question goes away with its buttons. */
  onCevap: (mesaj: string) => void;
}) {
  // Decided once for this visit of the page; the entry says that it was asked today.
  const [sorulsun, setSorulsun] = useState(() => !y.tamam.savunma && sorulsunMu(y.yariyil));
  const yazildi = useRef(false);
  useEffect(() => {
    if (!sorulsun || yazildi.current) return;
    yazildi.current = true;
    if (!sorulduYaz(y.yariyil)) setSorulsun(false);
  }, [sorulsun]);
  if (!sorulsun) return null;
  const T = Y.yariyilSor;
  const sonraki = y.yariyil + 1;
  const cevapla = (n: number) => {
    yariyilSoylendi(n);
    if (n !== y.yariyil) guncelle((s) => ({ ...s, yariyil: n }));
    setSorulsun(false);
    onCevap(doldur(n === y.yariyil ? T.evetMesaj : T.sonrakiMesaj, { n }));
  };
  return (
    <div className="yol-yariyil" role="group" aria-labelledby="kazu-yariyil-sor">
      <p id="kazu-yariyil-sor">
        <strong>{doldur(T.soru, { n: y.yariyil })}</strong> {T.neden}
      </p>
      <p className="kazu-sor__eylem">
        <button type="button" className="kazu-ikincil" onClick={() => cevapla(y.yariyil)}>
          {T.evet}
        </button>
        {sonraki <= azamiYariyil(y.duzey) + 1 + EN_COK_SAYILMAYAN ? (
          <button type="button" className="kazu-ikincil" onClick={() => cevapla(sonraki)}>
            {doldur(T.sonraki, { n: sonraki })}
          </button>
        ) : null}
        <button type="button" className="kazu-metin-dugme" onClick={onBaska}>
          {T.baska}
        </button>
      </p>
    </div>
  );
}

/** The longest duration ends with this semester or is behind: that is found out first, the ordinary job comes after. */
export function SureIsi({
  y,
  gecti,
  sure,
  onSayilmayan,
  onSordum,
  siradaki,
}: {
  y: Yolculuk;
  gecti: boolean;
  /** The limit as it stands in the texts, with its article. */
  sure: string;
  onSayilmayan: () => void;
  onSordum: () => void;
  siradaki: ReactNode;
}) {
  const T = Y.sureIs;
  const { bilgi } = useKurum();
  const [durum, setDurum] = useState<'kopyalandi' | 'kopyalanamadi' | null>(null);
  const soru = doldur(gecti ? T.soruGecti : T.soruBu, { program: Y.duzey[y.duzey], n: y.yariyil });
  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText(soru);
      setDurum('kopyalandi');
    } catch {
      setDurum('kopyalanamadi');
    }
  };
  return (
    <>
      <p id="kazu-siradaki" className="kazu-yol__buyuk">
        {gecti ? T.gecti : T.bu}
      </p>
      <p className="kazu-sure">{sure}</p>
      <p>{T.ne}</p>
      <blockquote className="yol-hazir-soru">{soru}</blockquote>
      <button
        type="button"
        className="kazu-birincil yol-ise-git"
        aria-describedby="kazu-siradaki"
        onClick={() => void kopyala()}
      >
        {T.kopyala}
      </button>
      <p role="status">{durum ? T[durum] : null}</p>
      <p className="yol-yollar">
        <button type="button" className="kazu-metin-dugme" onClick={onSayilmayan}>
          {T.sayilmayan}
        </button>
        <button type="button" className="kazu-metin-dugme" onClick={onSordum}>
          {T.sordum}
        </button>
      </p>
      {!bilgi || ulusalGecerli(bilgi.tur) ? <p>{doldur(T.sonuc, metinMaddeleri(y.duzey))}</p> : null}
      <p className="yol-kim">
        {T.sirada} {siradaki}
      </p>
    </>
  );
}

/** A last day that is behind: the student says which of the two happened, and only one of them needs the institute. */
export function GecenSure({
  is,
  y,
  sure,
  bas,
  onEvet,
  onSordum,
  siradaki,
}: {
  is: GecenIs;
  y: Yolculuk;
  /** The day as it stands in the texts, with its article. */
  sure: string;
  /** The day it was counted from. */
  bas: string;
  onEvet: () => void;
  onSordum: () => void;
  siradaki: ReactNode;
}) {
  const G = Y.gecen;
  const T = Y.sureIs;
  const [soruyor, setSoruyor] = useState(false);
  const [durum, setDurum] = useState<'kopyalandi' | 'kopyalanamadi' | null>(null);
  const kutu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (soruyor) kutu.current?.focus();
  }, [soruyor]);
  const soru = doldur(G[is].soru, { program: Y.duzey[y.duzey], bas: gun(bas) });
  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText(soru);
      setDurum('kopyalandi');
    } catch {
      setDurum('kopyalanamadi');
    }
  };
  return (
    <>
      <p id="kazu-siradaki" className="kazu-yol__buyuk">
        {G[is].baslik}
      </p>
      <p className="kazu-sure">{sure}</p>
      <p className="kazu-sor__eylem">
        <button type="button" className="kazu-ikincil" onClick={onEvet}>
          {G[is].evet}
        </button>
        <button
          type="button"
          className="kazu-ikincil"
          aria-expanded={soruyor}
          onClick={() => setSoruyor(true)}
        >
          {G[is].hayir}
        </button>
      </p>
      {soruyor ? (
        <div ref={kutu} tabIndex={-1} role="group" aria-label={G.ne}>
          <p>{G.ne}</p>
          <blockquote className="yol-hazir-soru">{soru}</blockquote>
          <button type="button" className="kazu-birincil yol-ise-git" onClick={() => void kopyala()}>
            {T.kopyala}
          </button>
          <p role="status">{durum ? T[durum] : null}</p>
          <p>{G.hak}</p>
          <p>
            <button type="button" className="kazu-metin-dugme" onClick={onSordum}>
              {T.sordum}
            </button>
          </p>
          {siradaki ? (
            <p className="yol-kim">
              {T.sirada} {siradaki}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

/** After a rejection: what follows from it, that an appeal is to be asked about at once, and the questions ready to send. */
export function RetEkrani({ y }: { y: Yolculuk }) {
  const R = Y.juri.ret;
  const { bilgi } = useKurum();
  const { diploma, ...sorular } = R.sorular;
  return (
    <div className="yol-ret">
      <p>{R.giris}</p>
      <p>
        <strong>{R.once}</strong>
      </p>
      {bilgi && !ulusalGecerli(bilgi.tur) ? (
        <>
          <h3>{R.sonuc}</h3>
          <p>{R.ulusalYok}</p>
        </>
      ) : (
        <Sonuclar y={y} asama="sonrasi" baslik={R.sonuc} />
      )}
      <h3>{R.itiraz}</h3>
      <p>{R.itirazNe}</p>
      {/* The diploma without a thesis is for a master's and for a doctorate begun without one (9/9, 17/4). */}
      <Sorular
        sorular={[...Object.values(sorular), ...(y.duzey === 'dr' ? [] : [diploma])]}
        duzey={y.duzey}
        giris={R.giris2}
        ne={null}
      />
    </div>
  );
}

/** What the desk holds for this question. The mark stays the student's: the page only offers it. */
export function MasaIsareti({
  a,
  is,
  neye,
  y,
  guncelle,
}: {
  a: AsamaId;
  is: string;
  neye: 'iddia' | 'kontrol';
  y: Yolculuk;
  guncelle: Guncelle;
}) {
  const M = Y.masada;
  const [d, setD] = useState<MasaDurumu | null>(null);
  useEffect(() => {
    let acik = true;
    const bak = () => void masayaBak().then((x) => acik && setD(x));
    bak();
    // The desk may be open in another tab.
    window.addEventListener('focus', bak);
    return () => {
      acik = false;
      window.removeEventListener('focus', bak);
    };
  }, []);
  const bitti = !!d && (neye === 'iddia' ? d.iddia === 4 : d.eksik === 0);
  const isaretli = isIsaretli(y, a, is);
  return (
    <div role="status">
      {!d || (neye === 'iddia' && !d.iddia) || (bitti && isaretli) ? null : (
        <p className="yol-masada">
          {bitti
            ? neye === 'iddia'
              ? M.iddiaDolu
              : M.kontrolDolu
            : doldur(neye === 'iddia' ? M.iddiaEksik : M.kontrolEksik, {
                n: neye === 'iddia' ? d.iddia : d.eksik,
              })}{' '}
          {bitti ? (
            <button
              type="button"
              className="kazu-ikincil"
              onClick={() => guncelle((s) => isIsaretle(s, a, is, true))}
            >
              {M.say}
            </button>
          ) : null}
        </p>
      )}
    </div>
  );
}
