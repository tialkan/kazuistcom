/**
 * The thesis journey of /kazu/yol (ADR-0041): the stages from choosing an advisor to the defence, and the outer time
 * limits of the Council of Higher Education regulation. Pure functions, so they run in tests without a browser.
 *
 * Source of every limit: Lisansüstü Eğitim ve Öğretim Yönetmeliği, consolidated text read on 23 December 2026 at
 * https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=21510&MevzuatTur=7&MevzuatTertip=5 (last amendment in that text:
 * RG 6.3.2026/33188), read again on 25 December 2026. A university may set shorter limits, so the page always names the
 * article and says so. The permissions stage rests on another text: Yükseköğretim Kurumları Bilimsel Araştırma ve Yayın
 * Etiği Yönergesi, as amended on 28.8.2025, art. 4/2-ı (https://www.yok.gov.tr/documents/documents/68fb63b8b2511.pdf).
 */

import type { BeyanBilgisi } from './beyan.ts';
import { disiplinCoz, type Disiplin } from './disiplin.ts';
import { cevaplariCoz, type Cevap } from './yorum.ts';

/** Thesis master's; doctorate after a master's; doctorate straight after a bachelor's degree. */
export const DUZEYLER = ['yl', 'dr', 'drl'] as const;
export type Duzey = (typeof DUZEYLER)[number];

export type AsamaId =
  | 'danisman'
  | 'konu'
  | 'dersler'
  | 'yeterlik'
  | 'oneri'
  | 'izinler'
  | 'veri'
  | 'izleme'
  | 'yazim'
  | 'teslim'
  | 'savunma'
  | 'sonrasi';

export interface Asama {
  id: AsamaId;
  /** Latest semester, counted as in the regulation (from the first taught semester, preparation year excluded). */
  yariyil?: number;
  /** Articles the stage rests on; the first one sets the semester limit. */
  madde: string;
  /** The articles are those of the research ethics directive, not of the graduate education regulation. */
  etik?: true;
  /** No article: the regulation does not name the stage, so `madde` is empty and the page says so. */
  kurum?: true;
}

/** Permissions come before any data is collected, so before the writing; a study of published sources skips them. */
const IZINLER: Asama = { id: 'izinler', madde: '4/2-ı', etik: true };

/** Collecting and analysing data, or published sources (`yayinaDayali`). Its fields never go to the model. */
const VERI: Asama = { id: 'veri', madde: '', kurum: true };

const doktora = (ders: number, yeterlik: number, azami: number): readonly Asama[] => [
  { id: 'danisman', yariyil: 2, madde: '18/1' },
  { id: 'konu', madde: '18/1' },
  { id: 'dersler', yariyil: ders, madde: '17/2' },
  { id: 'yeterlik', yariyil: yeterlik, madde: '19/2, 19/5' },
  { id: 'oneri', madde: '21/1' },
  IZINLER,
  VERI,
  { id: 'izleme', madde: '21/4, 22/3' },
  { id: 'yazim', madde: '22/1' },
  { id: 'teslim', madde: '22/2' },
  { id: 'savunma', yariyil: azami, madde: '17/1, 22/5' },
  { id: 'sonrasi', madde: '22/6, 23/2' },
];

const ASAMALAR: Record<Duzey, readonly Asama[]> = {
  yl: [
    { id: 'danisman', yariyil: 1, madde: '8/1' },
    { id: 'konu', yariyil: 2, madde: '8/1' },
    // The regulation asks a master's student for a topic (8/1), not for a proposal; the institutes do.
    { id: 'oneri', madde: '', kurum: true },
    { id: 'dersler', yariyil: 4, madde: '7/2' },
    IZINLER,
    VERI,
    { id: 'yazim', madde: '9/1' },
    { id: 'teslim', madde: '9/2' },
    { id: 'savunma', yariyil: 6, madde: '7/1, 9/5' },
    { id: 'sonrasi', madde: '9/8, 10/1' },
  ],
  dr: doktora(4, 5, 12),
  drl: doktora(6, 7, 14),
};

/** Articles named inside the texts, where a master's and a doctorate rest on different ones. */
export const metinMaddeleri = (d: Duzey) =>
  d === 'yl'
    ? {
        program: '7/1',
        azami: '7/2',
        juri: '9/5',
        ret: '9/7',
        duzeltme: '9/8',
        duzeltmeAy: 'üç',
        cilt: '10/1',
      }
    : {
        program: '17/1',
        azami: '17/3',
        juri: '22/5',
        ret: '22/6',
        duzeltme: '22/6',
        duzeltmeAy: 'altı',
        cilt: '23/2',
      };

/** Longest possible programme, the upper bound of the semester field. */
export const azamiYariyil = (d: Duzey): number => (d === 'yl' ? 6 : d === 'dr' ? 12 : 14);
/** Most semesters the student can mark as not counted: four of leave, two for a disaster and two after a birth. */
export const EN_COK_SAYILMAYAN = 8;

export interface Yolculuk {
  duzey: Duzey;
  yariyil: number;
  tamam: Partial<Record<AsamaId, true>>;
  /** The student was asked which stages are finished. Absent in journeys saved before the question existed. */
  durumSoruldu?: true;
  /** Ticked jobs, keyed `<stage>.<job>`. */
  isler: Record<string, true>;
  /** What the student wrote, keyed `<stage>.<field>`. */
  alanlar: Record<string, string>;
  /** ISO dates that start a limit; empty until known. */
  yeterlikTarihi: string;
  duzeltmeTarihi: string;
  /** Kazu's last answer per stage (FR-112). */
  yorumlar: Record<string, Cevap>;
}

export const yeniYolculuk = (duzey: Duzey, yariyil: number): Yolculuk => ({
  duzey,
  yariyil,
  tamam: {},
  isler: {},
  alanlar: {},
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
});

export const asamalar = (d: Duzey): readonly Asama[] => ASAMALAR[d];

