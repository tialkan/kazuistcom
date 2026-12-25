import type { Metadata, Viewport } from 'next';
import tr from '@kazuist/i18n/tr/kazu.json';
import { Tanitim } from './_bilesen/Tanitim.tsx';
import { YazimMasasi } from './_bilesen/YazimMasasi.tsx';
import { kazuHesabiAcik } from '../(kabuk)/_kabuk/yayin.ts';
import './kazu.css';

// Linked from the home page and the shell; no index until launch.
export const metadata: Metadata = {
  title: tr.baslik,
  description: tr.aciklama,
  robots: { index: false, follow: false },
};

/** The on-screen keyboard shrinks the page instead of covering it; older iOS is handled in _editor/gorunen-alan.ts. */
export const viewport: Viewport = { interactiveWidget: 'resizes-content' };

/** /kazu: every writing job starts here (ADR-0040). A plain text tool, no scene. */
export default function Kazu() {
  return <YazimMasasi hesapAcik={kazuHesabiAcik()} tanitim={<Tanitim metin={tr.tanitim} />} />;
}
