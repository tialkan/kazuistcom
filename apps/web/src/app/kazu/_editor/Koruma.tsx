'use client';

/** What the student sees of the protections of a draft: who is writing, where the copies are, how to keep one. */
import type { ComponentProps } from 'react';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { duzeltmeler } from '../_cekirdek/duzeltme.ts';
import { yerelKopya } from '../_cekirdek/hesap.ts';
import { kayitlar } from '../_cekirdek/yz-kayit.ts';
import type { Ayrilan } from './depo.ts';
import { YOL_ANAHTARI } from '../_bilesen/yol-anahtari.ts';
import { konuYedegi } from '../konu/_cekirdek/konu-yedegi.ts';
import { yedekAdi, yedekOlustur } from './yedek.ts';
import { IndirDugmesi, YedekSatiri as Satir, YEDEK_TARIHI } from './YedekSatiri.tsx';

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

/**
 * The draft given, with the thesis journey, the topic candidates, the correction list and the AI use list of this
 * browser, as one file.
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
      ...konuYedegi(),
    }),
  );
  if (!tam) return;
  try {
    window.localStorage.setItem(YEDEK_TARIHI, new Date().toISOString());
  } catch {
    // full storage: the file was still downloaded
  }
}

/** Storage refused the newest text. Stays at the top of the desk until a save succeeds. */
export function DoluUyarisi({ dolu, taslak }: { dolu: boolean; taslak: () => object }) {
  return (
    <div role="alert">
      {dolu ? (
        <div className="kazu-yedek kazu-yedek--dolu">
          <p>{Y.dolu}</p>
          <IndirDugmesi className="kazu-ikincil" taslak={taslak} indir={yedekIndir} />
        </div>
      ) : null}
    </div>
  );
}

/** The line about backups for pages that have the editor loaded (YedekSatiri.tsx). */
export const YedekSatiri = (p: Omit<ComponentProps<typeof Satir>, 'indir'>) => (
  <Satir {...p} indir={yedekIndir} />
);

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
