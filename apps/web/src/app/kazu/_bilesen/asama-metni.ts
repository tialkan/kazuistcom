/** The texts of a stage as this student sees them: by programme, source of the data and method. */
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  acikIsler,
  ayEkle,
  ciltBekler,
  savunmaTarihi,
  gunEkle,
  isSirasi,
  insanlaDeney,
  izinGerekir,
  konuBelli,
  metinMaddeleri,
  sayilmayan,
  sure,
  yayinaDayali,
  yontemi,
  type Asama,
  type AsamaId,
  type Duzey,
  type Yolculuk,
  type Yontem,
} from '../_cekirdek/yolculuk.ts';
import {
  asamaSiniri,
  sinir,
  ULUSAL,
  ulusalGecerli,
  type KurumBilgisi,
} from '../_cekirdek/kurum-kurallari.ts';
import { gorunenAlanlar } from '../_cekirdek/yol-sorusu.ts';

const Y = tr.yol;
export const doldur = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => String(v[k] ?? m));
export const gun = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

export type AlanMetni = { etiket: string; ipucu?: string };
/** What the method changes in the data stage: two jobs, two labels and a hint. */
type YontemFarki = { deneme: string; plan?: string; cozum: string; ulasilan: string; sapma?: string };
export type AsamaMetni = {
  ad: string;
  ne: string;
  is: Record<string, string>;
  alan?: Record<string, AlanMetni>;
};
/**
 * A master's proposal shares the fields of the doctoral one; its text and jobs are its own. There and at the defence only
 * hints differ, by level and by method: the label goes to the model with the answer, the hint does not. The labels of the data
 * stage may follow the method, because nothing of that stage is sent. With published texts only, the stage is about
 * sources; with a permission, its first job no longer invites a change of the approved instrument.
 */
export function metin(id: AsamaId, y: Yolculuk): AsamaMetni {
  const yl = y.duzey === 'yl';
  const yontem = yontemi(y);
  if (id === 'oneri') {
    const { alan } = Y.asama.oneri;
    const gorunen = gorunenAlanlar(id, Object.keys(alan), y);
    const yol = yontem && Y.yontem.oneri[insanlaDeney(y) ? 'nicel' : yontem];
    const metinler = yol ? { ...alan, yontem: { ...alan.yontem, ipucu: yol } } : alan;
    return {
      ...(yl ? Y.asamaYl.oneri : Y.asama.oneri),
      alan: Object.fromEntries(Object.entries(metinler).filter(([k]) => gorunen.includes(k))),
    };
  }
  if (id === 'savunma') {
    const m = Y.asama.savunma;
    const orneklem = insanlaDeney(y)
      ? Y.yontem.uygulama.savunma
      : yontem && (Y.yontem.savunma as Partial<Record<Yontem, string>>)[yontem];
    return {
      ...m,
      alan: {
        ...m.alan,
        ...(yl ? { katki: { ...m.alan.katki, ipucu: Y.asamaYl.savunma.ipucu.katki } } : {}),
        ...(orneklem ? { orneklem: { ...m.alan.orneklem, ipucu: orneklem } } : {}),
      },
    };
  }
  if (id === 'veri' && yayinaDayali(y)) {
    const m = Y.asamaYayin.veri;
    if (yontem !== 'derleme') return m;
    return { ...m, alan: { ...m.alan, cozum: { ...m.alan.cozum, etiket: Y.yontem.veri.derleme.cozum } } };
  }
  if (id === 'veri') {
    const m = izinGerekir(y) ? izinliVeri(insanlaDeney(y) ? 'nicel' : yontem) : Y.asama.veri;
    if (!yontem) return m;
    const f: YontemFarki = insanlaDeney(y) ? Y.yontem.uygulama.veri : Y.yontem.veri[yontem];
    return {
      ...m,
      is: { ...m.is, ...(izinGerekir(y) ? {} : { '1': f.deneme }), ...(f.plan ? { '2': f.plan } : {}) },
      alan: {
        ...m.alan,
        cozum: { ...m.alan.cozum, etiket: f.cozum },
        ulasilan: { ...m.alan.ulasilan, etiket: f.ulasilan },
        ...(f.sapma ? { sapma: { ...m.alan.sapma, ipucu: f.sapma } } : {}),
      },
    };
  }
  if (id === 'danisman') {
    const m = Y.asama.danisman;
    const gorunen = gorunenAlanlar(id, Object.keys(m.alan), y);
    return {
      ...m,
      is: konuBelli(y) ? { ...m.is, '1': Y.konulu.is } : m.is,
      alan: Object.fromEntries(Object.entries(m.alan).filter(([k]) => gorunen.includes(k))),
    };
  }
  if (id === 'sonrasi') {
    const { alan, ...m } = Y.asama.sonrasi;
    return gorunenAlanlar(id, Object.keys(alan), y).length ? { ...m, alan } : m;
  }
  return Y.asama[id];
}
/** The data stage of a student whose instrument was approved. A laboratory or a text still has its own first trial. */
function izinliVeri(yontem: Yontem | null): typeof Y.asama.veri {
  const m = Y.asama.veri;
  const kendi =
    yontem === 'deney' || yontem === 'metin' || yontem === 'derleme' ? Y.yontem.veri[yontem].deneme : null;
  return {
    ...m,
    is: { ...m.is, '1': kendi ? `${kendi} ${Y.veri.degisiklik}` : Y.veri.denemeIzinli },
    alan: { ...m.alan, deneme: { ...m.alan.deneme, etiket: Y.veri.denemeIzinliAlan } },
  };
}
/** The jobs of a stage as the student sees them, in order. */
export function isleri(id: AsamaId, y: Yolculuk): [string, string][] {
  const { is } = metin(id, y);
  return isSirasi(id, Object.keys(is), y).map((n) => [n, is[n] ?? '']);
}
/** Those of them that are still open. The permissions show their jobs only when a permission is certain. */
export function acikIsleri(id: AsamaId, y: Yolculuk): [string, string][] {
  if (id === 'izinler' && !izinGerekir(y)) return [];
  const { is } = metin(id, y);
  return acikIsler(id, Object.keys(is), y).map((n) => [n, is[n] ?? '']);
}
/** Fills in the article a text rests on; a master's and a doctorate rest on different ones. */
export const maddeli = (s: string, d: Duzey) => doldur(s, metinMaddeleri(d));

