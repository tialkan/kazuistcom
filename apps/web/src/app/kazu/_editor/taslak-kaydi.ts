/**
 * The draft as one page sees it. Writes go one after another, each only over what this page last saw (depo.ts). "Saved"
 * is said only when the transaction completed. A closing page cannot wait for that, so what is still on its way is also
 * left in localStorage (the "tail") and taken over at the next opening.
 */
import type { Bag, YerelKopya } from '../_cekirdek/hesap.ts';
import {
  ayriSakla,
  ESKI_ANAHTAR,
  eskiVeri,
  type Ayrilan,
  type Depo,
  type Kayit,
  type Surum,
} from './depo.ts';

export const KUYRUK_ANAHTARI = 'kazu.taslak.kurtarma.v1';

type Kutu = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Kuyruk = Kayit & { taban: Surum | null };

export interface TaslakKaydi extends YerelKopya {
  yaz(govde: object, bag?: Bag | null): Promise<boolean>;
  /** Reads the stored record again; the page is up to date afterwards. */
  yukle(): Promise<Record<string, unknown> | null>;
  /** `yukle`, then takes over the tail of a closed page and the entry of earlier versions. Only for the writing tab. */
  benimse(): Promise<Record<string, unknown> | null>;
  /** The page is going away: what is not confirmed yet is left in the tail, synchronously. */
  acilKaydet(): void;
  /** Resolves when every write issued so far has ended. */
  bitir(): Promise<void>;
  /** Text on this page that is not confirmed as stored. */
  bekliyor(): boolean;
  /** A tab that gave up the draft writes nothing more, not even a late account version. */
  izinVer(v: boolean): void;
  /** The last read of the store failed: "no draft" is then not known. */
  okumaHatasi(): boolean;
  /** The stored record when `oku` cannot read it, as it lies there; null when there is none or it can be read. */
  okunamayan(): string | null;
  /** Keeps a text that is not the current one; also the thesis journey a backup takes the place of. */
  ayir(veri: string, neden: Ayrilan['neden'], tur?: Ayrilan['tur']): Promise<boolean>;
  /** The kept drafts. */
  ayrilanlar(): Promise<Ayrilan[]>;
  ayrilaniSil(no: string): Promise<void>;
  /** Makes a kept text the current one; the current one is kept in its place. Without an account link. */
  ayrilaniAc(no: string): Promise<boolean>;
}

const rasgele = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function coz(veri: string | undefined): { govde: Record<string, unknown>; bag: Bag | null } | null {
  try {
    const v: unknown = JSON.parse(veri ?? 'null');
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
    const { hesap, ...govde } = v as Record<string, unknown>;
    const b = hesap as Partial<Bag> | undefined;
    const bag =
      b && typeof b.id === 'string' && typeof b.surum === 'number' && typeof b.imza === 'string'
        ? { id: b.id, surum: b.surum, imza: b.imza }
        : null;
    return { govde, bag };
  } catch {
    return null;
  }
}

