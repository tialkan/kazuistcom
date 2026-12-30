'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { preload } from 'react-dom';
import { ARALIK, HARFLER, KUM_DESEN, sahneKur, type SahneSecenek } from './sahne.ts';

/** A phone held upright gets a smaller mountain (dag-dar.avif). Its box in karsilama.css stands under the same condition. */
const TELEFON = '(max-width: 640px) and (max-aspect-ratio: 5/8)';
/** The sky and the grain where no script will add them; same addresses as in karsilama.css. */
const GOK_BETIKSIZ =
  '.kzw{--kzw-gok:url(/karsilama/gok.webp)}@media (max-aspect-ratio:5/8){.kzw{--kzw-gok:url(/karsilama/gok-dar.webp)}}.kzw>.kzw-grain{display:block!important}';
const KW = HARFLER.reduce((t, h) => t + h[0] + ARALIK, -ARALIK);

/** KAZUIST wordmark drawn by hand as server rendered SVG letters, so it paints before any script runs. */
function Kelime() {
  let ax = 0;
  return (
    <div className="kzw-kelime" style={{ aspectRatio: `${KW}/300` }}>
      {HARFLER.map((h, i) => {
        const x = ax;
        ax += h[0] + ARALIK;
        const id = `kzw-kum-${i}`;
        const boya = (p: string) =>
          h[1] === 's'
            ? { fill: 'none', stroke: p, strokeWidth: 34 }
            : { fill: p, fillRule: h[1] === 'e' ? ('evenodd' as const) : ('nonzero' as const) };
        return (
          <svg
            key={i}
            className="kzw-harf"
            viewBox={`-2 -2 ${h[0] + 4} 304`}
            style={{
              left: `${(x / KW) * 100}%`,
              width: `${((h[0] + 4) / KW) * 100}%`,
              transform: `translateY(${(h[3] / 300) * 100}%)`,
            }}
          >
            <defs>
              <pattern id={id} patternUnits="userSpaceOnUse" width="240" height="52" x={-x}>
                <rect width="240" height="52" fill="#fff" />
                <path d={KUM_DESEN} fill="none" stroke="rgba(205,150,96,.32)" strokeWidth="1.2" />
              </pattern>
            </defs>
            <path d={h[2]} {...boya(`url(#${id})`)} />
          </svg>
        );
      })}
    </div>
  );
}

/** The same letters in the top bar, IST in sun yellow. In the server's HTML, so the link is seen without scripts too. */
function Logo({ ad }: { ad: string }) {
  let ax = 0;
  return (
    <svg className="kzw-logo" viewBox={`-2 -2 ${KW + 4} 304`} role="img" aria-label={ad}>
      {HARFLER.map((h, i) => {
        const x = ax;
        ax += h[0] + ARALIK;
        const renk = i >= 4 ? '#fcd322' : '#fff';
        return (
          <path
            key={i}
            d={h[2]}
            transform={`translate(${x})`}
            {...(h[1] === 's'
              ? { fill: 'none', stroke: renk, strokeWidth: 34 }
              : { fill: renk, fillRule: h[1] === 'e' ? 'evenodd' : 'nonzero' })}
          />
        );
      })}
    </svg>
  );
}
import './karsilama.css';

/** Settles when the page has been painted; a hidden tab, or a browser that does not say so, is not waited for long. */
function ilkBoya() {
  return new Promise<void>((tamam) => {
    if (performance.getEntriesByName('first-contentful-paint').length) return tamam();
    const g = new PerformanceObserver((l) => {
      if (l.getEntriesByName('first-contentful-paint').length) son();
    });
    const son = () => {
      g.disconnect();
      clearTimeout(id);
      tamam();
    };
    const id = setTimeout(son, 1500);
    g.observe({ type: 'paint', buffered: true });
  });
}

