'use client';

/** What the student sees of the protections of a draft: who is writing, where the copies are, how to keep one. */
import { useEffect, useState } from 'react';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { yerelKopya } from '../_cekirdek/hesap.ts';
import { kayitlar } from '../_cekirdek/yz-kayit.ts';
import type { Ayrilan } from './depo.ts';
import { yedekAdi, yedekOlustur } from './yedek.ts';

export const YOL_ANAHTARI = 'kazu.yol.v1';
const YEDEK_TARIHI = 'kazu.yedek.tarih.v1';
const Y = yazim.yedek;

function indir(metin: string) {
  const url = URL.createObjectURL(new Blob([metin], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = yedekAdi();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const tarihOku = (): number | null => {
  try {
    const t = Date.parse(window.localStorage.getItem(YEDEK_TARIHI) ?? '');
    return Number.isNaN(t) ? null : t;
  } catch {
    return null;
  }
};

/** The draft given, with the thesis journey and the AI use list of this browser, as one file. */
export function yedekIndir(taslak: object | null) {
  indir(
    yedekOlustur({
      taslak: taslak as Record<string, unknown> | null,
      yolculuk: yerelKopya(YOL_ANAHTARI).oku(),
      yz: kayitlar(),
    }),
  );
  try {
    window.localStorage.setItem(YEDEK_TARIHI, new Date().toISOString());
  } catch {
    // full storage: the file was still downloaded
  }
}

function IndirDugmesi({
  className,
  taslak,
  sonra,
}: {
  className: string;
  taslak: () => object;
  sonra?: () => void;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        yedekIndir(taslak());
        sonra?.();
      }}
    >
      {Y.indir}
    </button>
  );
}

/** Storage refused the newest text. Stays at the top of the desk until a save succeeds. */
export function DoluUyarisi({ dolu, taslak }: { dolu: boolean; taslak: () => object }) {
  return (
    <div role="alert">
      {dolu ? (
        <div className="kazu-yedek kazu-yedek--dolu">
          <p>{Y.dolu}</p>
          <IndirDugmesi className="kazu-ikincil" taslak={taslak} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * The quiet line about losing text: the age of the last backup, and nothing to worry about when the account holds a
 * copy. It scrolls with the page, so it costs the text no room on a phone.
 */
export function YedekSatiri({ hesapta, taslak }: { hesapta: boolean; taslak: () => object }) {
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [indirildi, setIndirildi] = useState(0);
  useEffect(() => {
    const t = tarihOku();
    const gun = t === null ? null : Math.floor((Date.now() - t) / 86_400_000);
    const yas = gun === null ? Y.hic : gun < 1 ? Y.bugun : Y.gun.replace('{n}', String(gun));
    const safari = /^((?!chrome|chromium|crios|fxios|android|edg).)*safari/i.test(navigator.userAgent);
    setBilgi(safari && (gun === null || gun >= 1) ? `${yas} ${Y.safari}` : yas);
  }, [indirildi]);
  return (
    <p className="kazu-yedek">
      {hesapta ? null : <span className="kazu-soluk">{bilgi} </span>}
      <IndirDugmesi className="kazu-metin-dugme" taslak={taslak} sonra={() => setIndirildi((n) => n + 1)} />
    </p>
  );
}

const baslikOf = (veri: string) => {
  try {
    return String((JSON.parse(veri) as { baslik?: unknown }).baslik ?? '').trim();
  } catch {
    return '';
  }
};

/** A kept copy as a backup file, so it can be opened again anywhere. */
export function ayrilaniIndir(a: Ayrilan) {
  let taslak: Record<string, unknown> | null = null;
  try {
    taslak = JSON.parse(a.veri) as Record<string, unknown>;
  } catch {
    // kept as it was found: hand out the raw text
  }
  indir(taslak ? yedekOlustur({ taslak, yolculuk: null }) : a.veri);
}

export function Ayrilanlar({
  liste,
  adsiz,
  onAc,
  onSil,
}: {
  liste: readonly Ayrilan[];
  adsiz: string;
  onAc: (a: Ayrilan) => void;
  onSil: (a: Ayrilan) => void;
}) {
  if (!liste.length) return null;
  const A = yazim.ayrilan;
  const an = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short' });
  return (
    <section className="kazu-ayrilan" aria-labelledby="kazu-ayrilan-baslik">
      <h2 id="kazu-ayrilan-baslik">{A.baslik}</h2>
      <p className="kazu-soluk">{A.aciklama}</p>
      <ul>
        {liste.map((a) => (
          <li key={a.no}>
            <p>
              <strong>{baslikOf(a.veri) || adsiz}</strong>{' '}
              <small className="kazu-soluk">
                {A.neden[a.neden]} · {an.format(new Date(a.tarih))}
              </small>
            </p>
            <p className="kazu-sor__eylem">
              <button type="button" className="kazu-ikincil" onClick={() => onAc(a)}>
                {A.ac}
              </button>
              <button type="button" className="kazu-ikincil" onClick={() => ayrilaniIndir(a)}>
                {A.indir}
              </button>
              <button type="button" className="kazu-metin-dugme" onClick={() => onSil(a)}>
                {A.sil}
              </button>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function YedektenAc({ onDosya }: { onDosya: (f: File) => void }) {
  return (
    <label className="kazu-ikincil kazu-yedekten">
      {Y.ac}
      <input
        type="file"
        accept=".json,application/json"
        onChange={(e) => {
          const f = e.target.files?.[0];
          // the same file may be chosen again after a refusal
          e.target.value = '';
          if (f) onDosya(f);
        }}
      />
    </label>
  );
}

export type Devir = 'kaydedemedi' | 'yanit-yok' | null;

/** Shown instead of the writing tools while this tab does not write. */
export function SekmeUyarisi({
  eski,
  devir,
  onDevral,
  onZorla,
  onGuncel,
  taslak,
}: {
  eski: boolean;
  devir: Devir;
  onDevral: () => void;
  onZorla: () => void;
  onGuncel: () => void;
  taslak: () => object;
}) {
  const S = yazim.sekme;
  return (
    <div className="kazu-sekme" role="status">
      <p>
        {eski ? S.eski : S.okuyan}{' '}
        {devir === 'kaydedemedi' ? S.kaydedemedi : devir === 'yanit-yok' ? S.yanitYok : null}
      </p>
      <p className="kazu-sor__eylem">
        {eski ? (
          <>
            <button type="button" className="kazu-ikincil" onClick={onGuncel}>
              {S.guncel}
            </button>
            <button type="button" className="kazu-ikincil" onClick={() => yedekIndir(taslak())}>
              {Y.indir}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="kazu-ikincil" onClick={onDevral}>
              {S.burada}
            </button>
            {devir === 'yanit-yok' ? (
              <button type="button" className="kazu-ikincil" onClick={onZorla}>
                {S.yineDe}
              </button>
            ) : null}
          </>
        )}
      </p>
    </div>
  );
}
