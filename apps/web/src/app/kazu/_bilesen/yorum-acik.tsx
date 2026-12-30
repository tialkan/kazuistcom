'use client';

import { createContext, useContext, type ReactNode } from 'react';

const YorumAcik = createContext(true);

/**
 * Kazu's comments are open (KAZUIST_KAZU_YORUM, yayin.ts). The server decides: the page hands it to its client part, which
 * puts it around what it downloads later (Yol.tsx, YazimMasasi.tsx). In a layout this file is a request of its own on
 * every page under /kazu, and on a phone the first screen waits for it.
 */
export const useYorumAcik = () => useContext(YorumAcik);

export function YorumAyari({ acik, children }: { acik: boolean; children: ReactNode }) {
  return <YorumAcik value={acik}>{children}</YorumAcik>;
}
