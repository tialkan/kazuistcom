import type { Metadata } from 'next';
import Link from 'next/link';
import { ortak } from '@kazuist/i18n';
import { Sahne } from './_karsilama/Sahne.tsx';
import { Yollar } from './_karsilama/Yollar.tsx';

const o = ortak();
const t = o.karsilama;

// The home title already carries the brand, so it skips the "%s | Kazuist" template of the root layout.
export const metadata: Metadata = { title: { absolute: t.baslik }, description: t.aciklama };

/**
 * Welcome screen: one scene, what Kazuist is, for whom and what works without a key on a slip of paper, and the two ways
 * in: the thesis journey, then the desk. The shell is hidden under the scene (karsilama.css), so the legal texts and the
 * particulars stand at its foot. The countdown on /lansman is over and nothing links to it; what becomes of that page is
 * the owner's decision (docs/yol-haritasi.md, section 6).
 */
export default function Home() {
  return (
    <Sahne
      secenek={{ kelime: true, gunes: 'kaydir', yazilar: Object.values(t.yazilar) }}
      logoAlt={t.logo}
      ust={<Yollar metin={{ yollar: t.yollar, yol: t.yol, basla: t.basla, devam: t.devam }} />}
      alt={
        <nav className="kzw-alt" aria-label={t.alt.etiket}>
          <ul>
            {(
              [
                ['/rehberler', o.gezinme.sekme.rehberler],
                ['/fiyatlar', o.gezinme.fiyatlar],
                ['/hukuki/aydinlatma', t.alt.aydinlatma],
                ['/hukuki/gizlilik', t.alt.gizlilik],
                ['/hukuki/kosullar', t.alt.kosullar],
                ['/hukuki/cerezler', t.alt.cerezler],
                ['/hukuki/uyari', t.alt.kunye],
              ] as const
            ).map(([href, ad]) => (
              <li key={href}>
                {/* Seldom followed: nothing is fetched ahead for them on a phone. */}
                <Link href={href} prefetch={false}>
                  {ad}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      }
    >
      <div className="kzw-soz">
        <h1>{t.soz.baslik}</h1>
        <p>{t.soz.metin}</p>
        <p>{o.anahtarsiz}</p>
        <p>
          <Link href="/kazu/konu" prefetch={false} className="kzw-konu">
            {t.konu}
          </Link>
        </p>
      </div>
    </Sahne>
  );
}
