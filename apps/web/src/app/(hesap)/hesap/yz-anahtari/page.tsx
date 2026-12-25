import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { platformAiAvailable } from '@kazuist/ai-gateway/config';
import b from '@kazuist/i18n/tr/byok.json' with { type: 'json' };
import { modulGorunur } from '../../../(kabuk)/_kabuk/yayin.ts';
import { AltSayfa } from '../../_bilesen/AltSayfa';
import { ByokAyarlari } from '../../_bilesen/ByokAyarlari';
import { kazuDonusu } from '../../_bilesen/kazu-donus.ts';

export const metadata: Metadata = {
  title: b.sayfa.baslik,
  description: b.sayfa.meta,
  robots: { index: false },
};

/**
 * /hesap/yz-anahtari: BYOK settings (FR-84, plan 8.3). Needs no session: the key is a setting of this browser
 * and never reaches the server, so there is nothing to authorise here. Kazu sends the student here, so its short
 * account of the steps comes first; the sourced summary is explained only where /ara is shown (ADR-0047).
 */
export default async function YzAnahtariPage() {
  const donus = kazuDonusu((await headers()).get('referer'));
  const k = b.kazu;
  return (
    <AltSayfa baslik={b.sayfa.baslik} aciklama={b.sayfa.aciklama}>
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
      <ByokAyarlari platformYz={platformAiAvailable()} donus={donus} />
      {modulGorunur('ara') ? (
        <section aria-labelledby="byok-nasil">
          <h2 id="byok-nasil">{b.nasil.baslik}</h2>
          <ol>
            {Object.values(b.nasil)
              .slice(1)
              .map((m) => (
                <li key={m}>{m}</li>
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
