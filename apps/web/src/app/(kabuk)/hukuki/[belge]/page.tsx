import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ortak } from '@kazuist/i18n';
import { BosDurum } from '@kazuist/ui';
import { HukukiGovde } from '../../_hukuki/HukukiGovde.tsx';
import { gosterimKipi, hukukiMetin, hukukiMetinler } from '../../_hukuki/yukle.ts';
import { hukukiBelgeler } from '../../_kabuk/rotalar.ts';
import { belgeGizli } from '../../_kabuk/yayin.ts';

const t = ortak();
export const dynamicParams = false;
/** Footer documents plus every content/hukuki/tr text routed under /hukuki (runs the build gate). */
export const generateStaticParams = () => {
  const icerik = hukukiMetinler('tr')
    .filter((m) => m.fm.route.startsWith('/hukuki/'))
    .map((m) => m.fm.slug);
  return [...new Set<string>([...hukukiBelgeler, ...icerik])].map((belge) => ({ belge }));
};
/**
 * The page is rendered on demand (the shell reads the session), so `dynamicParams = false` alone does not
 * stop an unknown or removed slug (for example the former /hukuki/topluluk, ADR-0031): it is a 404, and so is a text
 * about accounts while there are none.
 */
const bilinenMi = (belge: string) =>
  !belgeGizli(belge) && generateStaticParams().some((p) => p.belge === belge);

const belgeAdi = (b: string) => (t.hukuki.belge as Record<string, string>)[b];

type Gosterim = { tur: 'metin'; taslak: boolean; baslik: string } | { tur: 'hazirlaniyor'; baslik: string };

/**
 * Decision per ADR-0023 (legalRenderMode): publishable text renders; in staging and development a draft
 * renders with the TASLAK band and noindex; in production a draft never renders and the noindex "in preparation" state
 * is shown. The text Casuist published before is no stand-in: it does not describe today's product
 * (docs/istekler/hukuk-uyum-hesapsiz-kip.md, item 2).
 */
function gosterim(belge: string): Gosterim {
  const m = hukukiMetin('tr', belge);
  const baslik = m?.fm.title ?? belgeAdi(belge) ?? belge;
  if (m) {
    const kip = gosterimKipi(m);
    if (kip !== 'gizli') return { tur: 'metin', taslak: kip === 'taslak_bandi', baslik };
  }
  return { tur: 'hazirlaniyor', baslik };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ belge: string }>;
}): Promise<Metadata> {
  const { belge } = await params;
  if (!bilinenMi(belge)) notFound();
  const g = gosterim(belge);
  const noindex = g.tur === 'hazirlaniyor' || (g.tur === 'metin' && g.taslak);
  return {
    title: g.baslik,
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function HukukiBelgeSayfasi({ params }: { params: Promise<{ belge: string }> }) {
  const { belge } = await params;
  if (!bilinenMi(belge)) notFound();
  const g = gosterim(belge);
  const m = hukukiMetin('tr', belge);
  if (g.tur === 'metin' && m) return <HukukiGovde metin={m} taslak={g.taslak} />;
  return (
    <div className="sayfa">
      <header className="sayfa-ust">
        <p className="ust-etiket">{t.hukuki.ust}</p>
        <h1>{g.baslik}</h1>
      </header>
      <BosDurum
        baslik={t.hukuki.hazirlaniyor}
        aciklama={<p>{t.hukuki.hazirlaniyorAciklama}</p>}
        eylem={<Link href="/hukuki">{t.hukuki.baslik}</Link>}
      />
    </div>
  );
}
