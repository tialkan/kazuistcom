/**
 * Finding a thesis topic (/kazu/konu): seven questions, up to three candidates, no AI. The product asks; every sentence
 * of a candidate is the student's.
 *
 * The order is a choice of ours, not taken from a source: the nearest studies come before sources and time, because their
 * method sections show where such data is found, which a student without a topic cannot know yet.
 */
import { tarayiciDeposu, yerelKopya } from '../../_cekirdek/hesap.ts';

export const KONU_ANAHTARI = 'kazu.konu.v1';
/** Records that could not be read, as they lay there: a list of texts. */
export const AYRI_ANAHTARI = 'kazu.konu.ayrilan.v1';
export const SORULAR = ['sasirtan', 'kim', 'tartisma', 'yakin', 'kaynak', 'sure', 'soru'] as const;
export type Soru = (typeof SORULAR)[number];
export const ALANLAR = ['sasirtan', 'kim', 'tartisma', 'yakin1', 'yakin2', 'kaynak', 'sure', 'soru'] as const;
export type Alan = (typeof ALANLAR)[number];
export const soruAlanlari = (s: Soru): readonly Alan[] => (s === 'yakin' ? ['yakin1', 'yakin2'] : [s]);
export const DENETIMLER = ['1', '2', '3', '4', '5', '6', '7'] as const;
export type Denetim = (typeof DENETIMLER)[number];
export const EN_COK_ADAY = 3;
/**
 * Eight answers of this length, with every check and two other candidates, fit on one page: measured by hand with
 * LibreOffice on 27 December 2026, no test counts the pages. Longer answers are kept, with a note.
 */
export const SAYFALIK = 300;
/** The step after the last question: the list of candidates. */
export const ADAYLAR = SORULAR.length;

const SURUM = 1;

export interface Aday {
  id: string;
  cevap: Partial<Record<Alan, string>>;
  /** Questions left for later, with their small job. */
  is: Partial<Record<Soru, true>>;
  /** Checks the student said yes to. */
  denetim: Partial<Record<Denetim, true>>;
}
/** A sentence that lost its place: the same answer was changed in two tabs, or a question left the road map. */
export interface Kalan {
  id: string;
  neden: 'sekme' | 'yol' | 'yedek';
  aday: string;
  alan: Alan;
  metin: string;
}
export interface Konum {
  aday: string;
  /** 0 to 6 for the questions, `ADAYLAR` for the list. */
  adim: number;
}
export interface KonuKaydi {
  surum: typeof SURUM;
  adaylar: readonly Aday[];
  kalanlar: readonly Kalan[];
  /** Where the student was, for coming back. Each open tab keeps its own place. */
  konum: Konum | null;
  /** The candidate the student wanted in the road map before there was one; offered there once. */
  secilen?: string;
}

export const yeniNo = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const bosKayit = (): KonuKaydi => ({ surum: SURUM, adaylar: [], kalanlar: [], konum: null });
export const bosAday = (id: string): Aday => ({ id, cevap: {}, is: {}, denetim: {} });
export const adayi = (k: KonuKaydi, id: string): Aday => k.adaylar.find((a) => a.id === id) ?? bosAday(id);

export const cevabi = (a: Aday, alan: Alan): string => (a.cevap[alan] ?? '').trim();
export const cevaplandi = (a: Aday, s: Soru): boolean => soruAlanlari(s).some((x) => cevabi(a, x));
export const kacCevap = (a: Aday): number => SORULAR.filter((s) => cevaplandi(a, s)).length;
/** Small jobs still to do: an answer written later takes its job off the list. */
export const kalanIsler = (a: Aday): Soru[] => SORULAR.filter((s) => a.is[s] && !cevaplandi(a, s));

/** Changes one candidate; one that is not stored yet is added with its first word. */
export const adayDegistir = (k: KonuKaydi, id: string, f: (a: Aday) => Aday): KonuKaydi => ({
  ...k,
  adaylar: k.adaylar.some((a) => a.id === id)
    ? k.adaylar.map((a) => (a.id === id ? f(a) : a))
    : [...k.adaylar, f(bosAday(id))],
});
export const cevapYaz = (k: KonuKaydi, id: string, alan: Alan, metin: string): KonuKaydi =>
  adayDegistir(k, id, (a) => ({ ...a, cevap: { ...a.cevap, [alan]: metin } }));
export const isAl = (k: KonuKaydi, id: string, s: Soru): KonuKaydi =>
  adayDegistir(k, id, (a) => ({ ...a, is: { ...a.is, [s]: true } }));
export const denetle = (k: KonuKaydi, id: string, d: Denetim, evet: boolean): KonuKaydi =>
  adayDegistir(k, id, (a) => ({
    ...a,
    denetim: {
      ...Object.fromEntries(Object.entries(a.denetim).filter(([x]) => x !== d)),
      ...(evet ? { [d]: true as const } : {}),
    },
  }));
