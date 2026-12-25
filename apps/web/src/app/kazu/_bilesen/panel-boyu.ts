'use client';

import { useEffect, useState } from 'react';

/**
 * Whether the panel under the text (900 px and narrower, kazu.css) takes the larger share: from the moment the student
 * works in it until the text is used again.
 *
 * It is decided when a press is over, never while a finger or a mouse button is down. A height that follows the focus
 * moves the pressed button away before the release, and the press is lost: Chrome gives a pressed button the focus, so
 * the panel grew under it; Safari does not, so the panel shrank when the press took the focus from a field.
 */
export function usePanelBoyu(): boolean {
  const [genis, setGenis] = useState(false);
  useEffect(() => {
    let basili = false;
    const bak = (e: EventTarget | null) => {
      if (!(e instanceof Element)) return;
      if (e.closest('.kazu-panel')) setGenis(true);
      else if (e.closest('.kazu-metin')) setGenis(false);
    };
    const basti = () => {
      basili = true;
    };
    const birakti = () => {
      basili = false;
    };
    // The end of a press; also what Enter and the space bar send.
    const tikladi = (e: Event) => {
      basili = false;
      bak(e.target);
    };
    // By keyboard, or from a script.
    const odaklandi = (e: FocusEvent) => {
      if (!basili) bak(e.target);
    };
    const dinle: [string, (e: never) => void][] = [
      ['pointerdown', basti],
      // A touch sends this one, and with it the focus, after the finger is up.
      ['mousedown', basti],
      ['pointercancel', birakti],
      ['click', tikladi],
      ['focusin', odaklandi],
    ];
    for (const [ad, f] of dinle) document.addEventListener(ad, f as EventListener, true);
    return () => {
      for (const [ad, f] of dinle) document.removeEventListener(ad, f as EventListener, true);
    };
  }, []);
  return genis;
}
