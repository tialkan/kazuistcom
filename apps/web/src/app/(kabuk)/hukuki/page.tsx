import type { Metadata } from 'next';
import Link from 'next/link';
import { ortak } from '@kazuist/i18n';
import { gorunenBelgeler } from '../_kabuk/yayin.ts';
import { Kolaj } from '../../_kolaj/Kolaj.tsx';

const t = ortak();
export const metadata: Metadata = { title: t.hukuki.baslik, description: t.hukuki.giris };

export default function HukukiDizin() {
  return (
    <div className="sayfa">
      <header className="sayfa-ust">
        <h1>{t.hukuki.baslik}</h1>
        <p className="sayfa-ust__giris">{t.hukuki.giris}</p>
        <Kolaj ad="hukuki" />
      </header>
      <ul className="belge-listesi">
        {gorunenBelgeler().map((b) => (
          <li key={b}>
            <Link href={`/hukuki/${b}`}>{t.hukuki.belge[b]}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