/**
 * Writes one field. An emptied field leaves no key behind, and everything added after the first version lives here and
 * in `isler` instead of in new keys of the document: an older version of the page, still open in another tab, rebuilds
 * the document from the keys it knows and would drop a new one, also from the account copy.
 */
export function alanYaz(y: Yolculuk, anahtar: string, deger: string): Yolculuk {
  const eski = y.alanlar[anahtar] ?? '';
  // The first touch keeps the question that the method, the plan or a permission was written for (soru-degisti.ts).
  if (anahtar === SORU && eski.trim() && eski !== deger && !y.alanlar[SORU_DAYANAGI] && soruyaBagli(y))
    return alanYaz(alanYaz(y, SORU_DAYANAGI, eski), anahtar, deger);
  const kalan = Object.entries(y.alanlar).filter(([k]) => k !== anahtar);
  return { ...y, alanlar: Object.fromEntries(deger ? [...kalan, [anahtar, deger]] : kalan) };
}

/** Semesters the institute does not count; never as many as the student has been enrolled. */
export function sayilmayan(y: Yolculuk): number {
  const ham = y.alanlar['kur.sayilmayan'] ?? '';
  return /^\d$/.test(ham) ? Math.min(Number(ham), EN_COK_SAYILMAYAN, Math.max(0, y.yariyil - 1)) : 0;
}

const SORU = 'konu.soru';
/** The research question as it was before a change that the student has not looked through yet. */
export const SORU_DAYANAGI = 'konu.dayanak';
const BAGLI = /^(?:kur\.yontem|oneri\.(?:yontem|plan|arac|yaklasim|esleme\..+)|veri\.(?:olcut|cozum))$/;
const IZIN_YAZISI = /^izinler\.(?:kim|kurul|basvuru|onayTarihi|onaySayisi)$/;
const yaziliVar = (y: Yolculuk, k: RegExp) =>
  Object.entries(y.alanlar).some(([a, v]) => k.test(a) && v.trim());
/** An application or a permission stands in the journey, as a text or as a mark. */
export const izinYazili = (y: Yolculuk): boolean =>
  yaziliVar(y, IZIN_YAZISI) || !!y.isler['izinler.3'] || !!y.isler[HEPSI];
/** Something was written that rests on the research question. */
export const soruyaBagli = (y: Yolculuk): boolean => yaziliVar(y, BAGLI) || izinYazili(y);

export const disiplini = (y: Yolculuk): Disiplin | null => disiplinCoz(y.alanlar['kur.disiplin']);

/** What a doctoral thesis has to bring (15/6); at least one of the three. */
export const NITELIKLER = ['yenilik', 'yontem', 'uygulama'] as const;
export type Nitelik = (typeof NITELIKLER)[number];
export const niteligi = (y: Yolculuk): Nitelik | null =>
  y.duzey === 'yl' ? null : (NITELIKLER.find((n) => n === y.alanlar['konu.nitelik']) ?? null);

/** Thesis monitoring runs beside the writing, so it never holds the student back from the next stage. */
const YANINDA: ReadonlySet<AsamaId> = new Set(['izleme']);

/** Set by the setup of a master's journey since it asks about the proposal. */
const ONERI_SORULDU = 'kur.oneri';
/**
 * The master's proposal came later than the first journeys. A student who had passed that point before anybody asked is
 * not called back to it, and neither is one whose writing is finished.
 */
function oneriGecildi(y: Yolculuk): boolean {
  if (y.duzey !== 'yl') return false;
  const sonra = ASAMALAR.yl.slice(ASAMALAR.yl.findIndex((a) => a.id === 'oneri') + 1);
  return !!y.tamam.yazim || (!y.isler[ONERI_SORULDU] && sonra.some((a) => y.tamam[a.id]));
}

/** Set when the permissions are finished in a version that has the data stage after them. */
const VERI_SORULDU = 'kur.veri';
/**
 * "Every permission I need is here in writing": the only thing that ends the warning. A date or a number does not, because
 * the first of several permissions brings one too.
 */
export const IZIN_HEPSI = 'hepsi';
const HEPSI = `izinler.${IZIN_HEPSI}`;
/**
 * Beside it, one mark for every source it was given for. An older version of the page, open somewhere, adds a source and
 * leaves the first mark. A journey without any of these was marked before they existed; its mark counts as it did.
 */
const HEPSI_KAYNAK = 'izin.kaynak.';
/** The student said that the permission has not come yet. The prefix is no stage, so it is no job of one. */
const BEKLIYOR = 'izin.bekliyor';
/** Set when "only published" is marked in a version that has a stage for it; before that the writing came next. */
const KAYNAK_SORULDU = 'kur.kaynak';
/** Set when that mark is taken away in a journey that was past the stage: putting it back asks nothing new. */
const KAYNAK_GECILDI = 'kur.kaynakGecildi';
/**
 * The data stage came later too, and for published texts later still. A student who had passed that point before it
 * existed, or has finished the writing, is not called back to it; the list still offers it.
 */
function veriGecildi(y: Yolculuk): boolean {
  const sira = ASAMALAR[y.duzey];
  const sonra = sira.slice(sira.findIndex((a) => a.id === 'yazim')).filter((a) => y.tamam[a.id]);
  // Written while the permission was on its way: the data are still to come.
  if (y.isler[BEKLIYOR] && y.isler[VERI_SORULDU]) return sonra.some((a) => a.id !== 'yazim');
  return sonra.length > 0 || (!!y.tamam.izinler && !y.isler[yayinaDayali(y) ? KAYNAK_SORULDU : VERI_SORULDU]);
}

/**
 * There is a text somebody can ask changes of: the student is at the proposal or has passed it. Before that the button is
 * a word a beginner cannot place, and with everything done or the thesis rejected it has nothing to stand for.
 */
