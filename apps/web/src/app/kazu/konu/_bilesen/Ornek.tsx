import tr from '@kazuist/i18n/tr/kazu-konu.json';
import type { Soru } from '../_cekirdek/konu.ts';

/** Good and weak examples of one question, closed until asked for. Used by the server and by the page in use. */
export function Ornek({ soru }: { soru: Soru }) {
  const S = tr.sira[soru];
  return (
    <details className="yol-kart">
      <summary>{tr.ornek.ac}</summary>
      <p className="kazu-soluk">{tr.ornek.not}</p>
      <dl className="konu-ornek">
        {(Object.keys(tr.ornek.alan) as (keyof typeof tr.ornek.alan)[]).map((a) => (
          <div key={a}>
            <dt>
              {tr.ornek.iyi}, {tr.ornek.alan[a]}
            </dt>
            <dd>{S.iyi[a]}</dd>
          </div>
        ))}
        <div>
          <dt>{tr.ornek.zayif}</dt>
          <dd>
            {S.zayif} <em>{S.neden}</em>
          </dd>
        </div>
      </dl>
    </details>
  );
}
