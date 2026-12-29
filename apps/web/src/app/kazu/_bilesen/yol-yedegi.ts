import tr from '@kazuist/i18n/tr/kazu.json';
import { tarayiciTaslakDeposu } from '../_editor/depo.ts';
import { acilis } from './acilis.ts';
import { kayitYeriniAc } from './kayit-yeri.ts';
import { YOL_ANAHTARI } from './yol-anahtari.ts';

const ham = (anahtar: string) => {
  try {
    return window.localStorage.getItem(anahtar);
  } catch {
    return null;
  }
};

/**
 * Opens a backup file from the road map or the topic page with the rules of the desk (acilis.ts). True when the record of
 * `anahtar`, the journey unless said otherwise, is another one now. A draft in the file is stored too, and the student is
 * told where it is. One file may bring several things: every sentence about them is kept.
 */
export async function yoldanYedekAc(
  dosya: File,
  soyle: (m: string) => void,
  anahtar = YOL_ANAHTARI,
): Promise<boolean> {
  const once = ham(anahtar);
  const soylenen: string[] = [];
  const mesaj = (m: string) => {
    soylenen.push(m);
    soyle(soylenen.join(' '));
  };
  let taslak = false;
  const { yerel, kilit } = await kayitYeriniAc(() => null);
  try {
    await acilis({ yerel, kilit, ac: () => (taslak = true), kapat: () => {}, mesaj }).yedektenAc(dosya);
    await yerel.bitir();
  } finally {
    kilit.kapat();
  }
  if (taslak) mesaj(tr.yol.yedek.taslakAcildi);
  return ham(anahtar) !== once;
}

/**
 * The draft of the desk for a backup made on the road map, or null when there is none. Throws when there is one that
 * cannot be read: the opening above takes a failed read for an empty desk.
 */
export async function masadakiTaslak(): Promise<object | null> {
  const { kayitli, kilit } = await kayitYeriniAc(() => null);
  kilit.kapat();
  if (!kayitli && (await (await tarayiciTaslakDeposu()).oku())) throw new Error('draft not readable');
  return kayitli;
}
