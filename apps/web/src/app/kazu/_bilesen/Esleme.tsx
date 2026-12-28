'use client';

import { useRef, useState } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  altSorular,
  altSorulariAl,
  bosHucreler,
  eslemeAnahtari,
  eslemeBosu,
  eslemeSatirlari,
  HUCRELER,
  satir,
  satirSil,
  yeniSatirNo,
  type Hucre,
} from '../_cekirdek/esleme.ts';
import { alanYaz, type Yolculuk } from '../_cekirdek/yolculuk.ts';
import { doldur } from './asama-metni.ts';
import { Kapali, type Guncelle } from './AsamaParcalari.tsx';

const E = tr.yol.esleme;
const hucreNo = (no: number, h: Hucre) => `kazu-esleme-${no}-${h}`;

/** One block for each small question: under one another on a phone, side by side where there is room. */
export function Esleme({ y, guncelle }: { y: Yolculuk; guncelle: Guncelle }) {
  // A row that was emptied by hand, or just added, stays under the hand that writes in it.
  const [acilan, setAcilan] = useState<readonly number[]>([]);
  const ekleRef = useRef<HTMLButtonElement>(null);
  const nolar = [...new Set([...eslemeSatirlari(y).map((s) => s.no), ...acilan])].sort((a, b) => a - b);
  const bos = eslemeBosu(y);
  const odakla = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus());
  const ekle = () => {
    const no = yeniSatirNo(nolar);
    setAcilan((l) => [...l, no]);
    odakla(hucreNo(no, 'soru'));
  };
  const cikar = (no: number) => {
    if (
      HUCRELER.some((h) => satir(y, no)[h].trim()) &&
      !window.confirm(doldur(E.cikarOnay, { n: nolar.indexOf(no) + 1 }))
    )
      return;
    setAcilan((l) => l.filter((x) => x !== no));
    guncelle((s) => satirSil(s, no));
    ekleRef.current?.focus();
  };
  return (
    <Kapali
      baslik={E.baslik}
      {...(nolar.length ? { sayac: doldur(bos ? E.bos : E.dolu, { n: bos || nolar.length }) } : {})}
    >
      <p className="kazu-soluk">
        {E.ne} {tr.yol.soru.gitmez}
      </p>
      {nolar.map((no, i) => {
        const s = satir(y, no);
        const eksik = bosHucreler(s);
        return (
          <fieldset key={no} className="yol-esleme">
            <legend>{doldur(E.satir, { n: i + 1 })}</legend>
            {HUCRELER.map((h) => (
              <label key={h} className="kazu-alan" data-hucre={h}>
                <span>
                  {E.hucre[h]} {eksik.includes(h) ? <em>{E.hucreBos}</em> : null}
                </span>
                <textarea
                  id={hucreNo(no, h)}
                  rows={2}
                  value={s[h]}
                  onChange={(e) => {
                    const v = e.target.value;
                    setAcilan((l) => (l.includes(no) ? l : [...l, no]));
                    guncelle((o) => alanYaz(o, eslemeAnahtari(no, h), v));
                  }}
                />
              </label>
            ))}
            <button type="button" className="kazu-metin-dugme" onClick={() => cikar(no)}>
              {doldur(E.cikar, { n: i + 1 })}
            </button>
          </fieldset>
        );
      })}
      <p className="kazu-sor__eylem">
        {!nolar.length && altSorular(y).length ? (
          <button
            type="button"
            className="kazu-ikincil"
            onClick={() => {
              guncelle(altSorulariAl);
              odakla(hucreNo(1, 'veri'));
            }}
          >
            {E.al}
          </button>
        ) : null}
        <button ref={ekleRef} type="button" className="kazu-ikincil" onClick={ekle}>
          {E.ekle}
        </button>
      </p>
    </Kapali>
  );
}

/** For the Word file: a line for each cell, and an empty one says that it is. */
export function eslemeMetni(y: Yolculuk): [string, string][] {
  const satirlar = eslemeSatirlari(y).map((s, i) =>
    HUCRELER.map((h) => {
      const v = s[h].trim().replace(/\s*\n\s*/g, ' ') || E.hucreBos;
      return h === 'soru' ? `${i + 1}. ${v}` : `${E.hucre[h]} ${v}`;
    }).join('\n'),
  );
  return satirlar.length ? [[E.word, satirlar.join('\n')]] : [];
}