/** Enough to recognise a job by, where the full text stands on the same page; "m. 4" ends no sentence. */
export const ilkCumle = (s: string) => /^.*?[.?](?=\s+\p{Lu}|$)/u.exec(s)?.[0] ?? s;

/** What limits the stage at this student's university, and how many semesters are left. */
export function sureMetni(
  a: Asama,
  y: Yolculuk,
  k: KurumBilgisi | null,
): { tur: 'gecti' | 'bu' | 'sorulmadi' | 'kalan'; gecti: boolean; metin: string } | null {
  const sn = asamaSiniri(k, a.id, y.duzey);
  if (sn.t === 'yok') return null;
  const kendi = sn.t === 'universite';
  const yariyil = kendi ? sn.n : a.yariyil;
  if (yariyil === undefined) return null;
  const s = sure({ ...a, yariyil }, y);
  if (!s) return null;
  const ek = sayilmayan(y);
  const T = kendi ? Y.kurum.sure : Y.sure;
  const m = doldur(!kendi && s.tur === 'gecti' && ek ? Y.sure.gectiSayilmayan : T[s.tur], {
    // The student counts every semester, so the limit is written on the same count.
    n: yariyil + ek,
    siz: y.yariyil,
    madde: kendi ? sn.madde : (a.madde.split(',')[0] ?? a.madde),
    ...(s.tur === 'kalan' ? { kalan: s.yariyil } : {}),
  });
  const ekler = [
    ek && s.tur !== 'gecti' ? doldur(a.id === 'savunma' ? Y.sure.eklendi : Y.sure.eklendiAra, { s: ek }) : '',
    sn.t === 'metin' ? Y.kurum.sure.metin : '',
  ].filter(Boolean);
  return {
    tur: s.tur,
    gecti: s.tur === 'gecti',
    metin: ekler.length ? [m.endsWith('.') ? m : `${m}.`, ...ekler].join(' ') : m,
  };
}

