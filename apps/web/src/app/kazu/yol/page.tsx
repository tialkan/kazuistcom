import type { Metadata } from 'next';
import Link from 'next/link';
import tr from '@kazuist/i18n/tr/kazu.json';
import { Betiksiz } from '../_bilesen/Betiksiz.tsx';
import { kurVerisi } from '../_bilesen/kur-verisi.ts';
import { Tanitim } from '../_bilesen/Tanitim.tsx';
import { Yol } from '../_bilesen/Yol.tsx';
import { kazuHesabiAcik, kazuYorumuAcik } from '../../(kabuk)/_kabuk/yayin.ts';
import { Kolaj } from '../../_kolaj/Kolaj.tsx';
import '../kazu.css';

const Y = tr.yol;

export const metadata: Metadata = {
  title: Y.baslik,
  description: Y.aciklama,
};

/** /kazu/yol: the thesis journey, from choosing an advisor to the defence (ADR-0041). */
export default function KazuYol() {
  return (
    <div className="kazu kazu-yol">
      <header className="kazu-ust">
        <Link href="/" className="kazu-marka">
          Kazuist
        </Link>
        <Link href="/kazu" className="kazu-ust__bag">
          {Y.masa}
        </Link>
      </header>
      <div className="kazu-yol__ic">
        <h1>{Y.baslik}</h1>
        <p className="kazu-soluk">{Y.aciklama}</p>
        <Betiksiz />
        <Yol
          hesapAcik={kazuHesabiAcik()}
          yorumAcik={kazuYorumuAcik()}
          veri={kurVerisi()}
          metin={{ hesap: tr.hesap.ac, ...Y.yukleme, yedekAc: Y.yedek.ac, yedekHata: Y.yedek.hata }}
          tanitim={
            <>
              <Tanitim metin={Y.tanitim} />
              <Kolaj ad="yol" className="kolaj kazu-kolaj" boyut="(min-width: 60rem) 34rem, 10rem" sonra />
            </>
          }
        />
      </div>
    </div>
  );
}
