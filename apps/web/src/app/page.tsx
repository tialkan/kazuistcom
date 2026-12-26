import type { Metadata } from 'next';
import Link from 'next/link';
import { ortak } from '@kazuist/i18n';
import { Sahne } from './_karsilama/Sahne.tsx';

const t = ortak().karsilama;

// The home title already carries the brand, so it skips the "%s | Kazuist" template of the root layout.
export const metadata: Metadata = { title: { absolute: t.baslik }, description: t.aciklama };

/**
 * Welcome screen: one scene, what Kazuist is and for whom on a slip of paper, and the two ways in: write (the desk) or see
 * the way (the thesis journey). The countdown on /lansman is over and nothing links to it; what becomes of that page is
 * the owner's decision (docs/yol-haritasi.md, section 6).
 */
export default function Home() {
  return (
    <Sahne
      secenek={{ kelime: true, gunes: 'kaydir', yazilar: Object.values(t.yazilar) }}
      logoAlt={t.logo}
      ust={
        <nav className="kzw-yollar" aria-label={t.yollar}>
          <Link className="kzw-yol" href="/kazu/yol">
            {t.yol}
          </Link>
          <Link className="kzw-basla" href="/kazu">
            {t.basla}
          </Link>
        </nav>
      }
    >
      <div className="kzw-soz">
        <h1>{t.soz.baslik}</h1>
        <p>{t.soz.metin}</p>
      </div>
    </Sahne>
  );
}