export function duzeltmeGelir(y: Yolculuk): boolean {
  const sira = ASAMALAR[y.duzey].map((a) => a.id);
  const metinli = sira.slice(sira.indexOf('oneri')).filter((id) => id !== 'dersler');
  const s = simdiki(y);
  return !!s && juriDurumu(y) !== 'ret' && metinli.some((id) => id === s.id || y.tamam[id]);
}

/** A finished stage. The last one is finished by a thesis that was accepted and by nothing else, whatever was ticked. */
export const asamaBitti = (y: Yolculuk, id: AsamaId): boolean =>
  !!y.tamam[id] && (id !== 'sonrasi' || savunmaKarari(y) === 'kabul');

export interface YolSeridi {
  biten: number;
  toplam: number;
  /** This stage and the next two that are open. */
  duraklar: readonly Asama[];
  /** Open stages the student has gone past: said by name, because the way seems to jump over them. */
  atlanan: readonly Asama[];
}
/** How far the student is on the whole way; null when nothing is left to do. */
export function yolSeridi(y: Yolculuk): YolSeridi | null {
  const s = simdiki(y);
  if (!s) return null;
  const liste = gorunenAsamalar(y);
  const yer = liste.findIndex((a) => a.id === s.id);
  const acik = liste.filter((a) => a.id !== s.id && !asamaBitti(y, a.id));
  const sonra = acik.filter((a) => liste.indexOf(a) > yer || (a.id === 'konu' && sinavOnde(y))).slice(0, 2);
  return {
    biten: liste.filter((a) => asamaBitti(y, a.id)).length,
    toplam: liste.length,
    duraklar: [s, ...sonra],
    atlanan: acik.filter((a) => liste.indexOf(a) < yer && !sonra.includes(a)),
  };
}

/** The stages this student sees: what is collected and analysed is asked once its source is known. */
export const gorunenAsamalar = (y: Yolculuk): readonly Asama[] =>
  ASAMALAR[y.duzey].filter((a) => a.id !== 'veri' || veriKaynaklari(y).length > 0);

/**
 * Marks a stage as finished or opens it again; the page has no other way to do it by hand. The permissions are not
 * finished while one is missing: the student waits instead, and is shown work that needs no data.
 */
export function asamaIsaretle(y: Yolculuk, id: AsamaId, bitti: boolean): Yolculuk {
  // Only an accepted thesis ends the way.
  if (bitti && id === 'sonrasi' && savunmaKarari(y) !== 'kabul') return y;
  if (bitti && id === 'izinler' && izinEksik(y))
    return { ...y, isler: { ...y.isler, [BEKLIYOR]: true, [VERI_SORULDU]: true } };
  const tamam = Object.fromEntries(Object.entries(y.tamam).filter(([k]) => k !== id));
  return {
    ...y,
    tamam: bitti ? { ...tamam, [id]: true } : tamam,
    isler: bitti && id === 'izinler' ? { ...y.isler, [VERI_SORULDU]: true } : y.isler,
  };
}

/**
 * With the courses of a doctorate behind, the examination is prepared before the topic: it has a limit of its own, and the
 * time for the proposal, which needs the topic, runs only from the day it is passed.
 */
const sinavOnde = (y: Yolculuk): boolean => y.duzey !== 'yl' && !!y.tamam.dersler && !y.tamam.yeterlik;

/**
 * The stage to work on now: the first one not finished. Null when only parallel stages or nothing is left. Once the
 * writing is finished the permissions are no longer the next job; the list still shows a missing approval. No data stage
 * without the permission. A student who waits for it writes meanwhile, and comes back to it when the writing is done.
 */
export const simdiki = (y: Yolculuk): Asama | null =>
  gorunenAsamalar(y).find(
    (a) =>
      !asamaBitti(y, a.id) &&
      !YANINDA.has(a.id) &&
      !(a.id === 'konu' && sinavOnde(y)) &&
      !(a.id === 'izinler' && (izinBekliyor(y) ? !y.tamam.yazim || veriBitti(y) : y.tamam.yazim)) &&
      !(a.id === 'veri' && (izinEksik(y) || veriGecildi(y))) &&
      !(a.id === 'oneri' && oneriGecildi(y)),
  ) ?? null;

const veriBitti = (y: Yolculuk) => !!y.tamam.veri || veriGecildi(y);

/**
 * Stages asked about in the setup. Permissions have their own question, the data stage depends on its answer, and the
 * last stage follows the defence.
 */
export const sorulanAsamalar = (d: Duzey): AsamaId[] =>
  ASAMALAR[d].map((a) => a.id).filter((id) => id !== 'izinler' && id !== 'veri' && id !== 'sonrasi');

/** Set by the setup when there is no topic yet or the student is not sure of it. */
const KONUSUZ = 'kur.konusuz';
const KONULU = 'kur.konulu';
/** The first job is to find a topic: nothing was written about one, and the student has not said that there is one. */
export const konuAranir = (y: Yolculuk): boolean =>
  !!y.isler[KONUSUZ] && !y.tamam.konu && !(y.alanlar[SORU] ?? '').trim();
/** Finding a topic is the job the map shows now; the desk names the same one. */
export const konuBulunur = (y: Yolculuk): boolean => {
  const id = simdiki(y)?.id;
  return (id === 'danisman' || id === 'konu') && konuAranir(y);
};
/** The answer as the setup shows it again: true without a topic, null when a journey was never asked. */
export const konuDurumu = (y: Yolculuk): boolean | null =>
  konuAranir(y)
    ? true
    : y.isler[KONUSUZ] || y.isler[KONULU] || y.tamam.konu || (y.alanlar[SORU] ?? '').trim()
      ? false
      : null;
