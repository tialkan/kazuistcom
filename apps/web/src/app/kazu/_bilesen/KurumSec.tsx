'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { KurVerisi } from './kur-verisi.ts';
import {
  kurumPaketi,
  universiteAra,
  type KurumPaketi,
  type Kurum,
} from './kurum.ts';
import type { ListeUniversitesi } from '../../../../../../content/kurum/tipler.ts';

const doldur = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => String(v[k] ?? m));

export interface PaketDurumu {
  paket: KurumPaketi | null;
  hata: boolean;
  yeniden: () => void;
}
/** The rules of all universities, once they are wanted: with the question about the university, or with a choice. */
export function useKurumPaketi(gerekli: boolean): PaketDurumu {
  const [paket, setPaket] = useState<KurumPaketi | null>(null);
  const [hata, setHata] = useState(false);
  useEffect(() => {
    if (!gerekli || paket || hata) return;
    let acik = true;
    kurumPaketi().then(
      (p) => acik && setPaket(p),
      () => acik && setHata(true),
    );
    return () => {
      acik = false;
    };
  }, [gerekli, paket, hata]);
  return { paket, hata, yeniden: () => setHata(false) };
}

/** Most names shown at once: a phone still shows the field over them. */
const EN_COK = 6;

/** The university is found by a few letters of its name and chosen with one tap. */
export function UniversiteSec({
  metin: M,
  durum: { paket, hata: yuklenemedi, yeniden },
  secili,
  onSec,
}: {
  metin: KurVerisi['metin'];
  durum: PaketDurumu;
  secili: Kurum;
  onSec: (u: ListeUniversitesi) => void;
}) {
  const A = M.kurumArama;
  const kimlik = useId();
  const [yazilan, setYazilan] = useState(secili.ad ?? '');
  const [hata, setHata] = useState(false);
  const kutu = useRef<HTMLInputElement>(null);
  const bulunan = paket ? universiteAra(paket.LISTE.universiteler, yazilan) : [];
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    if (bulunan.length === 1 && bulunan[0]) return onSec(bulunan[0]);
    setHata(true);
    kutu.current?.focus();
  };
  if (yuklenemedi)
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
          }}
        />
      </label>
      <p id={`${kimlik}-sayi`} role="status" className="kazu-soluk">
        {!paket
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
