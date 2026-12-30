import type { Metadata } from 'next';
import { platformAiAvailable } from '@kazuist/ai-gateway/config';
import { ortak } from '@kazuist/i18n';
import byok from '@kazuist/i18n/tr/byok.json' with { type: 'json' };
import { Dugme, Tablo } from '@kazuist/ui';
import { odemeAcik } from '@/server/billing/acik';
import { gorunenPlanlar, islemler, paketler, promosyonVar, type Teklif } from './fiyatlar.ts';
import { kazuYorumuAcik, modulGorunur } from '../_kabuk/yayin.ts';
import styles from './fiyatlar.module.css';
import { Kolaj } from '../../_kolaj/Kolaj.tsx';

const t = ortak();
const f = t.fiyatlar;

export const generateMetadata = (): Metadata => ({
  title: f.baslik,
  description: odemeAcik()
    ? f.aciklama
    : [f.kapali.aciklama, ...(kazuYorumuAcik() ? [f.kapali.aciklamaYorum] : [])].join(' '),
});

/**
 * Sales and platform AI are read per request on the server, so turning either on needs no rebuild and no setting
 * reaches the browser. While nothing is sold (K-09) the page says only what is free and what is optional; the plans,
 * packages and rules of plan 4.2-4.4 come with the sales.
 */
export default function FiyatlarSayfasi() {
  return odemeAcik() ? <SatisAcik /> : <SatisKapali />;
}

function SatisKapali() {
  const k = f.kapali;
  // The daily allowance is a sourced summary: it needs the platform AI and /ara.
  const gunluk = platformAiAvailable() && modulGorunur('ara');
  const yorum = kazuYorumuAcik();
  return (
    <div className="sayfa">
      <header className="sayfa-ust">
        <h1>{f.baslik}</h1>
        {yorum ? (
          <p className="sayfa-ust__giris">
            {t.anahtarsiz} {t.yorumAnahtari}
          </p>
        ) : null}
      </header>
      <section aria-labelledby="ucretsiz">
        <h2 id="ucretsiz">{k.ucretsizBaslik}</h2>
        <ul className="duz-liste">
          {Object.values(k.ucretsiz).map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
        <p>{k.hesapsiz}</p>
        {gunluk ? <p>{k.gunluk}</p> : null}
        <Dugme href="/kazu/yol">{t.karsilama.yol}</Dugme>
      </section>
      {yorum ? (
        <section aria-labelledby="yorum" className={styles.byok}>
          <h2 id="yorum">{k.yorumBaslik}</h2>
          <p>{k.yorum}</p>
          <Dugme href="/hesap/yz-anahtari" tur="ikincil">
            {byok.fiyatlar.bag}
          </Dugme>
        </section>
      ) : null}
      <section aria-labelledby="satis-kapali" data-testid="satis-kapali">
        <h2 id="satis-kapali">{k.satisBaslik}</h2>
        <p>{k.satis}</p>
      </section>
    </div>
  );
}

/** Promises only what the server can run: the daily allowance and the promo credits need the platform AI. */
function SatisAcik() {
  const s = f.sutun;
  // The priced operations belong to the sourced summary and Yazma, which the first launch closes (ADR-0047).
  const ozet = modulGorunur('ara');
  const teklif: Teklif = { platformYz: platformAiAvailable(), satisAcik: true, ozet };
  const planlar = gorunenPlanlar(teklif);
  const giris = teklif.platformYz ? f.giris : byok.teklif.girisByok;
  const kurallar = [
    f.kural['1'],
    ...(promosyonVar(teklif) ? [f.kural['2']] : []),
    ...(ozet ? [f.kural['3']] : []),
    f.kural['4'],
  ];
  return (
    <div className="sayfa">
      <header className="sayfa-ust">
        <h1>{f.baslik}</h1>
        <p className="sayfa-ust__giris">{giris}</p>
        <Kolaj ad="fiyatlar" />
      </header>
      <section className={styles.mobilePlans} aria-labelledby="kullanim-secenekleri">
        <h2 id="kullanim-secenekleri">{f.planlar}</h2>
        {planlar.map((p) => (
          <article key={p.ad} className={styles.usage}>
            <h3>
              {p.ad} <span className={styles.price}>{p.fiyat}</span>
            </h3>
            <dl>
              <div>
                <dt>{s.kime}</dt>
                <dd>{p.kime}</dd>
              </div>
              <div>
                <dt>{s.kredi}</dt>
                <dd>{p.kredi}</dd>
              </div>
              <div>
                <dt>{s.ozellik}</dt>
                <dd>{p.ozellik}</dd>
              </div>
            </dl>
          </article>
        ))}
        <p className={styles.tax}>{f.kdv}</p>
      </section>
      <div className={styles.desktopPlans}>
        <Tablo
          baslik={f.planlar}
          satirAnahtari={(p) => p.ad}
          sutunlar={[
            { anahtar: 'ad', baslik: s.plan, hucre: (p) => p.ad },
            { anahtar: 'kime', baslik: s.kime, hucre: (p) => p.kime },
            { anahtar: 'fiyat', baslik: s.fiyat, hucre: (p) => p.fiyat },
            { anahtar: 'kredi', baslik: s.kredi, hucre: (p) => p.kredi },
            { anahtar: 'ozellik', baslik: s.ozellik, hucre: (p) => p.ozellik },
          ]}
          satirlar={planlar}
          not={f.kdv}
        />
      </div>
      <section aria-labelledby="byok-baslik" className={styles.byok}>
        <h2 id="byok-baslik">{byok.fiyatlar.baslik}</h2>
        <p>{byok.fiyatlar.metin}</p>
        <Dugme href="/hesap/yz-anahtari" tur="ikincil">
          {byok.fiyatlar.bag}
        </Dugme>
      </section>
      <Tablo
        baslik={f.paketler}
        satirAnahtari={(p) => p.ad}
        sutunlar={[
          { anahtar: 'ad', baslik: s.paket, hucre: (p) => p.ad },
          { anahtar: 'kredi', baslik: s.krediMiktari, hucre: (p) => p.kredi, sayisal: true },
          { anahtar: 'fiyat', baslik: s.fiyat, hucre: (p) => p.fiyat, sayisal: true },
          { anahtar: 'krediBasi', baslik: s.krediBasi, hucre: (p) => p.krediBasi, sayisal: true },
        ]}
        satirlar={paketler}
        not={f.kdv}
      />
      {ozet ? (
        <Tablo
          baslik={f.islemler}
          satirAnahtari={(p) => p.ad}
          sutunlar={[
            { anahtar: 'ad', baslik: s.islem, hucre: (p) => p.ad },
            { anahtar: 'kredi', baslik: s.krediBedeli, hucre: (p) => p.kredi, sayisal: true },
          ]}
          satirlar={islemler}
        />
      ) : null}
      <h2>{f.kurallarBaslik}</h2>
      <ul className="duz-liste">
        {kurallar.map((k) => (
          <li key={k}>{k}</li>
        ))}
      </ul>
    </div>
  );
}
