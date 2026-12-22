/**
 * Keeps one /kazu document (the draft or the thesis journey) in the student's account (contract v1.7, ADR-0042).
 * The browser copy stays the working copy; the account copy follows it. Nothing is stored in the account until the
 * student asks for it, and nothing is overwritten on either side without a question: when both sides changed, the
 * student chooses, and the copy that loses is kept as a backup in this browser.
 */
export type BelgeTuru = 'taslak' | 'yolculuk';
export type Govde = Record<string, unknown>;
export interface Icerik {
  title: string;
  body: Govde;
}
export interface Belge extends Icerik {
  id: string;
  kind: BelgeTuru;
  version: number;
  updatedAt: string;
}
export type BelgeOzeti = Omit<Belge, 'body'>;

export type HesapDurumu =
  /** Not stored in the account. */
  | { t: 'kapali' }
  | { t: 'kaydediliyor' }
  | { t: 'kaydedildi' }
  /** Both sides changed; `belge` is the account's copy. `yedeksiz`: no room here to keep the losing copy. */
  | { t: 'cakisma'; belge: Belge; yedeksiz?: true }
  | { t: 'oturum' }
  /** Deleted elsewhere, or this browser is signed in to another account. */
  | { t: 'yok' }
  | { t: 'buyuk' }
  | { t: 'sinir'; mesaj: string }
  | { t: 'hata' };

interface Bag {
  id: string;
  surum: number;
  /** Fingerprint of the content both sides last agreed on. */
  imza: string;
}

type Depo = Pick<Storage, 'getItem' | 'setItem'>;
type Getir = (yol: string, init?: RequestInit) => Promise<Response>;

const UC = '/api/v1/kazu-documents';
const BAGLAR = 'kazu.hesap.v1';
export const yedekAnahtari = (t: BelgeTuru) => `kazu.${t}.yedek.v1`;
const GECIKME = 5_000;
const YENIDEN = 30_000;

