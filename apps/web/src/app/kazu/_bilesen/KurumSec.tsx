'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { KurVerisi } from './kur-verisi.ts';
import { kurumListesi, kurumPaketi, universiteAra, type KurumPaketi, type Kurum } from './kurum.ts';
import type { Liste, ListeUniversitesi } from '../../../../../../content/kurum/tipler.ts';

const doldur = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => String(v[k] ?? m));

export interface PaketDurumu {
  /** The names, here before the rules. */
  liste: Liste | null;
  /** The rules of all universities. */
  paket: KurumPaketi | null;
  hata: boolean;
  yeniden: () => void;
}
/** Loads the names with the question about the university, and the rules once one is to be shown. */
export function useKurumPaketi(adlar: boolean, kurallar: boolean): PaketDurumu {
  const [liste, setListe] = useState<Liste | null>(null);
  const [paket, setPaket] = useState<KurumPaketi | null>(null);
  const [hata, setHata] = useState(false);
  const listeGerek = adlar && !liste && !paket && !hata;
  const paketGerek = kurallar && !paket && !hata;
  useEffect(() => {
    if (!listeGerek) return;
    let acik = true;
    kurumListesi().then(
      (l) => acik && setListe(l),
      () => acik && setHata(true),
    );
    return () => {
      acik = false;
    };
  }, [listeGerek]);
  useEffect(() => {
    if (!paketGerek) return;
    let acik = true;
    kurumPaketi().then(
      (p) => acik && setPaket(p),
      () => acik && setHata(true),
    );
    return () => {
      acik = false;
    };
  }, [paketGerek]);
  return { liste: paket?.LISTE ?? liste, paket, hata, yeniden: () => setHata(false) };
}

/** Most names shown at once: a phone still shows the field over them. */
const EN_COK = 6;

/** The university is found by a few letters of its name and chosen with one tap. */
export function UniversiteSec({
  metin: M,
  durum: { liste, hata: yuklenemedi, yeniden },
  bekliyor = false,
  onYaz,
  secili,
  onSec,
}: {
  metin: KurVerisi['metin'];
  durum: PaketDurumu;
  secili: Kurum;
  /** Chosen, and what follows from it is on its way. */
  bekliyor?: boolean;
  /** The student began to type a name. */
  onYaz?: () => void;
  onSec: (u: ListeUniversitesi) => void;
}) {
  const A = M.kurumArama;
  const kimlik = useId();
  const [yazilan, setYazilan] = useState(secili.ad ?? '');
  const [hata, setHata] = useState(false);
  const kutu = useRef<HTMLInputElement>(null);
  const bulunan = liste ? universiteAra(liste.universiteler, yazilan) : [];
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    if (bulunan.length === 1 && bulunan[0]) return onSec(bulunan[0]);
    setHata(true);
    kutu.current?.focus();
  };
  // Without the rules the name can still be chosen; the page of the rules offers to load them again.
  if (yuklenemedi && !liste)
    return (
      <div role="alert">
        <p>{A.yuklenemedi}</p>
        <button type="button" className="kazu-ikincil" onClick={yeniden}>
          {A.yeniden}
        </button>
      </div>
    );
  return (
    <form onSubmit={gonder} className="kurum-sec">
      <label className="kazu-alan">
        <span>{M.universite.etiket}</span>
        <input
          ref={kutu}
          type="search"
          value={yazilan}
          autoComplete="off"
          maxLength={120}
          aria-invalid={hata}
          aria-describedby={`${kimlik}-sayi${hata ? ` ${kimlik}-hata` : ''}`}
          onChange={(e) => {
            setYazilan(e.target.value);
            setHata(false);
            onYaz?.();
          }}
        />
      </label>
      <p id={`${kimlik}-sayi`} role="status" className="kazu-soluk">
        {!liste || bekliyor
          ? A.yukleniyor
          : !yazilan.trim()
            ? A.ara
            : !bulunan.length
              ? A.yok
              : doldur(bulunan.length > EN_COK ? A.cok : A.sayi, { n: bulunan.length, ilk: EN_COK })}
      </p>
      <p id={`${kimlik}-hata`} role="alert" className="yol-secim__hata">
        {hata ? M.universite.hata : null}
      </p>
      {bulunan.length ? (
        <ul className="kur-secenekler" aria-label={A.bulunanlar}>
          {bulunan.slice(0, EN_COK).map((u) => (
            <li key={u.id}>
              <button type="button" aria-pressed={u.id === secili.universite} onClick={() => onSec(u)}>
                {u.ad}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
