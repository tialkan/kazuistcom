import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { modulGorunur } from '../(kabuk)/_kabuk/yayin.ts';

/** Shown by default; the first launch leaves this module out (`KAZUIST_MODULLER=-kaydettiklerim`, yayin.ts): 404. */
export default function KaydettiklerimYerlesimi({ children }: { children: ReactNode }) {
  if (!modulGorunur('kaydettiklerim')) notFound();
  return children;
}