/** Null: written to the road map, or not wanted there. */
export const adaySec = (k: KonuKaydi, id: string | null): KonuKaydi => {
  const { secilen, ...kalan } = k;
  return id === (secilen ?? null) ? k : id ? { ...kalan, secilen: id } : kalan;
};
export const secilenAday = (k: KonuKaydi): Aday | null => k.adaylar.find((a) => a.id === k.secilen) ?? null;
export const adaySil = (k: KonuKaydi, id: string): KonuKaydi => ({
  ...k,
  adaylar: k.adaylar.filter((a) => a.id !== id),
});
export const kalanEkle = (k: KonuKaydi, p: Omit<Kalan, 'id'>): KonuKaydi => ({
  ...k,
  kalanlar: [...k.kalanlar, { id: yeniNo(), ...p }],
});
export const kalanSil = (k: KonuKaydi, id: string): KonuKaydi => ({
  ...k,
  kalanlar: k.kalanlar.filter((x) => x.id !== id),
});
/** Puts a set-aside sentence back in its answer; the one it replaces takes its place on the list. */
export function kalanKullan(k: KonuKaydi, id: string): KonuKaydi {
  const x = k.kalanlar.find((y) => y.id === id);
  if (!x) return k;
  const duran = cevabi(adayi(k, x.aday), x.alan);
  const yeni = cevapYaz(kalanSil(k, id), x.aday, x.alan, x.metin);
  return duran ? kalanEkle(yeni, { neden: x.neden, aday: x.aday, alan: x.alan, metin: duran }) : yeni;
}

const nesne = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
const isaretler = (v: unknown) =>
  Object.fromEntries(Object.entries(nesne(v) ?? {}).filter((e): e is [string, true] => e[1] === true));

function adayCoz(v: unknown): Aday | null {
  const a = nesne(v);
  if (!a || typeof a.id !== 'string' || !a.id) return null;
  return {
    // What a later version added is written back as it was.
    ...a,
    id: a.id,
    cevap: Object.fromEntries(
      Object.entries(nesne(a.cevap) ?? {}).filter((e): e is [string, string] => typeof e[1] === 'string'),
    ),
    is: isaretler(a.is),
    denetim: isaretler(a.denetim),
  };
}
function kalanCoz(v: unknown): Kalan | null {
  const x = nesne(v);
  const alan = ALANLAR.find((y) => y === x?.alan);
  if (!x || !alan || typeof x.id !== 'string' || typeof x.metin !== 'string') return null;
  return {
    id: x.id,
    neden: x.neden === 'yol' || x.neden === 'yedek' ? x.neden : 'sekme',
    aday: typeof x.aday === 'string' ? x.aday : '',
    alan,
    metin: x.metin,
  };
}
/** A stored record, or null when this version cannot read all of it; such a record is never written over. */
export function konuCoz(v: unknown): KonuKaydi | null {
  const o = nesne(v);
  if (!o || o.surum !== SURUM || !Array.isArray(o.adaylar)) return null;
  const adaylar = o.adaylar.map(adayCoz);
  const kalanlar = (Array.isArray(o.kalanlar) ? o.kalanlar : []).map(kalanCoz);
  if (adaylar.includes(null) || kalanlar.includes(null)) return null;
  const konum = nesne(o.konum);
  const adim = konum?.adim;
  const { secilen, ...kalan } = o;
  return {
    ...kalan,
    ...(typeof secilen === 'string' ? { secilen } : {}),
    surum: SURUM,
    adaylar: adaylar.filter((a) => a !== null),
    kalanlar: kalanlar.filter((x) => x !== null),
    konum:
      typeof konum?.aday === 'string' &&
      typeof adim === 'number' &&
      Number.isInteger(adim) &&
      adim >= 0 &&
      adim <= ADAYLAR
        ? { aday: konum.aday, adim }
        : null,
  };
}

/** Three-way choice for one mark: the side that changed it since `t` wins. */
const isaretBirlestir = <K extends string>(
  t: Partial<Record<K, true>>,
  b: Partial<Record<K, true>>,
  o: Partial<Record<K, true>>,
) =>
  Object.fromEntries(
    [...new Set([...Object.keys(b), ...Object.keys(o)] as K[])]
      .filter((k) => (b[k] !== t[k] ? b[k] : o[k]))
      .map((k) => [k, true as const]),
  ) as Partial<Record<K, true>>;

/**
 * Two tabs wrote without seeing each other. `taban`: what this page last saw stored; `burada`: this page; `orada`: what is
 * stored now. A change made on one side is taken. The same answer changed on both keeps the one of this page, where the
 * student is typing, and sets the other aside, so no sentence is lost. This may leave more than `EN_COK_ADAY` candidates.
 */