export const tarayiciDeposu = (): Depo | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};
const agdan: Getir = (yol, init) => fetch(yol, { credentials: 'same-origin', ...init });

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
const ESSIZ_VEKIL = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/** 53 bit fingerprint (cyrb53); it only answers "is this the text we agreed on", it protects nothing. */
export function imza(i: Icerik): string {
  const s = JSON.stringify(kanonik({ title: i.title, body: i.body }));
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

function baglar(d: Depo | null): Partial<Record<BelgeTuru, Bag>> {
  try {
    const v = JSON.parse(d?.getItem(BAGLAR) ?? '{}') as Partial<Record<BelgeTuru, Bag>> | null;
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
const bagOku = (t: BelgeTuru, d: Depo | null): Bag | null => {
  const b = baglar(d)[t];
  return b && typeof b.id === 'string' && typeof b.surum === 'number' && typeof b.imza === 'string'
    ? b
    : null;
};
function bagYaz(t: BelgeTuru, b: Bag | null, d: Depo | null): void {
  try {
    d?.setItem(BAGLAR, JSON.stringify({ ...baglar(d), [t]: b ?? undefined }));
  } catch {
    // Storage full or blocked: this page still knows the link; the next visit asks the account again.
  }
}

/** Forgets the account copy: a new draft in this browser must never be written over the old one there. */
export const bagiKopar = (t: BelgeTuru, d = tarayiciDeposu()) => bagYaz(t, null, d);

/** The answer turned into a state, or the parsed body. */
async function yanit<T>(
  r: Response,
): Promise<{ ok: true; v: T } | { ok: false; d: HesapDurumu; durum: number }> {
  if (r.ok) return { ok: true, v: (r.status === 204 ? null : await r.json()) as T };
  const govde = (await r.json().catch(() => null)) as { message?: unknown } | null;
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

/** Opens an account document in this browser: links it and returns its content; the caller stores that. */
export async function hesaptanAc(
  t: BelgeTuru,
  id: string,
  getir: Getir = agdan,
  depo = tarayiciDeposu(),
): Promise<{ ok: true; belge: Belge } | { ok: false; d: HesapDurumu }> {
  try {
    const r = await yanit<Belge>(await getir(`${UC}/${id}`));
    if (!r.ok) return r;
    bagYaz(t, { id, surum: r.v.version, imza: imza(r.v) }, depo);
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
  hesaptakiniAc(): void;
  buradakiniKoru(): Promise<void>;
  /** Deletes the account copy; the browser copy stays. */
  sil(): Promise<void>;
  kapat(): void;
}

export function saklayici(o: {
  tur: BelgeTuru;
  icerik: () => Icerik;
  /** Puts the account's content into the page and into the browser copy. */
  uygula: (b: Belge) => void;
  durum: (d: HesapDurumu) => void;
  getir?: Getir;
  depo?: Depo | null;
}): Saklayici {
  const getir = o.getir ?? agdan;
  const depo = o.depo === undefined ? tarayiciDeposu() : o.depo;
  // Kept in memory: another tab that saves first makes this tab's version old, and that must show as a conflict.
  let bag = bagOku(o.tur, depo);
  let cakisan: Belge | null = null;
  let zaman: ReturnType<typeof setTimeout> | null = null;
  let gidiyor: Promise<void> | null = null;
  let kapali = false;
  /** The document is gone: stop sending until the student asks again. */
  let yok = false;

  const bildir = (d: HesapDurumu) => {
    yok = d.t === 'yok';
    if (!kapali) o.durum(d);
  };
  const bagla = (b: Bag | null) => {
    bag = b;
    bagYaz(o.tur, b, depo);
  };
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

  /** The account holds another version than the one this page knew. */
  const karsilastir = (b: Belge) => {
    if (!bag) return;
    const burada = imza(o.icerik());
    const hesapta = imza(b);
    if (burada === hesapta) {
      bagla({ id: b.id, surum: b.version, imza: hesapta });
      bildir({ t: 'kaydedildi' });
    } else if (burada === bag.imza) {
      bagla({ id: b.id, surum: b.version, imza: hesapta });
      o.uygula(b);
      bildir({ t: 'kaydedildi' });
    } else {
      cakisan = b;
      bildir({ t: 'cakisma', belge: b });
    }
  };
  const oku = async (id: string) => {
    const r = await yanit<Belge>(await getir(`${UC}/${id}`));
    if (!r.ok) bildir(r.d);
    return r.ok ? r.v : null;
  };

  const yaz = async (): Promise<void> => {
    if (!bag || cakisan) return;
    const i = o.icerik();
    const yeni = imza(i);
    if (yeni === bag.imza) return bildir({ t: 'kaydedildi' });
    bildir({ t: 'kaydediliyor' });
    try {
      const r = await yanit<BelgeOzeti>(
        await getir(`${UC}/${bag.id}`, json('PUT', { kind: o.tur, baseVersion: bag.surum, ...i })),
      );
      if (r.ok) {
        bagla({ id: bag.id, surum: r.v.version, imza: yeni });
        bildir({ t: 'kaydedildi' });
        if (imza(o.icerik()) !== yeni) kur(GECIKME);
      } else if (r.durum === 409) {
        const b = await oku(bag.id);
        if (b) karsilastir(b);
      } else {
        bildir(r.d);
        if (r.d.t === 'hata') kur(YENIDEN);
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

  const basla = async (): Promise<void> => {
    bildir({ t: 'kaydediliyor' });
    const i = o.icerik();
    try {
      const r = await yanit<BelgeOzeti>(await getir(UC, json('POST', { kind: o.tur, ...i })));
      if (r.ok) {
        bagla({ id: r.v.id, surum: r.v.version, imza: imza(i) });
        return bildir({ t: 'kaydedildi' });
      }
      if (r.durum !== 409 || o.tur !== 'yolculuk') return bildir(r.d);
      // One journey per account: it was stored from another device, so the student chooses between the two.
      const l = await hesaptakiler('yolculuk', getir);
      const var_ = l.ok ? l.belgeler[0] : undefined;
      const b = var_ ? await oku(var_.id) : null;
      if (!b) return bildir(l.ok ? { t: 'hata' } : l.d);
      bagla({ id: b.id, surum: b.version, imza: '' });
      karsilastir(b);
    } catch {
      bildir({ t: 'hata' });
    }
  };
  const simdi = async (): Promise<void> => {
    dur();
    await gonder();
  };

  return {
    basla,
    simdi,
    yeniden: () => (bag ? simdi() : basla()),
    async ac() {
      if (!bag) return bildir({ t: 'kapali' });
      try {
        const b = await oku(bag.id);
        if (!b) return;
        if (b.version === bag.surum) await gonder();
        else karsilastir(b);
      } catch {
        bildir({ t: 'hata' });
        kur(YENIDEN);
      }
    },
    degisti() {
      if (bag && !cakisan && !yok) kur(GECIKME);
    },
    hesaptakiniAc() {
      if (!cakisan) return;
      const b = cakisan;
      try {
        depo?.setItem(yedekAnahtari(o.tur), JSON.stringify(o.icerik()));
      } catch {
        // No room for a backup: keep the choice open instead of losing the browser copy.
        return bildir({ t: 'cakisma', belge: b, yedeksiz: true });
      }
      cakisan = null;
      dur();
      bagla({ id: b.id, surum: b.version, imza: imza(b) });
      o.uygula(b);
      bildir({ t: 'kaydedildi' });
    },
    async buradakiniKoru() {
      if (!cakisan) return;
      bagla({ id: cakisan.id, surum: cakisan.version, imza: imza(cakisan) });
      cakisan = null;
      await gonder();
    },
    async sil() {
      if (!bag) return;
      dur();
      await gidiyor;
      dur();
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
