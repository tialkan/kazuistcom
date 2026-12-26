/**
 * Where the /kazu draft lives in this browser: one record with a revision number in IndexedDB. A page writes only over
 * the revision it last saw, and reads and writes in one transaction, so a tab that fell behind can never write over
 * newer text. That holds with or without Web Locks; the lock (sekme.ts) only spares the student from getting there.
 */
export interface Surum {
  sira: number;
  /** The page that wrote it. */
  yazan: string;
}
export interface Kayit extends Surum {
  /** The draft as JSON, with the account version it is based on (`hesap`, ADR-0042): never stored apart. */
  veri: string;
}
/** A text that is not the current one and must not be thrown away. */
export interface Ayrilan {
  no: string;
  tarih: string;
  neden: 'baska-sekme' | 'eski-surum' | 'yarim-kayit' | 'degistirildi' | 'okunamadi';
  /** Left out: a draft of the desk. */
  tur?: 'yolculuk';
  veri: string;
}
/** `eski`: another page wrote since; nothing was written. `dolu`: no room, or the storage refused. */
export type YazSonucu = 'tamam' | 'eski' | 'dolu';

export interface Depo {
  /** `yerel`: IndexedDB is not there, the record is the localStorage entry earlier versions used. */
  readonly tur: 'idb' | 'yerel' | 'bellek';
  oku(): Promise<Kayit | null>;
  yaz(kayit: Kayit, taban: Surum | null): Promise<YazSonucu>;
  ayir(a: Ayrilan): Promise<boolean>;
  ayrilanlar(): Promise<Ayrilan[]>;
  sil(no: string): Promise<void>;
}

/**
 * Keeps a text apart, once. True only when the copy was read back: callers replace or remove the other one on it. Drafts
 * and thesis journeys share this.
 */
export async function ayriSakla(
  d: Depo,
  veri: string,
  neden: Ayrilan['neden'],
  tur?: Ayrilan['tur'],
): Promise<boolean> {
  const saklandi = async () => (await d.ayrilanlar().catch(() => [])).some((a) => a.veri === veri);
  if (await saklandi()) return true;
  const no = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const a: Ayrilan = { no, tarih: new Date().toISOString(), neden, ...(tur ? { tur } : {}), veri };
  return (await d.ayir(a)) && saklandi();
}

export const ESKI_ANAHTAR = 'kazu.taslak.v1';
const AYRILAN_ANAHTAR = 'kazu.taslak.ayrilan.v1';
export const VT_ADI = 'kazuist-kazu';
const TASLAK = 'taslak';
const AYRILAN = 'ayrilan';
const SIMDIKI = 'simdiki';

const ayni = (v: Surum | null | undefined, taban: Surum | null) =>
  (v?.sira ?? 0) === (taban?.sira ?? 0) && (v?.yazan ?? '') === (taban?.yazan ?? '');

function vtAc(fabrika: IDBFactory): Promise<IDBDatabase> {
  return new Promise((coz, reddet) => {
    const r = fabrika.open(VT_ADI, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore(TASLAK);
      r.result.createObjectStore(AYRILAN, { keyPath: 'no' });
    };
    r.onsuccess = () => coz(r.result);
    r.onerror = () => reddet(r.error);
  });
}

