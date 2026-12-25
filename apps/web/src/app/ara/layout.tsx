import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { modulGorunur } from '../(kabuk)/_kabuk/yayin.ts';

/** Shown by default; a launch that leaves this module out (`KAZUIST_MODULLER=-ara`, yayin.ts) answers 404 here. */
export default function AraYerlesimi({ children }: { children: ReactNode }) {
  if (!modulGorunur('ara')) notFound();
  return children;
}
