/**
 * Is there something in this browser to go on with? Only whether a record is there, never what is in it: the computer
 * may be shared, and the content belongs to /kazu. The names are those of /kazu, copied so that the home page does not
 * download its code (kayitli.test.ts compares them with the originals).
 */
export const YOL = 'kazu.yol.v1';
/** The draft without IndexedDB, and the end of a draft whose page closed before it was stored. */
export const TASLAKLAR = ['kazu.taslak.v1', 'kazu.taslak.kurtarma.v1'] as const;
/** Candidates for a topic. */
export const KONU = 'kazu.konu.v1';
export const VT = 'kazuist-kazu';

export interface Kayitli {
  yol: boolean;
  taslak: boolean;
  konu: boolean;
}

/** One of the two buttons: where it leads, and which of the wordings of the page it shows. */
export interface Giris {
  href: string;
  yazi: 'yol' | 'devam' | 'basla';
}
/**
 * The two ways in. What was left in this browser comes first: the journey, since it holds the next job, then the draft,
 * then the candidates for a topic.
 */
export function girisler(k: Kayitli): readonly [Giris, Giris] {
  const yolGor: Giris = { href: '/kazu/yol', yazi: 'yol' };
  const basla: Giris = { href: '/kazu', yazi: 'basla' };
  if (k.yol) return [{ href: '/kazu/yol', yazi: 'devam' }, basla];
  if (k.taslak) return [{ href: '/kazu#devam', yazi: 'devam' }, yolGor];
  return k.konu ? [{ href: '/kazu/konu', yazi: 'devam' }, yolGor] : [yolGor, basla];
}

/**
 * Opening a database that is not there would create it, without the stores the desk needs, and the desk could then save
 * nothing. So the creation is aborted, which leaves no database behind.
 */
const vtdeTaslak = (fabrika: IDBFactory) =>
  new Promise<boolean>((coz) => {
    const r = fabrika.open(VT);
    r.onupgradeneeded = () => r.transaction?.abort();
    r.onerror = () => coz(false);
    r.onsuccess = () => {
      const vt = r.result;
      const bitir = (v: boolean) => {
        vt.close();
        coz(v);
      };
      try {
        const s = vt.transaction('taslak', 'readonly').objectStore('taslak').count('simdiki');
        s.onsuccess = () => bitir(s.result > 0);
        s.onerror = () => bitir(false);
      } catch {
        bitir(false);
      }
    };
  });

export async function kayitliVarMi(): Promise<Kayitli> {
  // Either store may be blocked; then there is nothing to go on with.
  const dene = async (is: () => boolean | Promise<boolean>) => {
    try {
      return await is();
    } catch {
      return false;
    }
  };
  const varMi = (ad: string) => window.localStorage.getItem(ad) !== null;
  return {
    yol: await dene(() => varMi(YOL)),
    konu: await dene(() => varMi(KONU)),
    taslak: (await dene(() => TASLAKLAR.some(varMi))) || (await dene(() => vtdeTaslak(window.indexedDB))),
  };
}
