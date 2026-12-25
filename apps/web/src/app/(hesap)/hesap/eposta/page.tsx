import type { Metadata } from 'next';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { requirePageSession } from '@/server/auth/page-session';
import { AltSayfa } from '../../_bilesen/AltSayfa';
import { EpostaDogrulama } from '../../_bilesen/EpostaDogrulama';
import styles from '../../_bilesen/hesap.module.css';
import { doldur } from '../../_bilesen/istek';

const s = tr.sayfa.eposta;

export const metadata: Metadata = { title: s.baslik, robots: { index: false } };

/** Address check for an account that skipped it after sign up; a proven address cannot be changed here (auth.ts). */
export default async function EpostaPage() {
  const { principal } = await requirePageSession('/hesap/eposta');
  return (
    <AltSayfa baslik={s.baslik} aciklama={s.aciklama}>
      {principal.emailVerified ? (
        <p className={styles.durum}>{doldur(s.tamam, { adres: principal.email })}</p>
      ) : (
        <EpostaDogrulama eposta={principal.email} sonra="/hesap" />
      )}
    </AltSayfa>
  );
}
