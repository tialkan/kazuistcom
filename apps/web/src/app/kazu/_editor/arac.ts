/** Keyboard pattern of the WAI-ARIA toolbar: one tab stop, arrows, Home and End between the tools that can be used. */

/** The tool that holds the tab stop: the last one used, or the first usable one when that is switched off; -1 for none. */
export function durak(kapali: readonly boolean[], son: number): number {
  return kapali[son] === false ? son : kapali.indexOf(false);
}

/** Where a key leads from the tool at `simdi`; null for a key the toolbar does not take. */
export function sonraki(tus: string, simdi: number, kapali: readonly boolean[]): number | null {
  const n = kapali.length;
  const ara = (bas: number, adim: 1 | -1) => {
    for (let i = 0; i < n; i++) {
      const j = (bas + adim * i + n * n) % n;
      if (!kapali[j]) return j;
    }
    return null;
  };
  switch (tus) {
    case 'ArrowRight':
      return ara(simdi + 1, 1);
    case 'ArrowLeft':
      return ara(simdi - 1, -1);
    case 'Home':
      return ara(0, 1);
    case 'End':
      return ara(n - 1, -1);
    default:
      return null;
  }
}
