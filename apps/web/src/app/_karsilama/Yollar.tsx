'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { girisler, kayitliVarMi, type Kayitli } from './kayitli.ts';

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
 * The way in, on the slip that says what it leads to: the journey, and the desk as a plain link after it. A student who left something in this browser goes on where they were
 * (kayitli.ts, `girisler`). Looked up after the first paint and
 * never sent anywhere (kayitli.ts).
 */
export function Yollar({ metin }: { metin: { yollar: string; yol: string; basla: string; devam: string } }) {
  const [k, setK] = useState<Kayitli>({ yol: false, taslak: false, konu: false });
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
  const [ilk, ikinci] = girisler(k);
  return (
    <nav className="kzw-yollar" aria-label={metin.yollar}>
      <Yol sinif="kzw-yol" href={ilk.href} yazilar={[metin.yol, metin.devam]} secili={metin[ilk.yazi]} />
      <Yol
        sinif="kzw-basla"
        href={ikinci.href}
        yazilar={[metin.basla, metin.yol]}
        secili={metin[ikinci.yazi]}
      />
    </nav>
  );
}
