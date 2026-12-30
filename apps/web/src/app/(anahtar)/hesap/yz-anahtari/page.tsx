import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { DEFAULT_BYOK_MODEL } from '@kazuist/ai-gateway/browser';
import { platformAiAvailable } from '@kazuist/ai-gateway/config';
import { ortak } from '@kazuist/i18n';
import b from '@kazuist/i18n/tr/byok.json' with { type: 'json' };
import { anahtarSayfasiAcik, hesapAcik, modulGorunur } from '../../../(kabuk)/_kabuk/yayin.ts';
import { AltSayfa } from '../../../(hesap)/_bilesen/AltSayfa';
import { ByokAyarlari } from '../../../(hesap)/_bilesen/ByokAyarlari';
import styles from '../../../(hesap)/_bilesen/hesap.module.css';
import { kazuDonusu } from '../../../(hesap)/_bilesen/kazu-donus.ts';

export const metadata: Metadata = {
  title: b.sayfa.baslik,
  description: b.sayfa.meta,
  robots: { index: false },
};

/**
 * /hesap/yz-anahtari: BYOK settings (FR-84, plan 8.3). Needs no session: the key is a setting of this browser
 * and never reaches the server, so there is nothing to authorise here. Its own route group: the layout of (hesap) closes
 * with the accounts, and this page stays (ADR-0049) as long as Kazu's comments do. First that no key is needed, then the steps for
 * a student Kazu sent here and what OpenRouter charges, only as read on its own pages with the date; the sourced summary is explained only where /ara is shown (ADR-0047).
 */
export default async function YzAnahtariPage() {
  if (!anahtarSayfasiAcik()) notFound();
  const donus = kazuDonusu((await headers()).get('referer'));
  const t = ortak();
  const k = b.kazu;
  const m = b.maliyet;
  return (
    <AltSayfa
      baslik={b.sayfa.baslik}
      aciklama={`${b.sayfa.aciklama} ${t.anahtarsiz} ${t.yorumAnahtari}`}
      geri={hesapAcik() ? undefined : { href: '/kazu', ad: t.gezinme.sekme.kazu }}
    >
      <section aria-labelledby="byok-kazu">
        <h2 id="byok-kazu">{k.baslik}</h2>
        <p>{k.nedir}</p>
        <ol>
          <li>
            {k.adim['1']} <Dis href="https://openrouter.ai">{k.hesapAc}</Dis>
          </li>
          <li>
            {k.adim['2']} <Dis href="https://openrouter.ai/keys">{k.anahtarSayfasi}</Dis>
          </li>
          <li>{k.adim['3']}</li>
          <li>{k.adim['4']}</li>
          <li>{k.adim['5']}</li>
        </ol>
        {donus ? (
          <p>
            <a href={donus}>{k.don}</a>
          </p>
        ) : null}
      </section>
      <details className={styles.ileri}>
        <summary>{m.baslik}</summary>
        <p>{m.tarih}</p>
        <ul className="duz-liste">
          <li>
            {m.yukleme} <Dis href="https://openrouter.ai/docs/faq#pricing-and-fees">{m.ucretBag}</Dis>
          </li>
          <li>
            {m.model} <Dis href={`https://openrouter.ai/${DEFAULT_BYOK_MODEL}`}>{m.modelBag}</Dis>
          </li>
          <li>{m.olculmedi}</li>
        </ul>
      </details>
      <ByokAyarlari platformYz={platformAiAvailable()} donus={donus} />
      {modulGorunur('ara') ? (
        <section aria-labelledby="byok-nasil">
          <h2 id="byok-nasil">{b.nasil.baslik}</h2>
          <ol>
            {Object.values(b.nasil)
              .slice(1)
              .map((n) => (
                <li key={n}>{n}</li>
              ))}
          </ol>
        </section>
      ) : null}
    </AltSayfa>
  );
}

/** In this tab a key kept for the tab would be lost with it, so OpenRouter opens beside it. */
const Dis = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);
