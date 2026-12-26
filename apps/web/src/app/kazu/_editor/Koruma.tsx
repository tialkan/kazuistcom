'use client';

/** What the student sees of the protections of a draft: who is writing, where the copies are, how to keep one. */
import { useEffect, useState } from 'react';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { duzeltmeler } from '../_cekirdek/duzeltme.ts';
import { yerelKopya } from '../_cekirdek/hesap.ts';
import { kayitlar } from '../_cekirdek/yz-kayit.ts';
import type { Ayrilan } from './depo.ts';
import { YOL_ANAHTARI } from '../_bilesen/yol-anahtari.ts';
import { yedekAdi, yedekOlustur } from './yedek.ts';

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

/**
 * The draft given, with the thesis journey, the correction list and the AI use list of this browser, as one file.
 * `tam` is false when the draft of the desk could not be read: such a file does not count as the last backup.
 */
export function yedekIndir(taslak: object | null, yolculuk?: object, tam = true) {
  indir(
    yedekOlustur({
      taslak: taslak as Record<string, unknown> | null,
      // The road map gives what is on the page, which may be more than what could be stored.
      yolculuk: (yolculuk as Record<string, unknown> | undefined) ?? yerelKopya(YOL_ANAHTARI).oku(),
      yz: kayitlar(),
      duzeltme: duzeltmeler().al().satirlar,
    }),
  );
  if (!tam) return;
  try {
    window.localStorage.setItem(YEDEK_TARIHI, new Date().toISOString());
  } catch {
    // full storage: the file was still downloaded
  }
}

type TaslakYaniti = object | null | Promise<object | null>;

function IndirDugmesi({
  className,
  taslak,
  yolculuk,
  sonra,
}: {
  className: string;
  taslak: () => TaslakYaniti;
  yolculuk?: (() => object) | undefined;
  sonra?: () => void;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const t = taslak();
        const bitir = (v: object | null) => {
          yedekIndir(v, yolculuk?.());
          sonra?.();
        };
        // The road map has to look the draft up first; a refusal is told there.
        if (t instanceof Promise) t.then(bitir, () => {});
        else bitir(t);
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
export function YedekSatiri({
  hesapta,
  taslak,
  yolculuk,
}: {
  hesapta: boolean;
  taslak: () => TaslakYaniti;
  yolculuk?: () => object;
}) {
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [indirildi, setIndirildi] = useState(0);
  const listeVar = duzeltmeler().al().satirlar.length > 0;
  useEffect(() => {
    const t = tarihOku();
    const gun = t === null ? null : Math.floor((Date.now() - t) / 86_400_000);
    const yas = gun === null ? Y.hic : gun < 1 ? Y.bugun : Y.gun.replace('{n}', String(gun));
    const safari = /^((?!chrome|chromium|crios|fxios|android|edg).)*safari/i.test(navigator.userAgent);
    setBilgi(safari && (gun === null || gun >= 1) ? `${yas} ${Y.safari}` : yas);
  }, [indirildi]);
  return (
    <p className="kazu-yedek">
      {/* The correction list never goes to the account, so with one the age of the backup still counts. */}
      {hesapta && !listeVar ? null : <span className="kazu-soluk">{bilgi} </span>}
      <IndirDugmesi
        className="kazu-metin-dugme"
        taslak={taslak}
        yolculuk={yolculuk}
        sonra={() => setIndirildi((n) => n + 1)}
      />
    </p>
  );
}

/** A kept copy as a backup file, so it can be opened again anywhere. */
export function ayrilaniIndir(a: Ayrilan) {
  if (a.neden === 'okunamadi') return indir(a.veri);
  let taslak: Record<string, unknown> | null = null;
  try {
    taslak = JSON.parse(a.veri) as Record<string, unknown>;
  } catch {
    // kept as it was found: hand out the raw text
  }
  indir(
    taslak ? yedekOlustur(a.tur ? { taslak: null, yolculuk: taslak } : { taslak, yolculuk: null }) : a.veri,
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