async function idbDeposu(fabrika: IDBFactory): Promise<Depo> {
  let vt = await vtAc(fabrika);
  const islem = async <T>(
    depo: string,
    kip: IDBTransactionMode,
    is: (s: IDBObjectStore, sonuc: (v: T) => void) => void,
  ): Promise<T> => {
    let tx: IDBTransaction;
    try {
      tx = vt.transaction(depo, kip, { durability: 'strict' });
    } catch {
      // The browser may close a connection under a page that stays open for hours.
      vt = await vtAc(fabrika);
      tx = vt.transaction(depo, kip, { durability: 'strict' });
    }
    return new Promise<T>((coz, reddet) => {
      let deger: T;
      is(tx.objectStore(depo), (v) => (deger = v));
      tx.oncomplete = () => coz(deger);
      tx.onabort = () => reddet(tx.error);
    });
  };
  return {
    tur: 'idb',
    oku: () =>
      islem<Kayit | null>(TASLAK, 'readonly', (s, sonuc) => {
        const g = s.get(SIMDIKI);
        g.onsuccess = () => sonuc((g.result as Kayit | undefined) ?? null);
      }),
    yaz: (kayit, taban) =>
      islem<YazSonucu>(TASLAK, 'readwrite', (s, sonuc) => {
        const g = s.get(SIMDIKI);
        g.onsuccess = () => {
          if (!ayni(g.result as Kayit | undefined, taban)) return sonuc('eski');
          s.put(kayit, SIMDIKI);
          sonuc('tamam');
        };
      }).catch(() => 'dolu' as const),
    ayir: (a) =>
      islem<boolean>(AYRILAN, 'readwrite', (s, sonuc) => {
        s.put(a);
        sonuc(true);
      }).catch(() => false),
    ayrilanlar: () =>
      islem<Ayrilan[]>(AYRILAN, 'readonly', (s, sonuc) => {
        const g = s.getAll();
        g.onsuccess = () => sonuc(g.result as Ayrilan[]);
      }),
    sil: (no) =>
      islem<undefined>(AYRILAN, 'readwrite', (s) => {
        s.delete(no);
      }),
  };
}

type Kutu = Pick<Storage, 'getItem' | 'setItem'>;
const nesne = (ham: string | null): Record<string, unknown> | null => {
  try {
    const v: unknown = JSON.parse(ham ?? 'null');
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

/** The draft in a localStorage entry, without the revision the fallback keeps in it. */
export function eskiVeri(ham: string): string {
  const v = nesne(ham);
  if (!v) return ham;
  delete v.kayit;
  return JSON.stringify(v);
}

/** Without IndexedDB (some private modes): the same rules on the entry earlier versions wrote. */
export function yerelDeposu(kutu: Kutu): Depo {
  const oku = (): Kayit | null => {
    const ham = kutu.getItem(ESKI_ANAHTAR);
    if (ham === null) return null;
    const k = nesne(ham)?.kayit as Partial<Surum> | undefined;
    return { sira: k?.sira ?? 0, yazan: k?.yazan ?? '', veri: eskiVeri(ham) };
  };
  const ayrilanlar = (): Ayrilan[] => {
    try {
      const v: unknown = JSON.parse(kutu.getItem(AYRILAN_ANAHTAR) ?? '[]');
      return Array.isArray(v) ? (v as Ayrilan[]) : [];
    } catch {
      return [];
    }
  };
  const koy = (anahtar: string, v: string) => {
    try {
      kutu.setItem(anahtar, v);
      return true;
    } catch {
      return false;
    }
  };
  return {
    tur: 'yerel',
    oku: async () => oku(),
    async yaz({ sira, yazan, veri }, taban) {
      if (!ayni(oku(), taban)) return 'eski';
      const govde = nesne(veri) ?? {};
      return koy(ESKI_ANAHTAR, JSON.stringify({ ...govde, kayit: { sira, yazan } })) ? 'tamam' : 'dolu';
    },
    ayir: async (a) => koy(AYRILAN_ANAHTAR, JSON.stringify([...ayrilanlar(), a])),
    ayrilanlar: async () => ayrilanlar(),
    sil: async (no) => {
      koy(AYRILAN_ANAHTAR, JSON.stringify(ayrilanlar().filter((a) => a.no !== no)));
    },
  };
}

export async function tarayiciTaslakDeposu(): Promise<Depo> {
  try {
    return await idbDeposu(window.indexedDB);
  } catch {
    let kutu: Kutu;
    try {
      kutu = window.localStorage;
    } catch {
      // Storage blocked altogether: the page works, and every write says it failed.
      kutu = {
        getItem: () => null,
        setItem: () => {
          throw new Error('storage blocked');
        },
      };
    }
    return yerelDeposu(kutu);
  }
}