export function konusuzYaz(y: Yolculuk, konusuz: boolean): Yolculuk {
  const isler = Object.fromEntries(Object.entries(y.isler).filter(([k]) => k !== KONUSUZ && k !== KONULU));
  return { ...y, isler: { ...isler, [konusuz ? KONUSUZ : KONULU]: true } };
}
/**
 * The student said that there is a topic: the first job is then to put it into words for an advisor and into a question,
 * and not to look for one. A journey that was never asked keeps the questions it had.
 */
export const konuBelli = (y: Yolculuk): boolean => !!y.isler[KONULU];

/** Setup or change of programme, semester and finished stages; everything else the student wrote stays. */
export function kur(
  y: Yolculuk | null,
  duzey: Duzey,
  yariyil: number,
  bitenler: readonly AsamaId[],
  ek: { sayilmayan?: number; disiplin?: Disiplin | null; konusuz?: boolean | null } = {},
): Yolculuk {
  const eski = y ?? yeniYolculuk(duzey, yariyil);
  const sorulan = new Set(sorulanAsamalar(duzey));
  let yeni = eski;
  if (ek.sayilmayan !== undefined)
    yeni = alanYaz(yeni, 'kur.sayilmayan', ek.sayilmayan ? String(ek.sayilmayan) : '');
  if (typeof ek.konusuz === 'boolean') yeni = konusuzYaz(yeni, ek.konusuz);
  if (ek.disiplin !== undefined) yeni = alanYaz(yeni, 'kur.disiplin', ek.disiplin ?? '');
  return {
    ...yeni,
    isler: duzey === 'yl' ? { ...yeni.isler, [ONERI_SORULDU]: true } : yeni.isler,
    duzey,
    yariyil,
    durumSoruldu: true,
    tamam: {
      ...Object.fromEntries(Object.entries(eski.tamam).filter(([id]) => !sorulan.has(id as AsamaId))),
      ...Object.fromEntries(bitenler.map((id) => [id, true as const])),
    },
  };
}

/**
 * Where the data of the thesis comes from, the source with the strictest permission first. `uretim` is what the student
 * makes in a laboratory, with software or in the field, `acik` an open data set, `yayin` published texts and nothing else.
 */
export const VERI_KAYNAKLARI = ['insan', 'kapali', 'uretim', 'acik', 'yayin'] as const;
export type VeriKaynagi = (typeof VERI_KAYNAKLARI)[number];
/** One answer out of `insan`, `kapali` and `yayin`: all that journeys knew before 26 December 2026. */
const ESKI_VERI = 'izinler.veri';
const KAYNAKLAR = 'izinler.kaynaklar';
/**
 * The old answer is still written, so a page of the older version, open in another tab or on another device, reads the
 * strictest source and keeps its warning. For `uretim` and `acik` it had no answer, and its "published" would tell the
 * student not to wait for a permission; it gets none and asks again.
 */
const eskiDeger = (k: readonly VeriKaynagi[]): string =>
  k.find((v) => v === 'insan' || v === 'kapali') ?? (k.includes('yayin') ? 'yayin' : '');
/** An older page writes only its own answer; when the two disagree, that one came later. */
export function veriKaynaklari(y: Yolculuk): readonly VeriKaynagi[] {
  const eski = y.alanlar[ESKI_VERI] ?? '';
  const yazili = (y.alanlar[KAYNAKLAR] ?? '').split(',');
  const yeni = VERI_KAYNAKLARI.filter((v) => yazili.includes(v));
  return yeni.length && eskiDeger(yeni) === eski ? yeni : VERI_KAYNAKLARI.filter((v) => v === eski);
}
export const izinGerekir = (y: Yolculuk): boolean =>
  veriKaynaklari(y).some((v) => v === 'insan' || v === 'kapali');
/** Published texts and nothing else: sources are collected, but nobody is asked and there is no raw data. */
export const yayinaDayali = (y: Yolculuk): boolean => veriKaynaklari(y).includes('yayin');

/**
 * How the student answers the question of the thesis. It changes only what the page asks: it is not sent to the model,
 * neither as a field nor in the context (yolculuk.test.ts, kazu-veri.spec.ts).
 */
export const YONTEMLER = ['nicel', 'nitel', 'karma', 'deney', 'metin', 'derleme'] as const;
export type Yontem = (typeof YONTEMLER)[number];
export const YONTEM = 'kur.yontem';
/**
 * What is left when nobody is asked and nothing is measured: published texts are read closely, or counted and their
 * numbers combined (meta-analysis, quantitative content analysis).
 */
export const YAYIN_YONTEMLERI = ['metin', 'derleme'] as const satisfies readonly Yontem[];
/** With published texts any other answer waits unused, as it did before `derleme` could be chosen. */
export function yontemi(y: Yolculuk): Yontem | null {
  const secilen = YONTEMLER.find((v) => v === y.alanlar[YONTEM]) ?? null;
  return yayinaDayali(y) ? (YAYIN_YONTEMLERI.find((v) => v === secilen) ?? 'metin') : secilen;
}

/** The answer that waits unused because only published texts are read now, so that the page can say it. */
export function yontemDegisti(y: Yolculuk): { eski: Yontem; yeni: Yontem } | null {
  const eski = YONTEMLER.find((v) => v === y.alanlar[YONTEM]);
  const yeni = yontemi(y);
  return eski && yeni && eski !== yeni ? { eski, yeni } : null;
}
/** "Experiment" stands for a laboratory; with people in it the questions are those of an intervention. */
export const insanlaDeney = (y: Yolculuk): boolean =>
  yontemi(y) === 'deney' && veriKaynaklari(y).includes('insan');
/** Groups, practitioner and loss are asked about where an intervention with people is possible. */
export const uygulamaSorulur = (y: Yolculuk): boolean =>
  yontemi(y) === 'nicel' || yontemi(y) === 'karma' || insanlaDeney(y);