/** Full-screen welcome scene; `ust` is the right side of the top bar, `alt` the strip at its foot, `children` sit above the scene. */
export function Sahne({
  secenek,
  logoAlt,
  ust,
  alt,
  children,
}: {
  secenek: SahneSecenek;
  logoAlt: string;
  ust?: ReactNode;
  alt?: ReactNode;
  children?: ReactNode;
}) {
  // A browser without AVIF skips these and takes dag.webp from the <picture> below.
  const dag = { as: 'image', type: 'image/avif', fetchPriority: 'high' } as const;
  preload('/karsilama/dag-dar.avif', { ...dag, media: TELEFON });
  preload('/karsilama/dag.avif', { ...dag, media: `not all and ${TELEFON}` });
  const kok = useRef<HTMLDivElement>(null);
  const { kelime, gunes, yazilar } = secenek;
  const yaziAnahtar = yazilar?.join('|') ?? '';
  useEffect(() => {
    const el = kok.current;
    if (!el) return;
    // Start the motion once the page has loaded, its first frame is on the screen and the browser is idle: the scene
    // brings its own pictures, and on a slow line they would take the bandwidth from the mountain.
    let son: (() => void) | undefined;
    const bas = () => {
      son = sahneKur(el, { kelime, gunes, yazilar: yaziAnahtar ? yaziAnahtar.split('|') : [] });
    };
    const bekle = 'requestIdleCallback' in window;
    let id = 0;
    let bitti = false;
    const sirala = async () => {
      await ilkBoya();
      if (bitti) return;
      id = bekle ? window.requestIdleCallback(bas, { timeout: 1500 }) : window.setTimeout(bas, 300);
    };
    if (document.readyState === 'complete') void sirala();
    else window.addEventListener('load', sirala, { once: true });
    return () => {
      bitti = true;
      window.removeEventListener('load', sirala);
      if (bekle) window.cancelIdleCallback(id);
      else clearTimeout(id);
      son?.();
    };
  }, [kelime, gunes, yaziAnahtar]);
  return (
    <div className="kzw" ref={kok} data-gunes={gunes}>
      {/* The sky's picture and the grain come with the motion (sahne.ts); without scripts they come now. */}
      <noscript>
        <style>{GOK_BETIKSIZ}</style>
      </noscript>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id="kzw-serap" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.004 0.09" numOctaves={2} seed={3}>
            <animate
              attributeName="baseFrequency"
              dur="14s"
              values="0.004 0.09;0.005 0.1;0.004 0.09"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale={4} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="kzw-ly kzw-tint" aria-hidden="true" />
      <div className="kzw-ly kzw-gece" aria-hidden="true" />
      <div className="kzw-ly kzw-l-ay" aria-hidden="true">
        <img className="kzw-ay" data-src="/karsilama/ay.webp" alt="" />
      </div>
      <div className="kzw-ly kzw-l-sun" aria-hidden="true">
        <img className="kzw-isin" data-src="/karsilama/isin.webp" alt="" />
        <img className="kzw-tas" data-src="/karsilama/tas.webp" alt="" />
      </div>
      <div className="kzw-ly kzw-l-cl" aria-hidden="true" />
      {/* mirage strip stays still: it is full width, so a depth shift would show its edges */}
      <div className="kzw-ly kzw-l-serap" aria-hidden="true">
        <div className="kzw-haze" />
        <div className="kzw-glow" />
      </div>
      <div className="kzw-ly kzw-l-dag" aria-hidden="true">
        <picture>
          <source srcSet="/karsilama/dag-dar.avif" type="image/avif" media={TELEFON} />
          <source srcSet="/karsilama/dag.avif" type="image/avif" />
          <img className="kzw-dag" src="/karsilama/dag.webp" alt="" fetchPriority="high" />
        </picture>
      </div>
      <canvas className="kzw-yazi" aria-hidden="true" />
      <div className="kzw-ly kzw-l-kz" aria-hidden="true">
        <div className="kzw-kazu" />
      </div>
      <div className="kzw-ly kzw-l-wm" aria-hidden="true">
        <div className="kzw-wmbox">{kelime ? <Kelime /> : null}</div>
      </div>
      <canvas className="kzw-kum" aria-hidden="true" />
      {secenek.yazilar?.length ? (
        <img className="kzw-kalem" data-src="/karsilama/kalem.webp" alt="" aria-hidden="true" />
      ) : null}
      <div className="kzw-grain" aria-hidden="true" />
      <div className="kzw-ust">
        <a href="/">
          <Logo ad={logoAlt} />
        </a>
        {ust}
      </div>
      {/* After the bar, as on the screen: the way in is the first stop of the Tab key after the logo. */}
      {children}
      {alt}
    </div>
  );
}
