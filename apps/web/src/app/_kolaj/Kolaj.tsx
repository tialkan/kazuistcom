import olcu from './olcu.json';
import './kolaj.css';

export type KolajAdi = keyof typeof olcu;

/**
 * A cut paper collage beside a page title (ADR-0043). Decoration only: empty alt, never the page's main content, low
 * fetch priority so the text paints first. Sizes come from the generator (docs/tasarim/kolaj/kolaj.py).
 */
export function Kolaj({
  ad,
  boyut = '(min-width: 60rem) 27rem, 10rem',
  className = 'kolaj',
}: {
  ad: KolajAdi;
  boyut?: string;
  className?: string;
}) {
  const [w = 0, h = 0] = olcu[ad];
  return (
    <img
      className={className}
      src={`/kolaj/${ad}-k.webp`}
      srcSet={`/kolaj/${ad}-k.webp ${Math.floor(w / 2)}w, /kolaj/${ad}.webp ${w}w`}
      sizes={boyut}
      width={w}
      height={h}
      style={{ aspectRatio: `${w} / ${h}` }}
      alt=""
      decoding="async"
      fetchPriority="low"
    />
  );
}
