import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { modulGorunur } from '../(kabuk)/_kabuk/yayin.ts';

/** Shown by default; a launch that leaves this module out (`KAZUIST_MODULLER=-tespit`, yayin.ts) answers 404 here. */
export default function TespitYerlesimi({ children }: { children: ReactNode }) {
  if (!modulGorunur('tespit')) notFound();
  return children;
}
