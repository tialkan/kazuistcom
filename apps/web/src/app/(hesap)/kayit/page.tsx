import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { currentTextVersions, marketingTextVersion } from '@/server/auth/account-view';
import { kampanyaIzniAcik } from '@/server/auth/kampanya';
import { pageSession } from '@/server/auth/page-session';
import { signUpOpen } from '@/server/auth/sign-up-gate';
import styles from '../_bilesen/hesap.module.css';
import { HesapFormu } from '../_bilesen/HesapFormu';
import { Kolaj } from '../../_kolaj/Kolaj.tsx';

const s = tr.sayfa.kayit;

export const metadata: Metadata = { title: s.baslik, robots: { index: false } };

/** The app shell renders the single <main>; module pages open a section (on-yuz note). */
export default async function KayitPage() {
  if (await pageSession()) redirect('/hesap');
  // The versions shown here are the ones written to consents.version after sign up.
  const surumler = {
    ...currentTextVersions(),
    acikRiza: kampanyaIzniAcik() ? marketingTextVersion() : null,
  };
  return (
    <section className={`sayfa ${styles.alt}`}>
      <HesapFormu
        kind="kayit"
        sonra="/hesap"
        surumler={surumler}
        ust={
          <header className="sayfa-ust">
            <h1>{s.baslik}</h1>
            <p className="sayfa-ust__giris">{s.aciklama}</p>
            {signUpOpen() ? null : (
              <p className={`${styles.kutu} ${styles['kutu--uyari']}`} role="note">
                {tr.hata.kayitKapali}
              </p>
            )}
            <Kolaj ad="kayit" />
          </header>
        }
      />
    </section>
  );
}
