'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { depoAnahtari, depoyuOku, sonDepo, type Depo } from '../_alan/depo.ts';

function oku(): string | null {
  try {
    return window.localStorage.getItem(depoAnahtari);
  } catch {
    return null;
  }
}

function yaz(d: Depo): boolean {
  try {
    window.localStorage.setItem(depoAnahtari, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}

/**
 * Study progress kept in this browser (localStorage). `depo` is null until the first client render has read it,
 * so server and client markup agree. `guncelle` applies a pure function from depo.ts to what is saved now and saves
 * the result; `yenile` reads again after another component wrote.
 */
export function useDepo() {
  const [depo, setDepo] = useState<Depo | null>(null);
  const [kaydedilemedi, setKaydedilemedi] = useState(false);
  const guncel = useRef<Depo | null>(null);
  const kayitli = useRef(true);

  useEffect(() => {
    const d = depoyuOku(oku(), new Date());
    guncel.current = d;
    setDepo(d);
  }, []);

  /** Applies `fn` to the current value, saves the result and returns it. */
  const guncelle = useCallback((fn: (d: Depo) => Depo): Depo => {
    const sonraki = fn(sonDepo(oku(), guncel.current, kayitli.current, new Date()));
    guncel.current = sonraki;
    setDepo(sonraki);
    kayitli.current = yaz(sonraki);
    setKaydedilemedi(!kayitli.current);
    return sonraki;
  }, []);

  const yenile = useCallback(() => {
    guncel.current = sonDepo(oku(), guncel.current, kayitli.current, new Date());
    setDepo(guncel.current);
  }, []);

  return { depo, guncelle, yenile, kaydedilemedi };
}
