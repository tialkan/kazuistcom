'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import type { GorevId } from '../_cekirdek/istem.ts';
import { bugun } from '../_cekirdek/yorum.ts';
import { KURAL_CEVAPLARI, kuralOku, kuralYaz, type Kural, type KuralCevabi } from '../_cekirdek/yz-kayit.ts';
import { useYorumAcik } from './yorum-acik.tsx';

const K = tr.kural;
/** Tells the other parts of the page; other tabs hear of it through the `storage` event. */
const OLAY = 'kazu:kural';
const gun = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));
/** Read on 25 December 2026; the page says so and sends the student to their own university. */
const KURAL_METINLERI: Record<keyof typeof K.is.kurallar, string> = {
  hacettepe: 'https://gazete.hacettepe.edu.tr/fs_/HABERLER/2026/Mart/Hacetetpe_uyz_rehber.pdf',
  ankara:
    'https://sosbilens.ankara.edu.tr/wp-content/uploads/sites/271/2026/08/ANKARA-UNIVERSITESINDE-YURUTULEN-LISANSUSTU-CALISMALARDA-URETKEN-YAPAY-ZEKA-ARACLARININ-KULLANIMININ-USUL-VE-ESASLARINA-ILISKIN-YONERGE.pdf',
};

/** The student's answer about the university's rule, the same in every part of the page and in every tab. */
export function useKural(): {
  kural: Kural | null;
  /** False when the browser refused to store the answer; it then holds until the page closes. */
  cevapla: (c: KuralCevabi) => boolean;
} {
  const [kural, setKural] = useState<Kural | null>(null);
  useEffect(() => {
    const oku = () => setKural(kuralOku());
    oku();
    const olaylar = [OLAY, 'storage', 'focus'];
    for (const o of olaylar) window.addEventListener(o, oku);
    return () => {
      for (const o of olaylar) window.removeEventListener(o, oku);
    };
  }, []);
  const cevapla = (cevap: KuralCevabi) => {
    const oldu = kuralYaz({ cevap, tarih: bugun() });
    window.dispatchEvent(new Event(OLAY));
    return oldu;
  };
  return { kural, cevapla };
}

/** The question itself: five answers and one button, so choosing with the arrow keys commits nothing. */
export function KuralSorusu({
  secili = null,
  onCevap,
  onVazgec,
}: {
  secili?: KuralCevabi | null;
  onCevap: (c: KuralCevabi) => void;
  onVazgec?: () => void;
}) {
  const ad = useId();
  const [secim, setSecim] = useState<KuralCevabi | null>(secili);
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    if (secim) onCevap(secim);
  };
  return (
    <form className="kural-soru" onSubmit={gonder}>
      <fieldset className="kural-secenekler" aria-describedby={`${ad}-neden`}>
        <legend>{K.soru}</legend>
        <p id={`${ad}-neden`} className="kazu-soluk">
          {K.neden}
        </p>
        <p className="kazu-soluk">{K.yok}</p>
        {KURAL_CEVAPLARI.map((c) => (
          <label key={c} className="kural-secenek">
            <input type="radio" name={ad} required checked={secim === c} onChange={() => setSecim(c)} />
            <span>
              {K.cevap[c]}
              {c === 'beyan' ? <small className="kazu-soluk">{K.beyanNedir}</small> : null}
            </span>
          </label>
        ))}
      </fieldset>
      <p className="kazu-sor__eylem">
        <button type="submit" className="kazu-birincil">
          {K.kaydet}
        </button>
        {onVazgec ? (
          <button type="button" className="kazu-ikincil" onClick={onVazgec}>
            {K.vazgec}
          </button>
        ) : null}
      </p>
    </form>
  );
}

const durumMetni = (k: Kural) =>
  K.durum.replace('{cevap}', K.cevap[k.cevap]).replace('{tarih}', k.tarih ? gun(k.tarih) : '');

/** One line with the answer and its day, and a way to change it. */
export function KuralDurumu({ kural, onDegistir }: { kural: Kural; onDegistir: () => void }) {
  return (
    <p className="kazu-soluk">
      {durumMetni(kural)}{' '}
      <button type="button" className="kazu-metin-dugme" onClick={onDegistir}>
        {K.degistir}
      </button>
      {kural.cevap === 'beyan' || kural.cevap === 'taslak_yasak' ? ` ${K.beyanNot}` : null}
    </p>
  );
}

/** What stands in for Kazu's comments when nothing may be sent: a fixed list, the same for every student. */
export function SabitSorular({
  gorev,
  hukukDisi = false,
  neden,
}: {
  gorev: GorevId;
  hukukDisi?: boolean;
  /** Why nothing is sent; absent when an answer came and none of it could be shown. */
  neden?: keyof typeof K.kapali;
}) {
  const sorular = gorev === 'vaka' && hukukDisi ? K.sorularRakip : K.sorular[gorev];
  return (
    <div className="kural-kapali">
      {neden ? <p>{K.kapali[neden]}</p> : null}
      <h4>{K.sorularBaslik}</h4>
      <ol>
        {Object.entries(sorular).map(([n, s]) => (
          <li key={n}>{s}</li>
        ))}
      </ol>
      <p>{K.sorularSon}</p>
    </div>
  );
}

/** The open job of a student who does not know the rule: what to ask, two rules we have read, and the answer. */
export function KuralIsi() {
  const yorumAcik = useYorumAcik();
  const { kural, cevapla } = useKural();
  const [ogrenildi, setOgrenildi] = useState(false);
  const sonuc = useRef<HTMLParagraphElement>(null);
  // The job goes away with the button that finished it; the result takes its place and the focus.
  useEffect(() => {
    if (ogrenildi) sonuc.current?.focus();
  }, [ogrenildi]);
  if (kural && ogrenildi && kural.cevap !== 'bilinmiyor')
    return (
      <p ref={sonuc} tabIndex={-1} className="kural-is">
        {durumMetni(kural)}
      </p>
    );
  if (!yorumAcik || kural?.cevap !== 'bilinmiyor') return null;
  return (
    <details className="kural-is">
      <summary>{K.is.baslik}</summary>
      <p>{K.is.giris}</p>
      <ul>
        {Object.entries(K.is.sorular).map(([n, s]) => (
          <li key={n}>{s}</li>
        ))}
      </ul>
      <p>{K.is.ornek}</p>
      <ul>
        {(Object.keys(KURAL_METINLERI) as (keyof typeof KURAL_METINLERI)[]).map((u) => (
          <li key={u}>
            <a href={KURAL_METINLERI[u]} target="_blank" rel="noopener noreferrer">
              {K.is.kurallar[u].ad}
            </a>
            {': '}
            {K.is.kurallar[u].metin}
          </li>
        ))}
      </ul>
      <p className="kazu-soluk">{K.is.okuma}</p>
      <details>
        <summary>{K.is.ogrendim}</summary>
        <KuralSorusu
          onCevap={(c) => {
            cevapla(c);
            setOgrenildi(c !== 'bilinmiyor');
          }}
        />
      </details>
    </details>
  );
}