/** A last day that follows from a date the student gave. `tarih` null: nothing is calculated here, and `metin` says so. */
export interface SonGun {
  tarih: string | null;
  gecti: boolean;
  metin: string;
}
type SonGunAlani = 'tezOnerisi' | 'duzeltme' | 'savunmaSonrasi';
const SON_GUN: Record<SonGunAlani, { ulusal: string; universite: string; gecmis: string }> = {
  tezOnerisi: { ulusal: Y.tarih.oneriSon, universite: Y.kurum.tarih.oneri, gecmis: Y.kurum.gecmis },
  duzeltme: { ulusal: Y.tarih.duzeltmeSon, universite: Y.kurum.tarih.duzeltme, gecmis: Y.kurum.gecmis },
  savunmaSonrasi: {
    ulusal: Y.tarih.teslimSon,
    universite: Y.kurum.tarih.teslim,
    gecmis: Y.kurum.tarih.teslimGecmis,
  },
};
/**
 * From the number of the university where it has one of its own. For the bound copies both limits are counted and the
 * earlier day is the one that is said, with the other one as the reason.
 */
export function sonGun(
  alan: SonGunAlani,
  bas: string,
  d: Duzey,
  k: KurumBilgisi | null,
  bugun = new Date(),
): SonGun | null {
  const ulusal = ULUSAL[alan]?.[d];
  const ay = sinir(k, alan, d, 'ay');
  const gunluk = ay.t === 'universite' ? ay : sinir(k, alan, d, 'gun');
  if (!ulusal || !ayEkle(bas, 0)) return null;
  const T = Y.kurum.tarih;
  const M = SON_GUN[alan];
  const kendi =
    ay.t === 'universite'
      ? { son: ayEkle(bas, ay.n), madde: ay.madde }
      : gunluk.t === 'universite'
        ? { son: gunEkle(bas, gunluk.n), madde: gunluk.madde }
        : null;
  const genel = k && !ulusalGecerli(k.tur) ? null : ayEkle(bas, ulusal[0]);
  const ikisi = alan === 'savunmaSonrasi' && kendi?.son && genel ? { kendi: kendi.son, genel } : null;
  const ulusali = !kendi?.son || (!!ikisi && ikisi.genel < ikisi.kendi);
  const son = ulusali ? genel : kendi.son;
  if (!son) return { tarih: null, gecti: false, metin: T.yok };
  const gecti = son < bugun.toLocaleDateString('sv');
  const neden =
    !ikisi || ikisi.genel === ikisi.kendi
      ? ''
      : ulusali
        ? doldur(T.teslimUlusalKisa, { tarih: gun(ikisi.kendi), madde: kendi?.madde ?? '' })
        : doldur(T.teslimUniversiteKisa, { tarih: gun(ikisi.genel), madde: ulusal[1] });
  const metin = [
    ulusali
      ? doldur(M.ulusal, { ...metinMaddeleri(d), tarih: gun(son) })
      : doldur(M.universite, { tarih: gun(son), madde: kendi.madde }),
    neden,
    !kendi && ay.t === 'metin' ? Y.kurum.sure.metin : '',
    gecti ? M.gecmis : '',
    Y.kurum.tahmini,
  ];
  return { tarih: son, gecti, metin: metin.filter(Boolean).join(' ') };
}
export const sonGunMetni = (...a: Parameters<typeof sonGun>): string | null => sonGun(...a)?.metin ?? null;

/** The last day for the bound copies while they are still to be handed in; null without the day of the defence. */
export const teslimSonGun = (y: Yolculuk, k: KurumBilgisi | null): SonGun | null =>
  ciltBekler(y) ? sonGun('savunmaSonrasi', savunmaTarihi(y), y.duzey, k) : null;
/** Whether a day of the defence would give one. */
export const teslimHesaplanir = (y: Yolculuk, k: KurumBilgisi | null): boolean =>
  !!sonGun('savunmaSonrasi', '2026-01-01', y.duzey, k)?.tarih;

/** The last day the institute gave for the proposal of a master's: a date of the student, so nothing is calculated. */
export function kurumSonucu(y: Yolculuk): string | null {
  const t = ayEkle(y.alanlar['oneri.sonTarih'] ?? '', 0);
  return t && doldur(Y.tarih.kurumSonuc, { tarih: gun(t) });
}
