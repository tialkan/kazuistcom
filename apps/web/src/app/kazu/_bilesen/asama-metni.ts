/** The texts of a stage as this student sees them: by programme, source of the data and method. */
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  acikIsler,
  isSirasi,
  insanlaDeney,
  izinGerekir,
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

export function sureMetni(a: Asama, y: Yolculuk): { gecti: boolean; metin: string } | null {
  const s = sure(a, y);
  if (!s) return null;
  const ek = sayilmayan(y);
  const m = doldur(s.tur === 'gecti' && ek ? Y.sure.gectiSayilmayan : Y.sure[s.tur], {
    // The student counts every semester, so the limit is written on the same count.
    n: (a.yariyil ?? 0) + ek,
    madde: a.madde.split(',')[0] ?? a.madde,
    ...(s.tur === 'kalan' ? { kalan: s.yariyil } : {}),
  });
  return {
    gecti: s.tur === 'gecti',
    metin:
      ek && s.tur !== 'gecti'
        ? `${m}. ${doldur(a.id === 'savunma' ? Y.sure.eklendi : Y.sure.eklendiAra, { s: ek })}`.replace(
            '..',
            '.',
          )
        : m,
  };
}
