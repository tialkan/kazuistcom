import type { Metadata } from 'next';
import Link from 'next/link';
import { ortak } from '@kazuist/i18n';
import { Sahne } from './_karsilama/Sahne.tsx';

const t = ortak().karsilama;

// The home title already carries the brand, so it skips the "%s | Kazuist" template of the root layout.
export const metadata: Metadata = { title: { absolute: t.baslik }, description: t.aciklama };

/**
 * Welcome screen: one scene, what Kazuist is and for whom on a slip of paper, and the way into the product. The countdown stays a quiet link until the owner decides
 * about the /lansman page (docs/yol-haritasi.md, section 6).
 */
export default function Home() {
  return (
    <Sahne
      secenek={{ kelime: true, gunes: 'kaydir', yazilar: Object.values(t.yazilar) }}
      logoAlt={t.logo}
      ust={
        <nav className="kzw-yollar" aria-label={t.yollar}>
          <Link className="kzw-cta" href="/lansman">
            {t.cta}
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
