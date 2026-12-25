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
  return (
    <nav className="kabuk-moduller" aria-label={etiket}>
      <ul>
        {sekmeler.map((m) => (
          <li key={m.href}>
            <Link href={m.href} aria-current={etkinMi(path, m.href) ? 'page' : undefined}>
              {m.ad}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
