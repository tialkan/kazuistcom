import type { Metadata } from 'next';
import Link from 'next/link';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import { Betiksiz } from '../_bilesen/Betiksiz.tsx';
import { KonuBulma } from './_bilesen/KonuBulma.tsx';
import './konu.css';

export const metadata: Metadata = {
  title: tr.baslik,
  description: tr.aciklama,
  robots: { index: false, follow: false },
};

/** /kazu/konu: from "I have no topic" to one question in the student's own words. No AI, nothing leaves the browser. */
export default function KazuKonu() {
  return (
    <div className="kazu kazu-konu">
      <header className="kazu-ust">
        <Link href="/" className="kazu-marka">
          Kazuist
        </Link>
        <Link href="/kazu/yol" className="kazu-ust__bag">
          {tr.yolHaritam}
        </Link>
      </header>
      <div className="konu-ic">
        <Betiksiz />
        <KonuBulma />
      </div>
    </div>
  );
}
