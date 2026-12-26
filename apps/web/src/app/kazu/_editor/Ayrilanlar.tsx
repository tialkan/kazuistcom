'use client';

import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import type { Ayrilan } from './depo.ts';

/** The title of a draft, the research question of a journey. */
const baslikOf = (a: Ayrilan) => {
  try {
    const v = JSON.parse(a.veri) as { baslik?: unknown; alanlar?: Record<string, unknown> };
    return String((a.tur ? v.alanlar?.['konu.soru'] : v.baslik) ?? '').trim();
  } catch {
    return '';
  }
};

/** The copies that were kept apart (depo.ts): drafts on the start screen, journeys on the road map, never both. Writing one to a file needs the backup code. */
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
  const [ilk] = liste;
  if (!ilk) return null;
  const A = ilk.tur ? { ...yazim.ayrilan, ...yazim.ayrilan.yol } : yazim.ayrilan;
  const an = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short' });
  return (
    <section className="kazu-ayrilan" aria-labelledby="kazu-ayrilan-baslik">
      <h2 id="kazu-ayrilan-baslik">{A.baslik}</h2>
      <p className="kazu-soluk">{A.aciklama}</p>
      <ul>
        {liste.map((a) => (
          <li key={a.no}>
            <p>
              <strong>{baslikOf(a) || adsiz}</strong>{' '}
              <small className="kazu-soluk">
                {A.neden[a.neden]} · {an.format(new Date(a.tarih))}
              </small>
            </p>
            <p className="kazu-sor__eylem">
              {a.neden === 'okunamadi' ? null : (
                <button type="button" className="kazu-ikincil" onClick={() => onAc(a)}>
                  {A.ac}
                </button>
              )}
              <button
                type="button"
                className="kazu-ikincil"
                onClick={() => void import('./Koruma.tsx').then((m) => m.ayrilaniIndir(a))}
              >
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
