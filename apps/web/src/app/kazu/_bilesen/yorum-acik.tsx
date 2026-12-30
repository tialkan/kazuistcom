'use client';

import { createContext, useContext, type ReactNode } from 'react';

const YorumAcik = createContext(true);

/** Kazu's comments are open (KAZUIST_KAZU_YORUM, yayin.ts). The server decides; kazu/layout.tsx hands it down. */
export const useYorumAcik = () => useContext(YorumAcik);

export function YorumAyari({ acik, children }: { acik: boolean; children: ReactNode }) {
  return <YorumAcik value={acik}>{children}</YorumAcik>;
}
