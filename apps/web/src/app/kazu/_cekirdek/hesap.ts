import type { KazuDocument, KazuDocumentMeta } from '@kazuist/contracts';
import { kayitlar, kayitlariBirlestir } from './yz-kayit.ts';

/**
 * Keeps one /kazu document (the draft or the thesis journey) in the student's account (contract v1.7, ADR-0042).
 * The browser copy stays the working copy; the account copy follows it. Nothing is stored in the account until the
 * student asks for it. When both sides changed nothing is overwritten: the student chooses, and the text that was
 * not chosen is kept in this browser and can be brought back.
 */
export type BelgeTuru = KazuDocumentMeta['kind'];
export type Belge = KazuDocument;
export type BelgeOzeti = KazuDocumentMeta;
export interface Icerik {
  title: string;
  body: Record<string, unknown>;
}
/** The account version a text is based on. */
export interface Bag {
  id: string;
  surum: number;
  /** Fingerprint of that version. */
  imza: string;
}

export type HesapDurumu =
  /** Not stored in the account. */
  | { t: 'kapali' }
  | { t: 'kaydediliyor' }
  /** `yedek`: the text that was not chosen in an earlier conflict can be brought back. */
  | { t: 'kaydedildi'; yedek: boolean }
  /**
   * Both sides changed; `belge` is the account's copy. `yedeksiz`: this browser has no room to keep the other text.
   * `yabanci`: the account's copy holds content this page cannot open, so it is neither taken nor written over.
   */
  | { t: 'cakisma'; belge: Belge; yedeksiz?: true; yabanci?: true }
  | { t: 'oturum' }
  /** Deleted elsewhere, or this browser is signed in to another account. */
  | { t: 'yok' }
  | { t: 'buyuk' }
  | { t: 'sinir'; mesaj: string }
  | { t: 'hata' };

type Depo = Pick<Storage, 'getItem' | 'setItem'>;
type Getir = (yol: string, init?: RequestInit) => Promise<Response>;

const UC = '/api/v1/kazu-documents';
export const yedekAnahtari = (t: BelgeTuru) => `kazu.${t}.yedek.v1`;
const GECIKME = 5_000;
const YENIDEN = 30_000;

export const tarayiciDeposu = (): Depo | null => {
  // The server renders the page too, and Node has a localStorage of its own.
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};
const agdan: Getir = (yol, init) => fetch(yol, { credentials: 'same-origin', ...init });

const ESSIZ_VEKIL = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/** Sorted keys, and the two changes PostgreSQL makes to text (ADR-0042 item 5), so both sides compare equal. */
function kanonik(v: unknown): unknown {
  if (typeof v === 'string') return v.replaceAll('\u0000', '').replace(ESSIZ_VEKIL, '\uFFFD');
  if (Array.isArray(v)) return v.map(kanonik);
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.entries(v)
        .filter(([, x]) => x !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, x]) => [k, kanonik(x)]),
    );
  return v;
}

const nesne = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

/**
 * A block's `id` says which block it is, not what it says, so it is left out of the fingerprint: an older draft that
 * gets its ids on opening is still the same text, here and in a fingerprint stored before ids existed.
 */
function kimliksiz(dugum: unknown): unknown {
  const d = nesne(dugum);
  if (!d) return dugum;
  const { attrs, content, ...kalan } = d;
  const ozellik = Object.fromEntries(Object.entries(nesne(attrs) ?? {}).filter(([k]) => k !== 'id'));
  return {
    ...kalan,
    ...(Object.keys(ozellik).length ? { attrs: ozellik } : {}),
    ...(Array.isArray(content) ? { content: content.map(kimliksiz) } : {}),
  };
}

/**
 * 53 bit fingerprint (cyrb53); it only answers "is this the text we agreed on", it protects nothing. The AI usage
 * list (`yz`) is left out: it is joined, never chosen, so a difference there is no conflict.
 */
