import tr from '@kazuist/i18n/tr/kazu-konu.json';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { Ornek } from './Ornek.tsx';

const SIRA = Object.values(tr.sira);

/**
 * The first question as the server prints it, the same picture as KonuBulma.tsx on an empty browser. It is read while the
 * page in use is on its way; its fields are closed, because a word typed before that would be lost.
 */
export function IlkSoru() {
  const S = tr.sira.sasirtan;
  return (
    <>
      <h1>
        <span className="konu-ilerleme">
          {tr.ilerleme.replace('{n}', '1').replace('{t}', String(SIRA.length))}
        </span>{' '}
        {S.soru}
      </h1>
      <p>{S.aciklama}</p>
      <fieldset className="kazu-giris__form" disabled>
        <label className="kazu-alan">
          <span>{tr.alan.sasirtan}</span>
          <textarea rows={3} />
        </label>
        <button type="button" className="kazu-birincil konu-ileri">
          {tr.dugme.sirada}
        </button>
        <p className="konu-yollar">
          <button type="button" className="kazu-metin-dugme">
            {tr.dugme.gelmiyor}
          </button>
        </p>
      </fieldset>
      <Ornek soru="sasirtan" />
      <details className="yol-kart">
        <summary>{tr.yazdiklarim.replace('{n}', '0').replace('{t}', String(SIRA.length))}</summary>
        <ol className="konu-liste">
          {SIRA.map((s) => (
            <li key={s.kisa}>
              <button type="button" className="kazu-metin-dugme" disabled>
                {s.kisa}
              </button>
            </li>
          ))}
        </ol>
      </details>
      <p className="konu-tanitim">{tr.aciklama}</p>
      <p className="kazu-soluk konu-not">{tr.not}</p>
      {/* No field in it: a file chosen before the page can open it would be lost. */}
      <div className="konu-yedek">
        <span className="kazu-metin-dugme kazu-yedekten">{yazim.yedek.ac}</span>
      </div>
    </>
  );
}
