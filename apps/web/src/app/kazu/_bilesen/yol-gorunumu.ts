import { useEffect, useState } from 'react';
import type { AsamaId } from '../_cekirdek/yolculuk.ts';

/**
 * What the page of the journey shows. Each view has an address after `#`, so the back button of the browser goes to the
 * one before instead of leaving the page, and a reload stays on the same question. It is not stored with the journey: the
 * place in one tab is no change of the text for the others or for the account.
 */
export type Gorunum =
  | { t: 'harita' }
  | { t: 'soru'; asama: AsamaId; soru: string }
  /** The whole stage as one list. */
  | { t: 'liste'; asama: AsamaId }
  | { t: 'duzeltme' }
  /** The rules of the university in one place, and its choice. */
  | { t: 'kurallar' }
  | { t: 'program' };

const HARITA: Gorunum = { t: 'harita' };
const adresi = (g: Gorunum): string =>
  g.t === 'harita'
    ? ''
    : g.t === 'soru'
      ? `#${g.asama}/${g.soru}`
      : g.t === 'liste'
        ? `#${g.asama}`
        : `#${g.t}`;
/** A stage or a question that does not exist is caught where it is shown. */
export function gorunumOku(hash: string): Gorunum {
  const m = /^#([a-z]+)(?:\/([a-z]+))?$/i.exec(hash);
  const [ad, soru] = [m?.[1], m?.[2]];
  if (!ad) return HARITA;
  if (soru) return { t: 'soru', asama: ad as AsamaId, soru };
  return ad === 'duzeltme' || ad === 'program' || ad === 'kurallar'
    ? { t: ad }
    : { t: 'liste', asama: ad as AsamaId };
}

/** `Yaz`: what the correction list is asked for; this file reads nothing of that list. What goes along with a view once: the back button brings the view back without it. */
export interface Yaninda<Yaz> {
  /** A line about what just happened. */
  mesaj?: string;
  /** The element that takes the focus instead of the heading. */
  hedef?: string;
  /** The correction list opens on a line to write on. */
  yaz?: Yaz;
}
interface Durum<Yaz> extends Yaninda<Yaz> {
  g: Gorunum;
  /** Grows with every change of the view: the new one then takes the focus. */
  gecis: number;
}

export function useGorunum<Yaz>(basla: boolean) {
  const [d, setD] = useState<Durum<Yaz>>(() => ({
    g: basla ? HARITA : gorunumOku(location.hash),
    gecis: basla ? 1 : 0,
  }));
  const [ilk] = useState(() => ({ basla, adres: location.hash }));
  useEffect(() => {
    const oku = () => setD((o) => ({ g: gorunumOku(location.hash), gecis: o.gecis + 1 }));
    window.addEventListener('popstate', oku);
    // The back button pressed right after a reload can come between the first drawing and this line.
    if (!ilk.basla && location.hash !== ilk.adres) oku();
    return () => window.removeEventListener('popstate', oku);
  }, [ilk]);
  const git = (g: Gorunum, yaninda: Yaninda<Yaz> = {}, yerine = false) => {
    const adres = location.pathname + location.search + adresi(g);
    try {
      if (yerine) history.replaceState(null, '', adres);
      else if (adresi(g) !== location.hash) history.pushState(null, '', adres);
    } catch {
      // WebKit refuses the hundredth new address in half a minute; the view changes all the same.
    }
    setD((o) => ({ ...yaninda, g, gecis: o.gecis + 1 }));
  };
  return { ...d, git };
}
