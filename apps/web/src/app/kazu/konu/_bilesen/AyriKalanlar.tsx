'use client';

import tr from '@kazuist/i18n/tr/kazu-konu.json';
import { kalanKullan, kalanSil, SORULAR, soruAlanlari, type KonuKaydi } from '../_cekirdek/konu.ts';
import type { Degistir } from './KonuBulma.tsx';

const K = tr.kalan;

/** Sentences that lost their place, until the student uses or deletes them. */
export function AyriKalanlar({ kayit, degistir }: { kayit: KonuKaydi; degistir: Degistir }) {
  if (!kayit.kalanlar.length) return null;
  return (
    <details className="yol-kart">
      <summary>{K.baslik.replace('{n}', String(kayit.kalanlar.length))}</summary>
      <ul className="konu-liste">
        {kayit.kalanlar.map((x) => {
          const soru = SORULAR.find((s) => soruAlanlari(s).includes(x.alan)) ?? 'soru';
          return (
            <li key={x.id}>
              <small className="kazu-soluk">
                {tr.sira[soru].kisa}, {K[x.neden]}
              </small>
              <span>{x.metin}</span>
              <span className="konu-yollar">
                {kayit.adaylar.some((a) => a.id === x.aday) ? (
                  <button
                    type="button"
                    className="kazu-metin-dugme"
                    onClick={() => degistir((k) => kalanKullan(k, x.id))}
                  >
                    {K.kullan}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="kazu-metin-dugme"
                  onClick={() => degistir((k) => kalanSil(k, x.id))}
                >
                  {K.sil}
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