/** A permission is needed and the student has not said that all of them came; finishing the stage does not change that. */
export const izinEksik = (y: Yolculuk): boolean => izinGerekir(y) && !hepsiGeldi(y);
const izinliKaynaklar = (y: Yolculuk) => veriKaynaklari(y).filter((v) => v === 'insan' || v === 'kapali');
const hepsiGeldi = (y: Yolculuk): boolean =>
  !!y.isler[HEPSI] &&
  (!Object.keys(y.isler).some((k) => k.startsWith(HEPSI_KAYNAK)) ||
    izinliKaynaklar(y).every((v) => y.isler[HEPSI_KAYNAK + v]));

/** What the participants are asked for, one box each; until 30 December 2026 one box stood for all three. */
export const ONAMLAR: readonly string[] = ['onamBilgi', 'onamVeli', 'onamKayit'];
const ESKI_ONAM = 'izinler.onam';
const onamMi = (id: AsamaId, is: string) => id === 'izinler' && ONAMLAR.includes(is);
/** Whether the box of a job is ticked; the one about the permissions only when it covers the sources of today. */
export const isIsaretli = (y: Yolculuk, id: AsamaId, is: string): boolean =>
  `${id}.${is}` === HEPSI
    ? hepsiGeldi(y)
    : !!y.isler[`${id}.${is}`] || (onamMi(id, is) && !!y.isler[ESKI_ONAM]);
/** Ticks the box of a job or empties it; an emptied one leaves no key behind. */
export function isIsaretle(y: Yolculuk, id: AsamaId, is: string, acik: boolean): Yolculuk {
  const no = `${id}.${is}`;
  // The old mark is taken apart, or the box could not be emptied.
  if (!acik && onamMi(id, is) && y.isler[ESKI_ONAM]) {
    const kalan = Object.fromEntries(Object.entries(y.isler).filter(([k]) => k !== ESKI_ONAM));
    const ayri = ONAMLAR.filter((n) => n !== is).map((n) => [`${id}.${n}`, true as const]);
    return { ...y, isler: { ...kalan, ...Object.fromEntries(ayri) } };
  }
  const isler = Object.fromEntries(
    Object.entries(y.isler).filter(([k]) => k !== no && (no !== HEPSI || !k.startsWith(HEPSI_KAYNAK))),
  );
  if (!acik) return { ...y, isler };
  const kaynak = no === HEPSI ? izinliKaynaklar(y).map((v) => [HEPSI_KAYNAK + v, true as const]) : [];
  return { ...y, isler: { ...isler, [no]: true, ...Object.fromEntries(kaynak) } };
}
/** The student has said that a permission is still to come. */
export const izinBekliyor = (y: Yolculuk): boolean => izinEksik(y) && !!y.isler[BEKLIYOR];
const onayKaydi = (y: Yolculuk) =>
  !!ayEkle(y.alanlar['izinler.onayTarihi'] ?? '', 0) && !!(y.alanlar['izinler.onaySayisi'] ?? '').trim();
/** All permissions are here, but the date or the number of the document is not written down yet. */
export const onayKaydiEksik = (y: Yolculuk): boolean => izinGerekir(y) && !izinEksik(y) && !onayKaydi(y);
/**
 * A journey whose permissions were finished in an earlier version, with a date or without anything: asked once whether all
 * of them came. The record stays as it was until the student answers.
 */
export const izinSorulur = (y: Yolculuk): boolean =>
  izinEksik(y) && !izinBekliyor(y) && !!y.tamam.izinler && !y.tamam.teslim;
export const izinCevapla = (y: Yolculuk, geldi: boolean): Yolculuk =>
  geldi
    ? isIsaretle(y, 'izinler', IZIN_HEPSI, true)
    : // Who waits still has the data ahead, so the stage for them is asked about once the permission is here.
      { ...y, isler: { ...y.isler, [BEKLIYOR]: true, [VERI_SORULDU]: true } };
/**
 * Marks one source. "Only published" and the others exclude each other, and it finishes the stage by itself. A source
 * that is added opens the stage again; one of several taken back does not. A new source that needs a permission asks
 * anew whether all of them came.
 */
export function veriKaynagiIsaretle(y: Yolculuk, v: VeriKaynagi, acik: boolean): Yolculuk {
  const once = veriKaynaklari(y);
  const kalan = once.filter((x) => x !== v && (!acik || (v !== 'yayin' && x !== 'yayin')));
  const yeni = VERI_KAYNAKLARI.filter((x) => kalan.includes(x) || (acik && x === v));
  const { izinler, ...tamam } = y.tamam;
  const biter = yeni.includes('yayin') || (!acik && yeni.length > 0 && !!izinler);
  // A journey that has already passed the data stage would be called back from the writing.
  const gecildi = veriGecildi(y) || !!y.isler[KAYNAK_GECILDI];
  const isaret =
    v !== 'yayin' ? null : acik ? (gecildi ? null : KAYNAK_SORULDU) : gecildi ? KAYNAK_GECILDI : null;
  const yeniIzin = acik && !once.includes(v) && (v === 'insan' || v === 'kapali');
  const isler = yeniIzin
    ? Object.fromEntries(
        Object.entries(y.isler).filter(([k]) => k !== HEPSI && k !== BEKLIYOR && !k.startsWith(HEPSI_KAYNAK)),
      )
    : y.isler;
  return {
    ...alanYaz(alanYaz(y, KAYNAKLAR, yeni.join(',')), ESKI_VERI, eskiDeger(yeni)),
    isler: isaret ? { ...isler, [isaret]: true } : isler,
    tamam: biter ? { ...tamam, izinler: true } : tamam,
  };
}

/**
 * The jobs of a stage in the order they are done. Consent is asked only when there are participants. After a permission
 * the first use of the instrument is real data, so the plan, the storage and the consent come before it.
 */
