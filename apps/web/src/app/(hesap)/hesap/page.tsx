import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Dugme } from '@kazuist/ui';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import byok from '@kazuist/i18n/tr/byok.json' with { type: 'json' };
import { getMe } from '@/server/auth/account';
import { pendingTexts, staffReady } from '@/server/auth/account-view';
import { requirePageSession } from '@/server/auth/page-session';
import { findProfession } from '@/server/auth/professions';
import styles from '../_bilesen/hesap.module.css';
import { AydinlatmaHatirlatma, CikisDugmesi, KosulHatirlatma, ProfilFormu } from '../_bilesen/HesapEylemleri';
import { doldur } from '../_bilesen/istek';
import { Kolaj } from '../../_kolaj/Kolaj.tsx';

const s = tr.sayfa.hesap;
const e = tr.sayfa.eposta;

export const metadata: Metadata = { title: s.baslik, robots: { index: false } };

const bolumler = [
  { href: '/hesap/hedef', ...s.bolum.hedef },
  { href: '/hesap/ogrenci', ...s.bolum.ogrenci },
  { href: '/hesap/guvenlik', ...s.bolum.guvenlik },
  { href: '/hesap/bildirimler', ...s.bolum.bildirimler },
  { href: '/hesap/kvkk', ...s.bolum.kvkk },
  { href: '/hesap/verilerim', ...s.bolum.verilerim },
  { href: '/hesap/iade', ...s.bolum.iade },
  { href: '/hesap/yz-anahtari', baslik: byok.sayfa.hesapBag, aciklama: byok.sayfa.hesapAciklama },
];

/** Shown to editor and yonetici only; the screens check the full admin gate again. */
const yonetim = [
  { href: '/hesap/yonetim/kaldirma', ...s.yonetim.kaldirma },
  { href: '/hesap/yonetim/anonimlestirme', ...s.yonetim.anonimlestirme },
  { href: '/hesap/yonetim/atif-kuyrugu', ...s.yonetim.atifKuyrugu },
];

/** /hesap: profile summary, consent and address check reminders, links to every account page and sign out. */
export default async function HesapPage() {
  const { principal, ctx } = await requirePageSession('/hesap');
  const me = await getMe(ctx, principal.userId);
  if (!me) redirect('/giris');
  const [{ terms, notice }, { staff }] = await Promise.all([
    pendingTexts(ctx, principal.userId),
    staffReady(ctx, principal),
  ]);
  const meslek = me.targetProfession ? findProfession(me.targetProfession)?.label : undefined;
  return (
    <section className={`sayfa ${styles.alt}`}>
      <header className="sayfa-ust">
        <h1>{s.baslik}</h1>
        <p className="sayfa-ust__giris">{s.aciklama}</p>
        <Kolaj ad="hesap" />
      </header>
      {terms ? <KosulHatirlatma surum={terms.version} degisti={terms.changed} /> : null}
      {notice ? <AydinlatmaHatirlatma surum={notice.version} degisti={notice.changed} /> : null}
      {principal.emailVerified ? null : (
        <section className={`${styles.kutu} ${styles['kutu--uyari']}`} aria-labelledby="hesap-eposta-uyari">
          <h2 id="hesap-eposta-uyari">{e.uyariBaslik}</h2>
          <p>{doldur(e.uyari, { adres: principal.email })}</p>
          <Dugme href="/hesap/eposta">{e.uyariDugme}</Dugme>
        </section>
      )}
      <section aria-labelledby="hesap-profil">
        <h2 id="hesap-profil">{s.profilBaslik}</h2>
        <dl className={styles.ozet}>
          <dt>{s.eposta}</dt>
          <dd>{me.email}</dd>
          <dt>{s.plan}</dt>
          <dd>{s.planlar[me.plan]}</dd>
          <dt>{s.ogrenci}</dt>
          <dd>{me.eduVerified ? s.dogrulandi : s.dogrulanmadi}</dd>
          <dt>{s.hedef}</dt>
          <dd>{meslek ?? s.secilmedi}</dd>
        </dl>
        <ProfilFormu ad={me.name ?? ''} />
      </section>
      <nav aria-labelledby="hesap-ayarlar">
        <h2 id="hesap-ayarlar">{s.ayarlarBaslik}</h2>
        <ul className={styles.bolumler}>
          {bolumler.map((b) => (
            <li key={b.href}>
              <Link href={b.href} className={styles.bolumBag}>
                <strong>{b.baslik}</strong>
                <span>{b.aciklama}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {staff ? (
        <nav aria-labelledby="hesap-yonetim">
          <h2 id="hesap-yonetim">{s.yonetimBaslik}</h2>
          <ul className={styles.bolumler}>
            {yonetim.map((b) => (
              <li key={b.href}>
                <Link href={b.href} className={styles.bolumBag}>
                  <strong>{b.baslik}</strong>
                  <span>{b.aciklama}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <CikisDugmesi />
    </section>
  );
}