export function taslakKaydi(
  depoAl: () => Promise<Depo>,
  kutu: Kutu | null,
  /** Another page wrote the draft; this one stopped writing. */
  eskiKaldi: () => void = () => {},
): TaslakKaydi {
  const ben = rasgele();
  let depoSozu: Promise<Depo> | null = null;
  const depo = () => (depoSozu ??= depoAl());
  /** The stored record this page last saw or wrote. */
  let taban: Kayit | null = null;
  /** The newest record this page issued; equal to `taban` once it is stored. */
  let son: Kayit | null = null;
  let bag: Bag | null = null;
  let eski = false;
  let hata = false;
  let izin = true;
  let zincir: Promise<unknown> = Promise.resolve();

  const kuyrukOku = (): Kuyruk | null => {
    try {
      const v = JSON.parse(kutu?.getItem(KUYRUK_ANAHTARI) ?? 'null') as Partial<Kuyruk> | null;
      return v && typeof v.veri === 'string' && typeof v.sira === 'number' && typeof v.yazan === 'string'
        ? { sira: v.sira, yazan: v.yazan, veri: v.veri, taban: v.taban ?? null }
        : null;
    } catch {
      return null;
    }
  };
  const kuyrukSil = () => {
    try {
      kutu?.removeItem(KUYRUK_ANAHTARI);
    } catch {
      // blocked storage holds no tail
    }
  };
  const kuyrukYaz = () => {
    if (!son || son === taban || eski || !izin) return;
    try {
      const t: Kuyruk = { ...son, taban: taban ? { sira: taban.sira, yazan: taban.yazan } : null };
      kutu?.setItem(KUYRUK_ANAHTARI, JSON.stringify(t));
    } catch {
      // no room here either; the page says the save failed
    }
  };

  const ayir: TaslakKaydi['ayir'] = async (veri, neden, tur) => ayriSakla(await depo(), veri, neden, tur);

  /** `geriAl`: a text put in place of the one on the page; when it cannot be stored, the page keeps the old one. */
  const gonder = (veri: string, b: Bag | null, geriAl: boolean): Promise<boolean> => {
    if (eski || !izin) return Promise.resolve(false);
    if (son && son === taban && son.veri === veri) {
      bag = b;
      return Promise.resolve(true);
    }
    const onceki = { son, bag };
    const yeni: Kayit = { sira: (son?.sira ?? 0) + 1, yazan: ben, veri };
    son = yeni;
    bag = b;
    const sonuc = zincir.then(async () => {
      if (eski || !izin) return false;
      const r = await (await depo()).yaz(yeni, taban);
      if (r === 'tamam') {
        taban = yeni;
        const t = kuyrukOku();
        if (t && t.yazan === ben && t.sira <= yeni.sira) kuyrukSil();
        return true;
      }
      if (r === 'eski') {
        eski = true;
        await ayir(son?.veri ?? veri, 'baska-sekme');
        eskiKaldi();
      } else if (geriAl) {
        if (son === yeni) son = onceki.son;
        if (bag === b) bag = onceki.bag;
      } else kuyrukYaz();
      return false;
    });
    zincir = sonuc.catch(() => {});
    return sonuc.catch(() => false);
  };

  const oku = () => coz(son?.veri)?.govde ?? null;
  const okunamayan = () => (son && !coz(son.veri) ? son.veri : null);
  const yukle = async () => {
    await zincir;
    hata = false;
    const k = await (await depo()).oku().catch(() => {
      hata = true;
      return null;
    });
    taban = son = k;
    bag = coz(k?.veri)?.bag ?? null;
    eski = false;
    return oku();
  };

  /** Takes a record found outside the store: it becomes the current one only when it is stored and read back. */
  const tasi = async (kayit: Kayit) => {
    const d = await depo();
    if ((await d.yaz(kayit, taban).catch(() => 'dolu')) === 'tamam' && (await d.oku())?.veri === kayit.veri) {
      taban = son = kayit;
      bag = coz(kayit.veri)?.bag ?? null;
      return true;
    }
    // No room: show it, leave it where it is, and let the next save try again.
    son = kayit;
    bag = coz(kayit.veri)?.bag ?? null;
    return false;
  };

  return {
    get bag() {
      return bag;
    },
    oku,
    okunamayan,
    okumaHatasi: () => hata,
    yaz: (govde, b) =>
      gonder(
        JSON.stringify({ ...govde, hesap: (b === undefined ? bag : b) ?? undefined }),
        b === undefined ? bag : b,
        b !== undefined,
      ),
    bagla(b, govde) {
      void gonder(JSON.stringify({ ...govde, hesap: b ?? undefined }), b, false);
      bag = b;
    },
    yeni() {
      bag = null;
    },
    yukle,
    async benimse() {
      await yukle();
      izin = true;
      const t = kuyrukOku();
      if (t) {
        const bizden = taban
          ? (taban.yazan === t.yazan && taban.sira < t.sira) ||
            (t.taban?.sira === taban.sira && t.taban.yazan === taban.yazan)
          : !t.taban;
        if (taban?.veri === t.veri) kuyrukSil();
        else if (bizden) {
          if (await tasi({ sira: t.sira, yazan: t.yazan, veri: t.veri })) kuyrukSil();
        } else if (await ayir(t.veri, 'yarim-kayit')) kuyrukSil();
      }
      let ham: string | null = null;
      try {
        ham = (await depo()).tur === 'yerel' ? null : (kutu?.getItem(ESKI_ANAHTAR) ?? null);
      } catch {
        // blocked storage holds nothing to move
      }
      if (ham !== null) {
        const veri = eskiVeri(ham);
        // Removed only once a copy of it was read back from the new place.
        const tasindi = !son
          ? await tasi({ sira: 1, yazan: ben, veri })
          : son.veri === veri
            ? son === taban
            : await ayir(veri, 'eski-surum');
        if (tasindi) {
          try {
            kutu?.removeItem(ESKI_ANAHTAR);
          } catch {
            // stays; it is compared again next time
          }
        }
      }
      return oku();
    },
    acilKaydet: kuyrukYaz,
    bitir: async () => {
      await zincir;
    },
    bekliyor: () => son !== taban,
    izinVer: (v) => {
      izin = v;
    },
    ayir,
    ayrilanlar: async () => (await (await depo()).ayrilanlar().catch(() => [])).filter((a) => !a.tur),
    ayrilaniSil: async (no) => (await depo()).sil(no),
    async ayrilaniAc(no) {
      const d = await depo();
      const a = (await d.ayrilanlar()).find((x) => x.no === no);
      const v = coz(a?.veri);
      if (!v) return false;
      if (son && !(await ayir(son.veri, okunamayan() === null ? 'degistirildi' : 'okunamadi'))) return false;
      // No account link: an old version number here would send this text over a newer one without a question.
      if (!(await gonder(JSON.stringify(v.govde), null, true))) return false;
      await d.sil(no);
      return true;
    },
  };
}