export function imza(i: Icerik): string {
  const body = { ...i.body, yz: undefined, govde: kimliksiz(i.body.govde) };
  return ozet(JSON.stringify(kanonik({ title: i.title, body })));
}
function ozet(s: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let n = 0; n < s.length; n++) {
    const c = s.charCodeAt(n);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `${s.length.toString(36)}.${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`;
}
export const bagi = (b: Belge): Bag => ({ id: b.id, surum: b.version, imza: imza(b) });

function bagCoz(v: unknown): Bag | null {
  const b = nesne(v);
  return b && typeof b.id === 'string' && typeof b.surum === 'number' && typeof b.imza === 'string'
    ? { id: b.id, surum: b.surum, imza: b.imza }
    : null;
}

/**
 * The browser copy of one document. The account version it is based on lives in the same storage entry (`hesap`), so
 * a text can never be paired with the version of another text: not when a second tab wrote the entry, and not when
 * the storage is full. A wrong pair would send an old text over a newer one without a question.
 */
export interface YerelKopya {
  readonly bag: Bag | null;
  /** Reads the entry again, with its version. */
  oku(): Record<string, unknown> | null;
  /** False in private mode or with full storage: the page keeps working, but it must not say "saved". */
  yaz(govde: object, bag?: Bag | null): boolean | Promise<boolean>;
  /** `govde`, the text on the page, is now based on `b`. The entry of another tab is left alone. */
  bagla(b: Bag | null, govde: object): void;
  /** The next text is a new document. */
  yeni(): void;
}

/** A `YerelKopya` in localStorage, which any open tab can write: this page writes only over what it last saw. */
export interface SekmeliKopya extends YerelKopya {
  yaz(govde: object, bag?: Bag | null): boolean;
  /** Another tab wrote something this page had not seen. Nothing is written any more until `oku`. */
  readonly eski: boolean;
  /**
   * A `storage` event: another tab put `simdi` in place of `once`. `alindi`: that tab had seen what this page holds and
   * went on from it, so its entry is taken over and nothing is lost. `biliniyor`: late news, this page is past it.
   * `geride`: the page fell behind. `acilir`: this page can open the entry.
   */
  baskaYazdi(once: string | null, simdi: string, acilir: boolean): 'alindi' | 'biliniyor' | 'geride';
}

export function yerelKopya(anahtar: string, depo = tarayiciDeposu()): SekmeliKopya {
  let bag: Bag | null = null;
  /** The entry as this page last read or wrote it. */
  let ham: string | null = null;
  let eski = false;
  /** The page holds text that could not be stored, so `ham` is not all of it. */
  let eksik = false;
  const yaz = (govde: object, b: Bag | null = bag) => {
    if (!depo || eski) return false;
    // `gordugu`: the entry this one was written over, as this page knew it. Two tabs that write at the same moment both
    // pass the check below; the mark tells the other one that its text was not seen (`oldValue` does not).
    const yeni = JSON.stringify({
      ...govde,
      hesap: b ?? undefined,
      gordugu: ham === null ? undefined : ozet(ham),
    });
    try {
      const duran = depo.getItem(anahtar);
      // An entry that was deleted has nothing to lose.
      if (duran !== null && duran !== ham) {
        eski = true;
        return false;
      }
      depo.setItem(anahtar, yeni);
    } catch {
      eksik = true;
      return false;
    }
    eksik = false;
    ham = yeni;
    bag = b;
    return true;
  };
  return {
    get bag() {
      return bag;
    },
    get eski() {
      return eski;
    },
    oku() {
      bag = null;
      eski = eksik = false;
      try {
        ham = depo?.getItem(anahtar) ?? null;
        const v = nesne(JSON.parse(ham ?? 'null'));
        if (!v) return null;
        const { hesap, ...govde } = v;
        delete govde.gordugu;
        bag = bagCoz(hesap);
        return govde;
      } catch {
        return null;
      }
    },
    yaz,
    baskaYazdi(once, simdi, acilir) {
      try {
        if (simdi === ham || depo?.getItem(anahtar) === ham) return 'biliniyor';
        const v = acilir ? nesne(JSON.parse(simdi)) : null;
        // A tab of an older version leaves no mark.
        const gordu = ham !== null && once === ham && (v?.gordugu === undefined || v.gordugu === ozet(ham));
        if (v && gordu && !eski && !eksik) {
          ham = simdi;
          bag = bagCoz(v.hesap);
          return 'alindi';
        }
      } catch {
        // Neither can be told: nothing is written over it.
      }
      eski = true;
      return 'geride';
    },
    bagla(b, govde) {
      bag = b;
      try {
        if (depo && depo.getItem(anahtar) === ham) yaz(govde, b);
      } catch {
        // Storage blocked: the page still knows the version.
      }
    },
    yeni() {
      bag = null;
    },
  };
}

