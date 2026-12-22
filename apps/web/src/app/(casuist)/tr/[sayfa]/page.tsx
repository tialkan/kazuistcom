import { notFound } from 'next/navigation';
import { CasuistSayfa, casuistMetadata } from '../../_bilesen/CasuistSayfa.tsx';
import { trSayfalari } from '../../_bilesen/veri.ts';

type Props = { params: Promise<{ sayfa: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => trSayfalari.map((sayfa) => ({ sayfa }));

/**
 * The page is rendered on demand (the root layout reads the request), so `dynamicParams = false` alone does
 * not stop an unknown slug: it is a 404, as in /hukuki/[belge].
 */
function anahtar(sayfa: string) {
  const bilinen = trSayfalari.find((s) => s === sayfa);
  if (!bilinen) notFound();
  return `tr/${bilinen}` as const;
}

export async function generateMetadata({ params }: Props) {
  return casuistMetadata(anahtar((await params).sayfa));
}

export default async function TrSayfa({ params }: Props) {
  return <CasuistSayfa anahtar={anahtar((await params).sayfa)} />;
}
