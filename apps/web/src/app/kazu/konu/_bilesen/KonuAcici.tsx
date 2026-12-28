'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

type Modul = typeof import('./KonuBulma.tsx');

/** What the reader had open and where the focus was, taken just before the page in use replaces the first question. */
interface Yer {
  baslik: string;
  acik: boolean[];
  /** Index of the focused summary; -1 when the focus was elsewhere in the box, null when it was outside. */
  odak: number | null;
}

const ozetler = (kutu: HTMLElement) => [...kutu.querySelectorAll('details')];

function yeri(kutu: HTMLElement): Yer {
  const d = ozetler(kutu);
  const odakta = document.activeElement;
  return {
    baslik: kutu.querySelector('h1')?.textContent ?? '',
    acik: d.map((x) => x.open),
    odak: kutu.contains(odakta) ? d.findIndex((x) => x.querySelector('summary') === odakta) : null,
  };
}

/**
 * Runs `f` once, when the browser reports that the page has been painted. Animation frames are not enough: on a busy
 * phone they run before the picture is on the screen. The timer is for a paint that is never reported.
 */
function ilkBoyamadanSonra(f: () => void): () => void {
  // A page in the background paints nothing, so there is no paint to wait for.
  if (document.hidden || !PerformanceObserver.supportedEntryTypes.includes('paint')) {
    f();
    return () => {};
  }
  const birak = () => {
    clearTimeout(sayac);
    gozcu.disconnect();
  };
  const basla = () => {
    birak();
    f();
  };
  const gozcu = new PerformanceObserver((liste) => {
    if (liste.getEntriesByName('first-contentful-paint').length) basla();
  });
  const sayac = setTimeout(basla, 3000);
  gozcu.observe({ type: 'paint', buffered: true });
  return birak;
}

/**
 * Opens the page in use once the first question is on the screen. The record with its tab protection, all seven questions
 * and the list are not needed to read it, and their bytes slowed the scripts LCP waits for on a phone.
 */
export function KonuAcici({
  ilk,
  metin,
}: {
  /** The first question, rendered by the server. */
  ilk: ReactNode;
  metin: { hata: string; yeniden: string };
}) {
  const [modul, setModul] = useState<Modul | null>(null);
  const [hata, setHata] = useState(false);
  const kutu = useRef<HTMLDivElement>(null);
  const yer = useRef<Yer | null>(null);

  const yukle = () => {
    setHata(false);
    import('./KonuBulma.tsx').then(
      (m) => {
        if (kutu.current) yer.current = yeri(kutu.current);
        setModul(m);
      },
      () => setHata(true),
    );
  };
  useEffect(() => ilkBoyamadanSonra(yukle), []);

  useLayoutEffect(() => {
    const once = yer.current;
    const el = kutu.current;
    if (!modul || !once || !el) return;
    yer.current = null;
    const h1 = el.querySelector('h1');
    const d = ozetler(el);
    // A record in this browser may open another screen; only the same question gets its open parts back.
    const ayni = h1?.textContent === once.baslik && d.length === once.acik.length;
    if (ayni) d.forEach((x, i) => (x.open = once.acik[i] ?? false));
    if (once.odak === null) return;
    const ozet = ayni ? d[once.odak]?.querySelector('summary') : null;
    (ozet ?? h1)?.focus();
  }, [modul]);

  return (
    <div ref={kutu}>
      {modul ? (
        <modul.KonuBulma />
      ) : (
        <>
          <div role="alert">
            {hata ? (
              <div className="konu-uyari">
                <p>{metin.hata}</p>
                <button type="button" className="kazu-ikincil" onClick={yukle}>
                  {metin.yeniden}
                </button>
              </div>
            ) : null}
          </div>
          {ilk}
        </>
      )}
    </div>
  );
}
