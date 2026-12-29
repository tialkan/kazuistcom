import type { Metadata } from 'next';
import Link from 'next/link';
import { ortak } from '@kazuist/i18n';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import { Betiksiz } from '../_bilesen/Betiksiz.tsx';
import { IlkSoru } from './_bilesen/IlkSoru.tsx';
import { KonuAcici } from './_bilesen/KonuAcici.tsx';
import '../kazu.css';
import { KONU_STILI } from './stil.ts';

export const metadata: Metadata = {
  title: tr.baslik,
  description: tr.aciklama,
  robots: { index: false, follow: false },
};

/** /kazu/konu: from "I have no topic" to one question in the student's own words. No AI, nothing leaves the browser. */
export default function KazuKonu() {
  return (
    <div className="kazu kazu-konu">
      <style dangerouslySetInnerHTML={{ __html: KONU_STILI }} />
      <header className="kazu-ust">
        <Link href="/" className="kazu-marka">
          Kazuist
        </Link>
        {/* The site's footer is under this layer. In the bar: a candidate's page may be two phone screens tall, no more. */}
        <Link href="/hukuki/uyari" className="kazu-ust__bag" prefetch={false}>
          {ortak().hukuki.belge.uyari}
        </Link>
        <Link href="/kazu/yol" className="kazu-ust__bag">
          {tr.yolHaritam}
        </Link>
      </header>
      <div className="konu-ic">
        <Betiksiz />
        <KonuAcici ilk={<IlkSoru />} metin={tr.acilis} />
      </div>
    </div>
  );
}