type Yanit<T> = { ok: true; v: T } | { ok: false; d: HesapDurumu; durum: number };
async function yanit<T>(r: Response): Promise<Yanit<T>> {
  if (r.ok) return { ok: true, v: (r.status === 204 ? null : await r.json()) as T };
  const govde = nesne(await r.json().catch(() => null));
  const d: HesapDurumu =
    r.status === 401
      ? { t: 'oturum' }
      : r.status === 404
        ? { t: 'yok' }
        : r.status === 413
          ? { t: 'buyuk' }
          : r.status === 409 && typeof govde?.message === 'string'
            ? { t: 'sinir', mesaj: govde.message }
            : { t: 'hata' };
  return { ok: false, d, durum: r.status };
}
const json = (method: string, v: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(v),
});

/** Account documents of one kind, for opening them on another device. */
export async function hesaptakiler(
  t: BelgeTuru,
  getir: Getir = agdan,
): Promise<{ ok: true; belgeler: BelgeOzeti[] } | { ok: false; d: HesapDurumu }> {
  try {
    const r = await yanit<BelgeOzeti[]>(await getir(UC));
    return r.ok ? { ok: true, belgeler: r.v.filter((b) => b.kind === t) } : r;
  } catch {
    return { ok: false, d: { t: 'hata' } };
  }
}

/** One account document. Its AI usage list joins the one here, so the declaration covers every device. */
export async function hesaptanOku(
  id: string,
  getir: Getir = agdan,
  depo = tarayiciDeposu(),
): Promise<{ ok: true; belge: Belge } | { ok: false; d: HesapDurumu }> {
  try {
    const r = await yanit<Belge>(await getir(`${UC}/${id}`));
    if (!r.ok) return r;
    if (depo) kayitlariBirlestir(nesne(r.v.body)?.yz, depo);
    return { ok: true, belge: r.v };
  } catch {
    return { ok: false, d: { t: 'hata' } };
  }
}

export interface Saklayici {
  /** First check when the page opens; quiet when nothing is stored in the account. */
  ac(): Promise<void>;
  /** The student asked for the account copy. */
  basla(): Promise<void>;
  /** The browser copy changed. */
  degisti(): void;
  /** Sends what is waiting (page hidden). */
  simdi(): Promise<void>;
  /** "Try again" after a failure: the first save or the next one. */
  yeniden(): Promise<void>;
  hesaptakiniAc(): Promise<void>;
  buradakiniKoru(): Promise<void>;
  /** Swaps the text on the page with the one kept from the last conflict. */
  yedegeDon(): Promise<void>;
  /** Deletes the account copy; the browser copy stays. */
  sil(): Promise<void>;
  kapat(): void;
}