export function isSirasi(id: AsamaId, isler: readonly string[], y: Yolculuk): string[] {
  if (id === 'sonrasi') return isler.filter((n) => SONRASI_ISLERI[juriDurumu(y)].includes(n));
  if (id !== 'izinler' && id !== 'veri') return [...isler];
  const insan = veriKaynaklari(y).includes('insan');
  const onam = !insan ? [] : id === 'veri' ? ['onam'] : ONAMLAR;
  if (id === 'veri' && izinGerekir(y)) {
    const ilk = (n: string) => n === '2' || n === '3';
    return [...isler.filter(ilk), ...onam, ...isler.filter((n) => n !== 'onam' && !ilk(n))];
  }
  // Number keys come first in an object, whatever the order in the file.
  return [
    ...isler.filter((n) => n === ARAC),
    ...isler
      .filter((n) => n !== 'onam' && !ONAMLAR.includes(n) && n !== ARAC)
      .flatMap((n) => (n === '2' ? [n, ...onam] : [n])),
  ];
}
/** The instrument is finished before the application: what the board approved may not be changed afterwards. */
const ARAC = 'arac';
/**
 * A job without a tick. A student who has applied, or holds the approval, is not sent back to finish the instrument; the
 * job came later than the first journeys.
 */
export function isAcik(id: AsamaId, is: string, y: Yolculuk): boolean {
  if (isIsaretli(y, id, is)) return false;
  return !(
    id === 'izinler' &&
    is === ARAC &&
    (y.isler['izinler.3'] ||
      y.alanlar['izinler.basvuru'] ||
      (izinGerekir(y) && (onayKaydi(y) || !izinEksik(y))))
  );
}
/** The visible jobs of a stage that are still open, in order. */
export const acikIsler = (id: AsamaId, isler: readonly string[], y: Yolculuk): string[] =>
  isSirasi(id, isler, y).filter((n) => isAcik(id, n, y));

/** The declaration answers live with the other fields and marks, so an older version of the page keeps them. */
export const beyanBilgisi = (y: Yolculuk): BeyanBilgisi => ({
  dogrulama: y.alanlar['beyan.dogrulama'] ?? '',
  bolumler: y.alanlar['beyan.bolumler'] ?? '',
  diger: y.alanlar['beyan.diger'] ?? '',
  metin: !!y.isler['beyan.metin'],
  kaynak: !!y.isler['beyan.kaynak'],
  alindi: !!y.isler['beyan.alindi'],
});
export function beyanYaz(y: Yolculuk, p: Partial<BeyanBilgisi>): Yolculuk {
  const alanlar = { ...y.alanlar };
  let isler = Object.entries(y.isler);
  for (const [k, v] of Object.entries(p)) {
    if (typeof v === 'string') alanlar[`beyan.${k}`] = v;
    else
      isler = [
        ...isler.filter(([i]) => i !== `beyan.${k}`),
        ...(v ? [[`beyan.${k}`, true] as [string, true]] : []),
      ];
  }
  return { ...y, alanlar, isler: Object.fromEntries(isler) };
}

/** "I have asked my institute" about the duration; the semester is in the key, so the next one asks again. */
const sureAnahtari = (y: Yolculuk) => `sure.${y.yariyil}.soruldu`;
export const sureSoruldu = (y: Yolculuk): boolean => !!y.isler[sureAnahtari(y)];
export const sureSorulduYaz = (y: Yolculuk): Yolculuk => ({
  ...y,
  isler: { ...y.isler, [sureAnahtari(y)]: true },
});

/** `sorulmadi`: the semester limit is behind, but nobody asked yet whether the stage is finished. */
export type SureDurumu = { tur: 'gecti' | 'bu' | 'sorulmadi' } | { tur: 'kalan'; yariyil: number };

/**
 * How the student stands against the semester limit; null without a limit or when the stage is finished. A limit
 * counts as passed only when the student has said which stages are finished; before that it would be a false alarm.
 * Semesters the institute does not count are taken off first.
 */
export function sure(a: Asama, y: Yolculuk): SureDurumu | null {
  if (a.yariyil === undefined || y.tamam[a.id]) return null;
  const kalan = a.yariyil - (y.yariyil - sayilmayan(y));
  if (kalan < 0) return { tur: y.durumSoruldu ? 'gecti' : 'sorulmadi' };
  return kalan === 0 ? { tur: 'bu' } : { tur: 'kalan', yariyil: kalan };
}

/** Adds calendar months; the last day of a shorter month stands in for a missing day (31 August + 6 = 28 February). */
export function ayEkle(iso: string, ay: number): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const [yil, a, gun] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  if (new Date(Date.UTC(yil, a, gun)).toISOString().slice(0, 10) !== iso) return null;
  const son = new Date(Date.UTC(yil, a + ay + 1, 0)).getUTCDate();
  return new Date(Date.UTC(yil, a + ay, Math.min(gun, son))).toISOString().slice(0, 10);
}

export function gunEkle(iso: string, n: number): string | null {
  if (!ayEkle(iso, 0)) return null;
  return new Date(Date.parse(iso) + n * 86_400_000).toISOString().slice(0, 10);
}

/**
 * After a decision of the committee: one month to correct the proposal (21/2); a new defence within three months with
 * the same advisor, within six when both the advisor and the topic change (21/3).
 */
export const ONERI_KARARLARI = ['duzeltme', 'ret_ayni', 'ret_yeni'] as const;
export type OneriKarari = (typeof ONERI_KARARLARI)[number];
const KARAR_AYI: Record<OneriKarari, number> = { duzeltme: 1, ret_ayni: 3, ret_yeni: 6 };
export const oneriKarari = (y: Yolculuk): OneriKarari | null =>
  ONERI_KARARLARI.find((k) => k === y.alanlar['oneri.karar']) ?? null;
export function oneriKararSonGun(y: Yolculuk): string | null {
  const k = oneriKarari(y);
  return k && ayEkle(y.alanlar['oneri.kararTarihi'] ?? '', KARAR_AYI[k]);
}

