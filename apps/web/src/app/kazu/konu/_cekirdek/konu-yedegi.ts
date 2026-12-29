/** The topic candidates in the backup file (yedek.ts): what goes in, and how they come back. */
import { bosMu, konular, yedektenEkle, type KonuDeposu, type KonuKaydi } from './konu.ts';

export interface KonuYedegi {
  konu?: KonuKaydi;
  konuAyri?: readonly string[];
}

/** What is on the page, which may be more than what could be stored. A record that cannot be read goes as a text. */
export function konuYedegi(d: KonuDeposu = konular()): KonuYedegi {
  const { kayit, sorun } = d.al();
  const ham = sorun === 'okunamadi' ? d.ham() : null;
  const ayri = [...new Set([...d.ayrilanlar(), ...(ham === null ? [] : [ham])])];
  return { ...(bosMu(kayit) ? {} : { konu: kayit }), ...(ayri.length ? { konuAyri: ayri } : {}) };
}

/** `kopya`: only copies of unreadable records came. `ayni`: everything in the file is here. */
export type KonuAlimi = 'yok' | 'eklendi' | 'kopya' | 'ayni' | 'istenmedi' | 'yazilamadi';

/** Takes the candidates of a backup. `onay` is asked before anything is added to candidates that are here. */
export function konuyuAl(
  { konu, konuAyri = [] }: KonuYedegi,
  onay: () => boolean,
  depo?: KonuDeposu,
): KonuAlimi {
  if (!konu && !konuAyri.length) return 'yok';
  const d = depo ?? konular();
  const gelen = konu;
  const eklenir = !!gelen && yedektenEkle(d.al().kayit, gelen) !== d.al().kayit;
  if (eklenir && !bosMu(d.al().kayit) && !onay()) return 'istenmedi';
  const once = d.ayrilanlar().length;
  if (!konuAyri.every((x) => d.ayir(x))) return 'yazilamadi';
  if (!gelen || !eklenir) return d.ayrilanlar().length > once ? 'kopya' : 'ayni';
  // A record that cannot be read is kept as a copy before the new one takes its place.
  if (!d.yenidenBasla()) return 'yazilamadi';
  const eski = d.al().kayit;
  d.degistir((k) => yedektenEkle(k, gelen));
  if (!d.al().sorun) return 'eklendi';
  // No room: the page goes back to what is stored.
  d.degistir(() => eski);
  return 'yazilamadi';
}
