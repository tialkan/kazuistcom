import type { Metadata } from 'next';
import tr from '@kazuist/i18n/tr/kazu.json';
import { Tanitim } from '../_bilesen/Tanitim.tsx';
import { Yol } from '../_bilesen/Yol.tsx';
import { kazuHesabiAcik } from '../../(kabuk)/_kabuk/yayin.ts';
import '../kazu.css';

export const metadata: Metadata = {
  title: tr.yol.baslik,
  description: tr.yol.aciklama,
  robots: { index: false, follow: false },
};

/** /kazu/yol: the thesis journey, from choosing an advisor to the defence (ADR-0041). */
export default function KazuYol() {
  return <Yol hesapAcik={kazuHesabiAcik()} tanitim={<Tanitim metin={tr.yol.tanitim} />} />;
}
