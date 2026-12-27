'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { etkinMi } from './rotalar.ts';

/**
 * Module tabs. Client side only to mark the current section with aria-current. The shell passes the tabs shown in this
 * environment (yayin.ts) with their names: every page downloads this file, so it leaves the dictionary out.
 */
export function ModulGezinmesi({
  etiket,
  sekmeler,
}: {
  etiket: string;
  sekmeler: readonly { href: string; ad: string }[];
}) {
  const path = usePathname() ?? '/';
  // /kazu/yol lies below /kazu and has a tab of its own: the longest address that fits is the current one.
  const etkin = sekmeler
    .filter((m) => etkinMi(path, m.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav className="kabuk-moduller" aria-label={etiket}>
      <ul>
        {sekmeler.map((m) => (
          <li key={m.href}>
            <Link href={m.href} aria-current={m.href === etkin ? 'page' : undefined}>
              {m.ad}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