export function birlestir(taban: KonuKaydi, burada: KonuKaydi, orada: KonuKaydi): KonuKaydi {
  const ayri: Kalan[] = [];
  const bul = (k: KonuKaydi, id: string) => k.adaylar.find((a) => a.id === id);
  const adaylar = [...new Set([...orada.adaylar, ...burada.adaylar].map((a) => a.id))].flatMap((id) => {
    const [t, b, o] = [bul(taban, id), bul(burada, id), bul(orada, id)];
    // Deleted on one side: gone, unless the other side has changed it since.
    if (!b || !o) {
      const kalan = b ?? o;
      return kalan && (!t || JSON.stringify(kalan) !== JSON.stringify(t)) ? [kalan] : [];
    }
    const cevap: Partial<Record<Alan, string>> = { ...o.cevap, ...b.cevap };
    for (const alan of ALANLAR) {
      const [x, y, z] = [t?.cevap[alan] ?? '', b.cevap[alan] ?? '', o.cevap[alan] ?? ''];
      if (y === z) continue;
      if (y === x) cevap[alan] = z;
      else if (z !== x && z.trim() && !y.includes(z))
        ayri.push({ id: yeniNo(), neden: 'sekme', aday: id, alan, metin: z });
    }
    return [
      {
        ...o,
        ...b,
        cevap,
        is: isaretBirlestir(t?.is ?? {}, b.is, o.is),
        denetim: isaretBirlestir(t?.denetim ?? {}, b.denetim, o.denetim),
      },
    ];
  });
  const eski = new Set(taban.kalanlar.map((x) => x.id));
  const [bNo, oNo] = [burada, orada].map((k) => new Set(k.kalanlar.map((x) => x.id)));
  const kalanlar = [
    ...new Map([...orada.kalanlar, ...burada.kalanlar].map((x) => [x.id, x])).values(),
  ].filter((x) => !eski.has(x.id) || (bNo?.has(x.id) && oNo?.has(x.id)));
  const secilen = burada.secilen !== taban.secilen ? burada.secilen : orada.secilen;
  return adaySec({ ...orada, ...burada, adaylar, kalanlar: [...kalanlar, ...ayri] }, secilen ?? null);
}

/** Nothing of the student's own is in it. */
export const bosMu = (k: KonuKaydi): boolean =>
  !k.kalanlar.length &&
  k.adaylar.every((a) => !kacCevap(a) && !Object.keys(a.is).length && !Object.keys(a.denetim).length);

/**
 * The candidates of a backup beside the ones here. Nothing here is replaced: an answer that reads differently in the file is
 * set aside, and the marks of a candidate that is here already stay as they are, since the file may be the older one.
 * Returns `burada` itself when the file brings nothing new.
 */
export function yedektenEkle(burada: KonuKaydi, gelen: KonuKaydi): KonuKaydi {
  if (bosMu(burada)) return bosMu(gelen) ? burada : gelen;
  const m = birlestir(bosKayit(), burada, gelen);
  const buradaki = new Map(burada.adaylar.map((a) => [a.id, a]));
  const adaylar = [
    ...burada.adaylar.map((a) => ({ ...a, cevap: m.adaylar.find((x) => x.id === a.id)?.cevap ?? a.cevap })),
    ...m.adaylar.filter((a) => !buradaki.has(a.id)),
  ];
  const bilinen = new Set([...burada.kalanlar, ...gelen.kalanlar].map((x) => x.id));
  const yeri = (x: Kalan) => JSON.stringify([x.aday, x.alan, x.metin]);
  const duran = new Set(burada.kalanlar.map(yeri));
  const kalanlar = [
    ...burada.kalanlar,
    ...m.kalanlar
      .filter((x) => !burada.kalanlar.some((y) => y.id === x.id) && !duran.has(yeri(x)))
      .map((x) => (bilinen.has(x.id) ? x : { ...x, neden: 'yedek' as const })),
  ];
  const yeni =
    adaylar.length > burada.adaylar.length ||
    kalanlar.length > burada.kalanlar.length ||
    adaylar.some((a) => ALANLAR.some((x) => cevabi(a, x) !== cevabi(adayi(burada, a.id), x)));
  return yeni ? { ...burada, adaylar, kalanlar } : burada;
}

/** `okunamadi`: a record this version cannot read lies there. `yazilamadi`: the newest words are only on this page. */
export interface KonuDurumu {
  kayit: KonuKaydi;
  sorun: 'okunamadi' | 'yazilamadi' | null;
}
export interface KonuDeposu {
  al(): KonuDurumu;
  abone(f: () => void): () => void;
  degistir(f: (k: KonuKaydi) => KonuKaydi): void;
  /** A `storage` event of this record. */
  baskaYazdi(once: string | null, simdi: string | null): void;
  /** The record that could not be read, as it is stored. */
  ham(): string | null;
  /** Starts over the unreadable record once a copy of it was read back; false when there is no room for the copy. */
  yenidenBasla(): boolean;
  /** The copies of such records. */
  ayrilanlar(): string[];
  /** Keeps one more copy; false when it could not be read back. */
  ayir(metin: string): boolean;
  ayrilanlariSil(): void;
}

