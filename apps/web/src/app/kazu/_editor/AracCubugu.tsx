'use client';

import {
  Fragment,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type Ref,
} from 'react';
import { durak, sonraki } from './arac.ts';
import { DAR, darEkran } from './gorunen-alan.ts';

export interface Arac {
  ad: string;
  /** Shown in place of the name, which stays the accessible one and must hold this text (WCAG 2.5.3). */
  yazi?: string;
  /** On a narrow screen behind "more", so that the tools of a beginner are in sight without scrolling sideways. */
  ek?: boolean;
  yap: () => void;
  /** Only for tools that switch something on and off. */
  basili?: boolean;
  kapali?: boolean;
  ipucu?: string;
  kisayol?: string;
  /** Starts a new group. */
  ayrac?: boolean;
  /** The tool opens or closes a part of the bar. */
  acik?: boolean;
}

const daralinca = (cb: () => void) => {
  const m = window.matchMedia(DAR);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

export interface AracOdagi {
  /** Focus on the tool used last. */
  odakla(): void;
}

/** The formatting toolbar. On a narrow screen it is one short row, and the rest opens under it. */
export function AracCubugu({
  etiket,
  araclar: hepsi,
  fazla,
  onCik,
  ref,
}: {
  etiket: string;
  araclar: readonly Arac[];
  /** The two wordings of the button that shows the rest on a narrow screen. */
  fazla: { ac: string; kapat: string };
  /** Escape: back to the text. */
  onCik: () => void;
  ref?: Ref<AracOdagi>;
}) {
  const dar = useSyncExternalStore(daralinca, darEkran, () => false);
  const [acik, setAcik] = useState(false);
  const araclar: readonly Arac[] = dar
    ? [
        ...hepsi.filter((a) => !a.ek),
        {
          ad: acik ? fazla.kapat : fazla.ac,
          acik,
          // Nothing to open while every tool is off.
          kapali: hepsi.every((a) => a.kapali),
          yap: () => setAcik(!acik),
        },
        ...(acik ? hepsi.filter((a) => a.ek) : []),
      ]
    : hepsi;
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
        <Fragment key={a.acik === undefined ? a.ad : 'fazla'}>
          {a.ayrac ? <span className="kazu-ayrac" /> : null}
          <button
            ref={(b) => {
              dugmeler.current[i] = b;
            }}
            type="button"
            tabIndex={i === sekme ? 0 : -1}
            aria-pressed={a.basili}
            aria-expanded={a.acik}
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