/** The jury's decision (9/7, 9/8, 22/6). A date of correction written before the question existed is an answer to it. */
export const SAVUNMA_KARARLARI = ['kabul', 'duzeltme', 'ret'] as const;
export type SavunmaKarari = (typeof SAVUNMA_KARARLARI)[number];
export const savunmaKarari = (y: Yolculuk): SavunmaKarari | null =>
  SAVUNMA_KARARLARI.find((k) => k === y.alanlar['sonrasi.karar']) ?? (y.duzeltmeTarihi ? 'duzeltme' : null);
/**
 * Without a decision the date goes too, or it would stand for one. A decision of the second defence that is taken back
 * leaves the correction it came after: `yeniden` waits for it again.
 */
export function savunmaKarariYaz(y: Yolculuk, k: SavunmaKarari | null): Yolculuk {
  // The day belongs to the defence that ended in acceptance.
  const o = k === 'kabul' ? y : alanYaz(y, SAVUNMA_TARIHI, '');
  if (!k && savunmaKarari(y) !== 'duzeltme' && y.alanlar[YENIDEN_SAVUNMA])
    return alanYaz(o, 'sonrasi.karar', 'duzeltme');
  const yeni = { ...alanYaz(o, 'sonrasi.karar', k ?? ''), duzeltmeTarihi: k ? y.duzeltmeTarihi : '' };
  return k ? yeni : alanYaz(yeni, YENIDEN_SAVUNMA, '');
}
/** The day of the defence that was accepted; the last day for the bound copies is counted from it. */
export const SAVUNMA_TARIHI = 'sonrasi.savunmaTarihi';
export const savunmaTarihi = (y: Yolculuk): string => y.alanlar[SAVUNMA_TARIHI] ?? '';
/** The bound copies are still to be handed in. */
export const ciltBekler = (y: Yolculuk): boolean =>
  savunmaKarari(y) === 'kabul' && !y.tamam.sonrasi && !isIsaretli(y, 'sonrasi', '2');
/** Set when the student goes back to the submission after a correction, or says that it is behind already. */
const YENIDEN_SAVUNMA = 'sonrasi.yenidenAcildi';
/**
 * What the last stage waits for. `yeniden`: the corrected thesis was defended again, so the old decision is history and
 * the second one is asked for.
 */
export type JuriDurumu = SavunmaKarari | 'yok' | 'yeniden';
export function juriDurumu(y: Yolculuk): JuriDurumu {
  const k = savunmaKarari(y);
  if (k !== 'duzeltme') return k ?? 'yok';
  return y.alanlar[YENIDEN_SAVUNMA] && y.tamam.savunma ? 'yeniden' : 'duzeltme';
}
/** The correction was taken in: the stages were opened again. An old record has only the decision. */
export const duzeltmeBasladi = (y: Yolculuk): boolean =>
  savunmaKarari(y) === 'duzeltme' && !!y.alanlar[YENIDEN_SAVUNMA];
/** "Save" on a correction: the submission and the defence are done again. Nothing to open is no reason to ask later. */
export const duzeltmeyeBasla = (y: Yolculuk): Yolculuk =>
  savunmaKarari(y) !== 'duzeltme' || duzeltmeBasladi(y)
    ? y
    : geriDonus(y, 'sonrasi')
      ? geriDon(y, 'sonrasi', true)
      : alanYaz(y, YENIDEN_SAVUNMA, 'duzeltme');
/** Defended again: the two stages are behind, however the record got here, and the second decision is waited for. */
export const yenidenSavundu = (y: Yolculuk): Yolculuk => ({
  ...alanYaz(y, YENIDEN_SAVUNMA, 'duzeltme'),
  tamam: { ...y.tamam, teslim: true, savunma: true },
});
/** "I have asked my institute" about a last day that is behind; the day is in the key, so another one asks again. */
export type GecenIs = 'duzeltme' | 'teslim';
const gecenAnahtari = (is: GecenIs, son: string) => `gecen.${is}.${son}`;
export const gecenSoruldu = (y: Yolculuk, is: GecenIs, son: string): boolean =>
  !!y.isler[gecenAnahtari(is, son)];
export const gecenSorulduYaz = (y: Yolculuk, is: GecenIs, son: string): Yolculuk => ({
  ...y,
  isler: { ...y.isler, [gecenAnahtari(is, son)]: true },
});
/** The jobs of the last stage follow from the decision: no bound copies of a thesis that was not accepted. */
const SONRASI_ISLERI: Readonly<Record<JuriDurumu, readonly string[]>> = {
  yok: [],
  yeniden: [],
  ret: [],
  duzeltme: ['1'],
  kabul: ['2', '3'],
};

/** A decision that sends the student back, and the stages that are done again because of it. */
export interface GeriDonus {
  yer: 'oneri' | 'sonrasi';
  asamalar: readonly AsamaId[];
}
/**
 * Thesis: the corrected text is handed in and defended again. The writing stays finished, or the permissions and a
 * master's proposal that nobody asked about would come back as the next job. Proposal: only the change of advisor and
 * topic reaches further back (21/3). Rejection of the thesis ends the programme, so nothing is opened again.
 */
const DONUSLER = (y: Yolculuk): (GeriDonus & { karar: string })[] => {
  const o = y.duzey === 'yl' ? null : oneriKarari(y);
  return [
    ...(savunmaKarari(y) === 'duzeltme'
      ? [
          {
            yer: 'sonrasi' as const,
            asamalar: ['teslim', 'savunma', 'sonrasi'] as const,
            karar: 'duzeltme',
          },
        ]
      : []),
    ...(o
      ? [
          {
            yer: 'oneri' as const,
            asamalar: o === 'ret_yeni' ? (['danisman', 'konu', 'oneri'] as const) : (['oneri'] as const),
            karar: o,
          },
        ]
      : []),
  ];
};
const donusAnahtari = (yer: GeriDonus['yer']) => `${yer}.yenidenAcildi`;
/**
 * The stages to offer for reopening after a decision. Offered, never done by itself; and once for each decision, so a
 * student who has finished them again, or said no, is not asked again.
 */
