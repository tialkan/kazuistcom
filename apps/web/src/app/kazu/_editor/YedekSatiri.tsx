'use client';

/** The line that tells the age of the last backup. It knows nothing of the file format, whose code brings the editor. */
import { useEffect, useState } from 'react';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { duzeltmeler } from '../_cekirdek/duzeltme.ts';
import { bosMu, konular } from '../konu/_cekirdek/konu.ts';

export const YEDEK_TARIHI = 'kazu.yedek.tarih.v1';
const Y = yazim.yedek;

/** Gives the file; a promise when its code has to be loaded first, refused when there is no new backup. */
type Indir = (taslak: object | null, yolculuk?: object) => void | Promise<void>;

const tarihOku = (): number | null => {
  try {
    const t = Date.parse(window.localStorage.getItem(YEDEK_TARIHI) ?? '');
    return Number.isNaN(t) ? null : t;
  } catch {
    return null;
  }
};

type TaslakYaniti = object | null | Promise<object | null>;

export function IndirDugmesi({
  className,
  taslak,
  yolculuk,
  indir,
  sonra,
}: {
  className: string;
  taslak: () => TaslakYaniti;
  yolculuk?: (() => object) | undefined;
  indir: Indir;
  sonra?: () => void;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const t = taslak();
        const bitir = (v: object | null) => {
          const oldu = indir(v, yolculuk?.());
          if (oldu instanceof Promise) oldu.then(sonra, () => {});
          else sonra?.();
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

/**
 * The quiet line about losing text: the age of the last backup, and nothing to worry about when the account holds a
 * copy. It scrolls with the page, so it costs the text no room on a phone.
 */
export function YedekSatiri({
  hesapta,
  taslak,
  yolculuk,
  indir,
}: {
  hesapta: boolean;
  taslak: () => TaslakYaniti;
  yolculuk?: () => object;
  indir: Indir;
}) {
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [indirildi, setIndirildi] = useState(0);
  const yalnizBurada = duzeltmeler().al().satirlar.length > 0 || !bosMu(konular().al().kayit);
  useEffect(() => {
    const t = tarihOku();
    const gun = t === null ? null : Math.floor((Date.now() - t) / 86_400_000);
    const yas = gun === null ? Y.hic : gun < 1 ? Y.bugun : Y.gun.replace('{n}', String(gun));
    const safari = /^((?!chrome|chromium|crios|fxios|android|edg).)*safari/i.test(navigator.userAgent);
    setBilgi(safari && (gun === null || gun >= 1) ? `${yas} ${Y.safari}` : yas);
  }, [indirildi]);
  return (
    <p className="kazu-yedek">
      {/* The correction list and the topic candidates never go to the account, so with them the age of the backup still counts. */}
      {hesapta && !yalnizBurada ? null : <span className="kazu-soluk">{bilgi} </span>}
      <IndirDugmesi
        className="kazu-metin-dugme"
        taslak={taslak}
        yolculuk={yolculuk}
        indir={indir}
        sonra={() => setIndirildi((n) => n + 1)}
      />
    </p>
  );
}
