import olcu from './olcu.json';

export type KolajAdi = keyof typeof olcu;

/**
 * A cut paper collage beside a page title (ADR-0043). Decoration only: empty alt, never the page's main content, low
 * fetch priority so the text paints first. Sizes come from the generator (docs/tasarim/kolaj/kolaj.py), the
 * styles with the shell, which is on every page (kabuk.css).
 */
export function Kolaj({
  ad,
  boyut = '(min-width: 60rem) 27rem, 10rem',
  className = 'kolaj',
  sonra = false,
}: {
  ad: KolajAdi;
  boyut?: string;
  className?: string;
  /** Below the first screen on a phone: load it only when it comes near. */
  sonra?: boolean;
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
      loading={sonra ? 'lazy' : undefined}
      fetchPriority="low"
    />
  );
}
