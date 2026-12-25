'use client';

import { Fragment, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from 'react';
import { durak, sonraki } from './arac.ts';

export interface Arac {
  ad: string;
  /** Shown in place of the name, which stays the accessible one and must hold this text (WCAG 2.5.3). */
  yazi?: string;
  /** A visible label for the group this tool starts. */
  grup?: string;
  yap: () => void;
  /** Only for tools that switch something on and off. */
  basili?: boolean;
  kapali?: boolean;
  ipucu?: string;
  kisayol?: string;
  /** Starts a new group. */
  ayrac?: boolean;
}

export interface AracOdagi {
  /** Focus on the tool used last. */
  odakla(): void;
}

/** The formatting toolbar. On a narrow screen it is one row that scrolls sideways (kazu.css). */
export function AracCubugu({
  etiket,
  araclar,
  onCik,
  ref,
}: {
  etiket: string;
  araclar: readonly Arac[];
  /** Escape: back to the text. */
  onCik: () => void;
  ref?: Ref<AracOdagi>;
}) {
  const dugmeler = useRef<(HTMLButtonElement | null)[]>([]);
  const [son, setSon] = useState(0);
  const kapali = araclar.map((a) => !!a.kapali);
  const sekme = durak(kapali, son);
  useImperativeHandle(ref, () => ({ odakla: () => dugmeler.current[sekme]?.focus() }), [sekme]);
  const tus = (e: KeyboardEvent) => {
    // Alt and an arrow is the browser's own "back".
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'Escape') return onCik();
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
          {a.grup ? (
            <span className="kazu-arac__grup" aria-hidden="true">
              {a.grup}
            </span>
          ) : null}
          <button
            ref={(b) => {
              dugmeler.current[i] = b;
            }}
            type="button"
            tabIndex={i === sekme ? 0 : -1}
            aria-pressed={a.basili}
            aria-keyshortcuts={a.kisayol}
            title={a.ipucu ?? a.ad}
            aria-label={a.yazi ? a.ad : undefined}
            disabled={a.kapali}
            onFocus={() => setSon(i)}
            onClick={a.yap}
          >
            {a.yazi ?? a.ad}
          </button>
        </Fragment>
      ))}
    </div>
  );
}