export function geriDonus(y: Yolculuk, yer: GeriDonus['yer']): GeriDonus | null {
  const d = DONUSLER(y).find((x) => x.yer === yer);
  if (!d || y.alanlar[donusAnahtari(yer)] === d.karar) return null;
  const bitmis = d.asamalar.filter((id) => y.tamam[id]);
  return bitmis.some((id) => id !== 'sonrasi') ? { yer, asamalar: bitmis } : null;
}
/** Opens the stages again with empty boxes; what was written in them stays. `ac` false: the student said no. */
export function geriDon(y: Yolculuk, yer: GeriDonus['yer'], ac: boolean): Yolculuk {
  const teklif = geriDonus(y, yer);
  const d = DONUSLER(y).find((x) => x.yer === yer);
  if (!teklif || !d) return y;
  const yeni = alanYaz(y, donusAnahtari(yer), d.karar);
  if (!ac) return yeni;
  const acilan = new Set<string>(teklif.asamalar);
  return {
    ...yeni,
    tamam: Object.fromEntries(Object.entries(yeni.tamam).filter(([id]) => !acilan.has(id))),
    isler: Object.fromEntries(Object.entries(yeni.isler).filter(([k]) => !acilan.has(k.split('.')[0] ?? ''))),
  };
}

/** The rules every institute sets for itself; the product asks for them and never shows a value of its own. */
export const ENSTITU_KURALLARI = ['oran', 'haric', 'tekKaynak', 'yayin', 'teslim'] as const;
export type EnstituKurali = (typeof ENSTITU_KURALLARI)[number];
export const enstituKurali = (y: Yolculuk, k: EnstituKurali): string =>
  (y.alanlar[`enstitu.${k}`] ?? '').trim();
/** The page of the rule, only when it is a web address: the text may come from the account copy and becomes a link. */
export function enstituAdresi(y: Yolculuk): string | null {
  try {
    const u = new URL((y.alanlar['enstitu.adres'] ?? '').trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

/** Ticked in an earlier semester, the course is not asked for again; in this one the tick stays in sight. */
const yontemDersiSirada = (y: Yolculuk) =>
  y.duzey === 'yl' &&
  !y.tamam.dersler &&
  !y.isler['dersler.3'] &&
  !Object.keys(y.isler).some((k) => k.endsWith('.yontemDersi') && k !== donemAnahtari(y, 'yontemDersi'));

/** Jobs of every semester; the semester is in the key, so a new one starts with empty boxes. */
export type DonemIsi = 'yontemDersi' | 'izleme' | 'kayit' | 'gorusme' | 'ozet';
/**
 * The monitoring stage never becomes the next job (`YANINDA`), so its report is a job of the semester: from the accepted
 * proposal until the thesis is handed in (21/4). A master's proposal comes before the courses, so the course on method is
 * one too until it is taken.
 */
export const donemIsleri = (y: Yolculuk): readonly DonemIsi[] => [
  ...(yontemDersiSirada(y) ? (['yontemDersi'] as const) : []),
  ...(y.duzey !== 'yl' && y.tamam.oneri && !y.tamam.izleme && !y.tamam.teslim ? (['izleme'] as const) : []),
  'kayit',
  // Without an advisor there is nobody to meet every month.
  ...(y.durumSoruldu && !y.tamam.danisman ? [] : (['gorusme'] as const)),
  'ozet',
];
export const donemAnahtari = (y: Yolculuk, is: DonemIsi) => `donem.${y.yariyil}.${is}`;
/** A doctoral thesis needs three reports (22/3), and the student has not said that they are finished. */
export const izlemeEksik = (y: Yolculuk): boolean => y.duzey !== 'yl' && !y.tamam.izleme;

const metinler = (v: unknown): Record<string, string> =>
  v && typeof v === 'object'
    ? Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === 'string'))
    : {};
const isaretler = (v: unknown): Record<string, true> =>
  v && typeof v === 'object'
    ? Object.fromEntries(Object.entries(v).flatMap(([k, x]) => (x === true ? [[k, true as const]] : [])))
    : {};

/** What this version reads from the entry, and the marks hesap.ts keeps in it, which are no part of the journey. */
const BILINEN = new Set([
  'duzey',
  'yariyil',
  'tamam',
  'durumSoruldu',
  'isler',
  'alanlar',
  'yeterlikTarihi',
  'duzeltmeTarihi',
  'yorumlar',
  'hesap',
  'gordugu',
]);

/** Reads a stored journey; anything unusable becomes empty instead of breaking the page. */
export function coz(ham: string | null): Yolculuk | null {
  let v: unknown;
  try {
    v = JSON.parse(ham ?? 'null');
  } catch {
    return null;
  }
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const duzey = DUZEYLER.find((d) => d === o.duzey);
  const yariyil = o.yariyil;
  if (!duzey || typeof yariyil !== 'number' || !Number.isInteger(yariyil) || yariyil < 1) return null;
  return {
    // A tab of an older version must not delete what a newer one added: a field unknown here is written back as it was.
    ...Object.fromEntries(Object.entries(o).filter(([k]) => !BILINEN.has(k))),
    duzey,
    yariyil,
    tamam: isaretler(o.tamam),
    // Left out when absent: an added default would look like a change to the account copy (hesap.ts, imza).
    ...(o.durumSoruldu === true ? { durumSoruldu: true as const } : {}),
    isler: isaretler(o.isler),
    alanlar: metinler(o.alanlar),
    yeterlikTarihi: typeof o.yeterlikTarihi === 'string' ? o.yeterlikTarihi : '',
    duzeltmeTarihi: typeof o.duzeltmeTarihi === 'string' ? o.duzeltmeTarihi : '',
    yorumlar: cevaplariCoz(o.yorumlar, o.alanlar),
  };
}
