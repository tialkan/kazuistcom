import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { hesapAcik } from '@/app/(kabuk)/_kabuk/yayin';

/** Second layer behind server/hesap-kapisi.ts: every page of this group closes with the accounts (ADR-0049). */
export default function OdemeGrubu({ children }: { children: ReactNode }) {
  if (!hesapAcik()) notFound();
  return children;
}