/** The record of this browser, behind the tab protection of `yerelKopya`: written on every change, merged when refused. */
export function konuDeposu(depo = tarayiciDeposu()): KonuDeposu {
  const kopya = yerelKopya(KONU_ANAHTARI, depo);
  const ham = () => {
    try {
      return depo?.getItem(KONU_ANAHTARI) ?? null;
    } catch {
      return null;
    }
  };
  const oku = (): KonuKaydi | null => {
    const v = kopya.oku();
    return v ? konuCoz(v) : ham() === null ? bosKayit() : null;
  };
  const ayrilanlar = (): string[] => {
    let v: string | null = null;
    try {
      v = depo?.getItem(AYRI_ANAHTARI) ?? null;
      const l: unknown = JSON.parse(v ?? '[]');
      if (Array.isArray(l) && l.every((x) => typeof x === 'string')) return l;
    } catch {
      // Not a list: kept as one more copy.
    }
    return v === null ? [] : [v];
  };
  const ayir = (metin: string): boolean => {
    const l = ayrilanlar();
    if (l.includes(metin)) return true;
    try {
      depo?.setItem(AYRI_ANAHTARI, JSON.stringify([...l, metin]));
    } catch {
      return false;
    }
    return ayrilanlar().includes(metin);
  };
  const ilk = oku();
  /** What this page last saw stored. */
  let taban = ilk ?? bosKayit();
  let durum: KonuDurumu = { kayit: taban, sorun: ilk ? null : 'okunamadi' };
  const dinleyen = new Set<() => void>();
  const koy = (kayit: KonuKaydi, sorun: KonuDurumu['sorun']) => {
    durum = { kayit, sorun };
    for (const f of dinleyen) f();
  };
  const sakla = (k: KonuKaydi) => {
    let yazilacak = k;
    let oldu = kopya.yaz(yazilacak);
    if (!oldu && kopya.eski) {
      const orada = oku();
      if (!orada) return koy(k, 'okunamadi');
      yazilacak = birlestir(taban, k, orada);
      taban = orada;
      oldu = kopya.yaz(yazilacak);
    }
    if (oldu) taban = yazilacak;
    koy(yazilacak, oldu ? null : 'yazilamadi');
  };
  return {
    al: () => durum,
    ham,
    abone(f) {
      dinleyen.add(f);
      return () => dinleyen.delete(f);
    },
    degistir(f) {
      const yeni = f(durum.kayit);
      if (yeni === durum.kayit) return;
      if (durum.sorun === 'okunamadi') koy(yeni, 'okunamadi');
      else sakla(yeni);
    },
    baskaYazdi(once, simdi) {
      // Deleted entries have nothing to take over; the next word here writes the record again.
      if (simdi === null || durum.sorun === 'okunamadi') return;
      let gelen: KonuKaydi | null = null;
      try {
        gelen = konuCoz(JSON.parse(simdi));
      } catch {
        // not a record of this page
      }
      const ne = kopya.baskaYazdi(once, simdi, !!gelen);
      if (ne === 'biliniyor') return;
      if (ne === 'geride' || !gelen) return sakla(durum.kayit);
      // `gordugu` belongs to yerelKopya; the rest of the entry is the record.
      const temiz = { ...gelen } as KonuKaydi & { gordugu?: unknown; hesap?: unknown };
      delete temiz.gordugu;
      delete temiz.hesap;
      taban = temiz;
      koy(temiz, null);
    },
    yenidenBasla() {
      if (durum.sorun !== 'okunamadi') return true;
      // Another tab may have started over meanwhile; its words are joined, not written over.
      const orada = oku();
      const metin = ham();
      if (!orada && metin !== null && !ayir(metin)) return false;
      taban = orada ?? bosKayit();
      sakla(orada ? birlestir(bosKayit(), durum.kayit, orada) : durum.kayit);
      return true;
    },
    ayrilanlar,
    ayir,
    ayrilanlariSil() {
      try {
        depo?.setItem(AYRI_ANAHTARI, '[]');
      } catch {
        // stays; the page goes on showing it
      }
    },
  };
}

let tek: KonuDeposu | null = null;
export function konular(): KonuDeposu {
  if (tek) return tek;
  const d = konuDeposu();
  if (typeof window === 'undefined') return d;
  window.addEventListener('storage', (e) => {
    if (e.key === KONU_ANAHTARI) d.baskaYazdi(e.oldValue, e.newValue);
  });
  return (tek = d);
}
