'use client';

import { useEffect } from 'react';

/** The width under which the panel sits below the text instead of beside it; the same number is in kazu.css. */
export const DAR = '(max-width: 900px)';
/** A toolbar of the browser takes less than this, an on-screen keyboard more. */
const KLAVYE = 150;
export const darEkran = () => window.matchMedia(DAR).matches;

/**
 * Keeps the desk inside what the on-screen keyboard leaves visible. Browsers that know `interactive-widget` shrink the
 * page themselves; for the others the visible height is written to `--kazu-gorunen`, which kazu.css uses as the height
 * of the desk. `degisti` runs after a change of the visible height and is told when a keyboard has just opened, so the
 * line being written can be brought back into view.
 */
export function useGorunenAlan(degisti: (klavye: boolean) => void) {
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const kok = document.documentElement.style;
    let onceki = v.height;
    /** The most this width has shown, and whether a keyboard takes some of it now. */
    let tam = { en: v.width, boy: v.height };
    let klavye = false;
    const yaz = () => {
      // Pinch zoom makes the visible part smaller too; the desk must not shrink with it.
      if (Math.abs(v.scale - 1) > 0.01) kok.removeProperty('--kazu-gorunen');
      else {
        kok.setProperty('--kazu-gorunen', `${v.height}px`);
        if (v.width !== tam.en || v.height > tam.boy) tam = { en: v.width, boy: v.height };
        const simdi = tam.boy - v.height > KLAVYE;
        const acildi = simdi && !klavye;
        klavye = simdi;
        if (v.height !== onceki) requestAnimationFrame(() => degisti(acildi));
        onceki = v.height;
      }
    };
    yaz();
    v.addEventListener('resize', yaz);
    return () => {
      v.removeEventListener('resize', yaz);
      kok.removeProperty('--kazu-gorunen');
    };
  }, [degisti]);
}
