import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import tr from '@kazuist/i18n/tr/kazu.json';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { Betiksiz } from './_bilesen/Betiksiz.tsx';
import { TARIH, type Tur } from './_bilesen/taslak.ts';
import { Tanitim } from './_bilesen/Tanitim.tsx';
import { YazimMasasi, type GirisMetni } from './_bilesen/YazimMasasi.tsx';
import { kazuHesabiAcik, kazuYorumuAcik } from '../(kabuk)/_kabuk/yayin.ts';
import { Kolaj } from '../_kolaj/Kolaj.tsx';
import './kazu.css';

// Linked from the home page and the shell; no index until launch.
export const metadata: Metadata = {
  title: tr.baslik,
  description: tr.aciklama,
};

/** The on-screen keyboard shrinks the page instead of covering it; older iOS is handled in _editor/gorunen-alan.ts. */
export const viewport: Viewport = { interactiveWidget: 'resizes-content' };

/** The start screen offers the thesis first: the product is built around it (ADR-0041). */
const TURLER = (Object.keys(tr.iskelet) as Tur[]).sort((a, b) => Number(b === 'tez') - Number(a === 'tez'));

const G = tr.giris;
// Field by field: what is listed here is sent to every visitor.
const metin: GirisMetni = {
  soru: G.soru,
  alt: G.alt,
  turler: TURLER.map((t) => [t, G.tur[t]] as const),
  kayitli: G.kayitli,
  adsizTur: G.adsizTur,
  adsiz: G.adsiz,
  konu: G.konu,
  devam: G.devam,
  yolAlt: G.yolAlt,
  yol: G.yol,
  dogrudan: G.dogrudan,
  baslikEtiket: G.baslikEtiket,
  baslikIpucu: G.baslikIpucu,
  basla: G.basla,
  yoldan: G.yoldan,
  aciliyor: G.aciliyor,
  acilamadi: G.acilamadi,
  hesap: tr.hesap.ac,
  yedek: yazim.yedek.ac,
  silOnay: yazim.ayrilan.silOnay,
  donuyor: yazim.giris.donuyor,
  yeni: yazim.giris.yeni,
  kelime: yazim.giris.kelime,
  sonKayit: yazim.giris.sonKayit,
  bozuk: yazim.giris.bozuk,
  okunamadi: yazim.giris.okunamadi,
  indir: yazim.yedek.indir,
};

/**
 * Before the first paint: a draft was saved here, so kazu.css keeps room for its card and nothing moves when the card
 * arrives.
 */
const KART_YERI = `try{if(localStorage.getItem('${TARIH}'))document.documentElement.setAttribute('data-kazu-taslak','')}catch(e){}`;

/** /kazu: every writing job starts here (ADR-0040). A plain text tool, no scene. */
export default async function Kazu() {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <>
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: KART_YERI }} />
      <YazimMasasi
        hesapAcik={kazuHesabiAcik()}
        yorumAcik={kazuYorumuAcik()}
        metin={metin}
        betiksiz={<Betiksiz />}
        tanitim={
          <>
            <Tanitim metin={tr.tanitim} yorum={kazuYorumuAcik()} />
            <Kolaj ad="kazu" className="kolaj kazu-kolaj" boyut="(min-width: 60rem) 34rem, 10rem" sonra />
          </>
        }
      />
    </>
  );
}
