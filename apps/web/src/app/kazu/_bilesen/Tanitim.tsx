import Link from 'next/link';
import { ortak } from '@kazuist/i18n';

/**
 * What Kazu is and is not, in the server's HTML: the first page a beginner reads says it before any script runs. It
 * has no state, so the pages pass it to the client components as a node.
 */
export function Tanitim({
  metin,
  yorum = false,
}: {
  metin: { etiket: string } & Record<string, unknown>;
  /** Kazu's comments are open: only then does a text speak of them. */
  yorum?: boolean;
}) {
  const bolumler = Object.entries(metin).filter(
    (g): g is [string, { baslik: string; metin: string; yorum?: string }] => typeof g[1] === 'object',
  );
  return (
    <section className="kazu-tanitim" aria-label={metin.etiket}>
      {bolumler.map(([k, b]) => (
        <div key={k}>
          <h2>{b.baslik}</h2>
          <p>
            {b.metin} {yorum ? b.yorum : null}
          </p>
        </div>
      ))}
      {/* Who publishes the site: this layer covers the footer that carries the link on the other pages. */}
      <p>
        <Link href="/hukuki/uyari" prefetch={false}>
          {ortak().hukuki.belge.uyari}
        </Link>
      </p>
    </section>
  );
}
