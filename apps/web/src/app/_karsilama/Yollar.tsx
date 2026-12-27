'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { kayitliVarMi, type Kayitli } from './kayitli.ts';

/** One button with every wording it may have; only the one that holds is shown and read. */
function Yol({
  sinif,
  href,
  yazilar,
  secili,
}: {
  sinif: string;
  href: string;
  yazilar: string[];
  secili: string;
}) {
  return (
    <Link className={sinif} href={href}>
      {yazilar.map((y) => (
        <span key={y} aria-hidden={y !== secili || undefined}>
          {y}
        </span>
      ))}
    </Link>
  );
}

/**
 * The two ways in: the journey first, then the desk. A student who left a journey or a draft in this browser goes on
 * where they were; with both, the journey leads, since it holds the next job. Looked up after the first paint and
 * never sent anywhere (kayitli.ts).
 */
export function Yollar({ metin }: { metin: { yollar: string; yol: string; basla: string; devam: string } }) {
  const [k, setK] = useState<Kayitli>({ yol: false, taslak: false });
  useEffect(() => {
    let acik = true;
    const bak = () => void kayitliVarMi().then((v) => acik && setK(v));
    bak();
    // Back from the desk with the browser's button: the page may come from memory, as it was.
    const donus = (e: PageTransitionEvent) => e.persisted && bak();
    window.addEventListener('pageshow', donus);
    return () => {
      acik = false;
      window.removeEventListener('pageshow', donus);
    };
  }, []);
  const yalnizTaslak = k.taslak && !k.yol;
  return (
    <nav className="kzw-yollar" aria-label={metin.yollar}>
      <Yol
        sinif="kzw-yol"
        href={yalnizTaslak ? '/kazu#devam' : '/kazu/yol'}
        yazilar={[metin.yol, metin.devam]}
        secili={k.yol || k.taslak ? metin.devam : metin.yol}
      />
      <Yol
        sinif="kzw-basla"
        href={yalnizTaslak ? '/kazu/yol' : '/kazu'}
        yazilar={[metin.basla, metin.yol]}
        secili={yalnizTaslak ? metin.yol : metin.basla}
      />
    </nav>
  );
}