export function saklayici(o: {
  tur: BelgeTuru;
  yerel: YerelKopya;
  /** What the page shows now, as the browser entry holds it and as the account holds it. */
  govde: () => object;
  icerik: () => Icerik;
  /** Shows another text and stores it here with its version. False when it cannot be opened or stored. */
  uygula: (i: Icerik, bag: Bag) => boolean | Promise<boolean>;
  /** Whether this page can open the text at all. Left out: every text. */
  acilabilir?: (i: Icerik) => boolean;
  durum: (d: HesapDurumu) => void;
  getir?: Getir;
  depo?: Depo | null;
}): Saklayici {
  const { yerel } = o;
  const getir = o.getir ?? agdan;
  const depo = o.depo === undefined ? tarayiciDeposu() : o.depo;
  let cakisan: { belge: Belge; yedeksiz?: true; yabanci?: true } | null = null;
  /** Another text is being put in place: what the page shows is neither the old nor the new one, so send nothing. */
  let uygulaniyor = false;
  let zaman: ReturnType<typeof setTimeout> | null = null;
  let gidiyor: Promise<void> | null = null;
  let kapali = false;
  /** The document is gone: send nothing until the student asks again. */
  let yok = false;

  const bildir = (d: HesapDurumu) => {
    yok = d.t === 'yok';
    if (!kapali) o.durum(d);
  };
  const cakisti = (belge: Belge, yedeksiz?: true) => {
    const yabanci = o.acilabilir ? !o.acilabilir(belge) : false;
    cakisan = { belge, ...(yabanci ? { yabanci } : yedeksiz ? { yedeksiz } : {}) };
    bildir({ t: 'cakisma', ...cakisan });
  };
  const uygula = async (i: Icerik, bag: Bag) => {
    uygulaniyor = true;
    try {
      return await o.uygula(i, bag);
    } finally {
      uygulaniyor = false;
    }
  };
  const bagla = (b: Bag | null) => yerel.bagla(b, o.govde());
  const gonderilen = (i: Icerik) => ({
    kind: o.tur,
    title: i.title,
    body: { ...i.body, yz: depo ? kayitlar(depo) : [] },
  });
  const kur = (ms: number) => {
    if (kapali || zaman !== null) return;
    zaman = setTimeout(() => {
      zaman = null;
      void gonder();
    }, ms);
  };
  const dur = () => {
    if (zaman !== null) clearTimeout(zaman);
    zaman = null;
  };

  const yedekHam = () => {
    try {
      return depo?.getItem(yedekAnahtari(o.tur)) ?? null;
    } catch {
      return null;
    }
  };
  /** The kept text, when it belongs to the document on the page. */
  const yedek = (): Icerik | null => {
    try {
      const v = nesne(JSON.parse(yedekHam() ?? 'null'));
      const body = nesne(v?.body);
      return v && body && typeof v.title === 'string' && v.id === yerel.bag?.id
        ? { title: v.title, body }
        : null;
    } catch {
      return null;
    }
  };
  const yedekYaz = (ham: string) => {
    try {
      if (!depo) return false;
      depo.setItem(yedekAnahtari(o.tur), ham);
      return true;
    } catch {
      return false;
    }
  };
  const yedekle = (id: string, i: Icerik) => yedekYaz(JSON.stringify({ id, title: i.title, body: i.body }));
  const kaydedildi = () => bildir({ t: 'kaydedildi', yedek: !!yedek() });

  /** The account holds another version than the one this page knew. */
  const karsilastir = async (b: Belge, bilinen: string | null) => {
    const burada = imza(o.icerik());
    const bag = bagi(b);
    if (burada === bag.imza) bagla(bag);
    else if (burada !== bilinen) return cakisti(b);
    else if (!(await uygula(b, bag))) return cakisti(b, true);
    kaydedildi();
  };
  const oku = async (id: string) => {
    const r = await hesaptanOku(id, getir, depo);
    if (!r.ok) bildir(r.d);
    return r.ok ? r.belge : null;
  };

  const yaz = async (): Promise<void> => {
    const bag = yerel.bag;
    if (!bag || cakisan || kapali || uygulaniyor) return;
    const i = o.icerik();
    const yeni = imza(i);
    if (yeni === bag.imza) return kaydedildi();
    bildir({ t: 'kaydediliyor' });
    try {
      const r = await yanit<BelgeOzeti>(
        await getir(`${UC}/${bag.id}`, json('PUT', { ...gonderilen(i), baseVersion: bag.surum })),
      );
      // The page moved on to another text while this one was on its way.
      if (yerel.bag !== bag) return;
      if (r.ok) {
        bagla({ id: bag.id, surum: r.v.version, imza: yeni });
        kaydedildi();
        if (imza(o.icerik()) !== yeni) kur(GECIKME);
      } else if (r.durum === 409) {
        const b = await oku(bag.id);
        if (b && yerel.bag === bag) await karsilastir(b, bag.imza);
      } else {
        bildir(r.d);
        if (r.durum === 429 || r.durum >= 500) kur(YENIDEN);
      }
    } catch {
      bildir({ t: 'hata' });
      kur(YENIDEN);
    }
  };
  /** One request at a time; a second caller waits for the running one, and what it missed is sent by the timer. */
  const gonder = (): Promise<void> => {
    gidiyor ??= yaz().finally(() => {
      gidiyor = null;
    });
    return gidiyor;
  };
  const simdi = (): Promise<void> => {
    dur();
    return gonder();
  };

  const basla = async (): Promise<void> => {
    bildir({ t: 'kaydediliyor' });
    const i = o.icerik();
    try {
      const r = await yanit<BelgeOzeti>(await getir(UC, json('POST', gonderilen(i))));
      if (r.ok) {
        const yeni = imza(i);
        bagla({ id: r.v.id, surum: r.v.version, imza: yeni });
        kaydedildi();
        if (imza(o.icerik()) !== yeni) kur(GECIKME);
        return;
      }
      if (r.durum !== 409 || o.tur !== 'yolculuk') return bildir(r.d);
      // One journey per account: it was stored from another device, so the student chooses between the two. The link
      // is written only with that choice; until then the journey here is based on nothing in the account.
      const l = await hesaptakiler('yolculuk', getir);
      const [var_] = l.ok ? l.belgeler : [];
      if (!var_) return bildir(l.ok ? { t: 'hata' } : l.d);
      const b = await oku(var_.id);
      if (b) await karsilastir(b, null);
    } catch {
      bildir({ t: 'hata' });
    }
  };

  return {
    basla,
    simdi,
    yeniden: () => (yerel.bag ? simdi() : basla()),
    async ac() {
      const bag = yerel.bag;
      if (!bag) return bildir({ t: 'kapali' });
      const b = await oku(bag.id);
      if (!b || yerel.bag !== bag) return;
      if (b.version === bag.surum) await gonder();
      else await karsilastir(b, bag.imza);
    },
    degisti() {
      if (yerel.bag && !cakisan && !yok) kur(GECIKME);
    },
    async hesaptakiniAc() {
      if (!cakisan || cakisan.yabanci || uygulaniyor) return;
      const { belge, yedeksiz } = cakisan;
      if (!yedekle(belge.id, o.icerik()) && !yedeksiz) return cakisti(belge, true);
      if (!(await uygula(belge, bagi(belge)))) return cakisti(belge, true);
      cakisan = null;
      dur();
      kaydedildi();
    },
    async buradakiniKoru() {
      // Text this page cannot read is never written over: it may be the student's newer work.
      if (!cakisan || cakisan.yabanci || uygulaniyor) return;
      const { belge, yedeksiz } = cakisan;
      if (!yedekle(belge.id, belge) && !yedeksiz) return cakisti(belge, true);
      cakisan = null;
      bagla(bagi(belge));
      await simdi();
    },
    async yedegeDon() {
      const eski = yedekHam();
      const y = yedek();
      const bag = yerel.bag;
      if (uygulaniyor || !y || !bag || eski === null || !yedekle(bag.id, o.icerik())) return;
      if (await uygula(y, bag)) kur(0);
      else yedekYaz(eski);
    },
    async sil() {
      dur();
      await gidiyor;
      dur();
      const bag = yerel.bag;
      if (!bag) return;
      try {
        const r = await yanit<null>(await getir(`${UC}/${bag.id}`, { method: 'DELETE' }));
        if (!r.ok && r.d.t !== 'yok') return bildir(r.d);
        cakisan = null;
        bagla(null);
        bildir({ t: 'kapali' });
      } catch {
        bildir({ t: 'hata' });
      }
    },
    kapat() {
      dur();
      kapali = true;
    },
  };
}
