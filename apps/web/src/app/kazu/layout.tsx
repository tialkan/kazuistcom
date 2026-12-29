import type { ReactNode } from 'react';
import { kazuYorumuAcik } from '../(kabuk)/_kabuk/yayin.ts';
import { YorumAyari } from './_bilesen/yorum-acik.tsx';

/** What every page under /kazu needs from the server: whether Kazu's comments are open. */
export default function KazuYerlesimi({ children }: { children: ReactNode }) {
  return <YorumAyari acik={kazuYorumuAcik()}>{children}</YorumAyari>;
}
