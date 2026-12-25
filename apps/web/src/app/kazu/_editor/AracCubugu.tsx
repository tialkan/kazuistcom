'use client';

import { Fragment, useRef, useState, type KeyboardEvent } from 'react';
import { durak, sonraki } from './arac.ts';

export interface Arac {
  ad: string;
  yap: () => void;
  /** Only for tools that switch something on and off. */
  basili?: boolean;
  kapali?: boolean;
  ipucu?: string;
  kisayol?: string;
  /** Starts a new group. */
  ayrac?: boolean;
}

/** The formatting toolbar. On a narrow screen it is one row that scrolls sideways (kazu.css). */
export function AracCubugu({ etiket, araclar }: { etiket: string; araclar: readonly Arac[] }) {
  const dugmeler = useRef<(HTMLButtonElement | null)[]>([]);
  const [son, setSon] = useState(0);
  const kapali = araclar.map((a) => !!a.kapali);
  const sekme = durak(kapali, son);
  const tus = (e: KeyboardEvent) => {
    // Alt and an arrow is the browser's own "back".
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const simdi = dugmeler.current.indexOf(document.activeElement as HTMLButtonElement);
    const yeni = simdi < 0 ? null : sonraki(e.key, simdi, kapali);
    if (yeni === null) return;
    e.preventDefault();
    dugmeler.current[yeni]?.focus();
  };
  return (
    <div className="kazu-arac" role="toolbar" aria-label={etiket} onKeyDown={tus}>
      {araclar.map((a, i) => (
        <Fragment key={a.ad}>
          {a.ayrac ? <span className="kazu-ayrac" /> : null}
          <button
            ref={(b) => {
              dugmeler.current[i] = b;
            }}
            type="button"
            tabIndex={i === sekme ? 0 : -1}
            aria-pressed={a.basili}
            aria-keyshortcuts={a.kisayol}
            title={a.ipucu ?? a.ad}
            disabled={a.kapali}
            onFocus={() => setSon(i)}
            onClick={a.yap}
          >
            {a.ad}
          </button>
        </Fragment>
      ))}
    </div>
  );
}
