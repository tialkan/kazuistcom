import type {
  Alan,
  Dayanak,
  Deger,
  Hucre,
  ListeUniversitesi,
  Universite,
} from '../../../../../../content/kurum/tipler.ts';
import type { AsamaId, Duzey } from './yolculuk.ts';

export type { Alan, ListeUniversitesi, Universite };

/**
 * What a student is shown of the rules of the university (ADR-0050): which rule at which stage, a cell of the data as it
 * may be shown, and whether it allows a calculation. Nothing here reads whom a rule binds (`kime` is a sentence of the
 * source) or guesses the year of enrolment: a rule that parts the students is shown with all its parts.
 */

export type { Dayanak, Deger };

/** Rules a stage needs, the one to read first in front. */
export const ASAMA_KURALLARI: Readonly<Record<AsamaId, readonly Alan[]>> = {
  danisman: ['danismanAtama'],
  konu: ['tezKonusu', 'tezDili'],
  dersler: ['dersSuresi', 'dersSayisi', 'kredi', 'akts', 'seminer'],
  yeterlik: ['yeterlikSuresi'],
  oneri: ['tezOnerisi', 'tezDili'],
  izinler: [],
  veri: [],
  izleme: ['tezIzleme', 'tezIzlemeRaporu'],
  yazim: ['yapayZeka', 'benzerlik', 'tezDili'],
  teslim: ['yayinSarti', 'benzerlik', 'teslimSavunma', 'yapayZeka'],
  savunma: ['juri', 'teslimSavunma'],
  sonrasi: ['duzeltme', 'savunmaSonrasi'],
};
/** The durations everything else is planned by: said until the courses are over. */
const BASTAKILER: readonly Alan[] = ['azamiSure', 'dersSuresi'];
/** Said long before its turn: a publication takes months. */
export const ERKEN: Alan = 'yayinSarti';

const KURAL_GRUPLARI = [
  ['sure', ['azamiSure', 'dersSuresi', 'normalSure', 'kayitDondurma']],
  ['tez', ['danismanAtama', 'tezKonusu', 'tezOnerisi', 'tezDili']],
  ['ders', ['kredi', 'dersSayisi', 'akts', 'seminer']],
  ['yeterlik', ['yeterlikSuresi', 'tezIzleme', 'tezIzlemeRaporu']],
  ['teslim', ['yayinSarti', 'benzerlik', 'yapayZeka', 'teslimSavunma', 'juri', 'duzeltme', 'savunmaSonrasi']],
] as const satisfies readonly (readonly [string, readonly Alan[]])[];

/** A master's has no qualifying exam and no monitoring, so nothing is said to be missing there. */
const alanVar = (a: Alan, d: Duzey) =>
  d !== 'yl' || (a !== 'yeterlikSuresi' && a !== 'tezIzleme' && a !== 'tezIzlemeRaporu');

export const asamaKurallari = (a: AsamaId, d: Duzey): readonly Alan[] =>
  ASAMA_KURALLARI[a].filter((x) => alanVar(x, d));
/** On the first screen: the long durations until the courses are over, then what the present stage needs. */
export function haritaKurallari(simdi: AsamaId | null, tamam: Partial<Record<AsamaId, unknown>>, d: Duzey) {
  const bas = tamam.savunma ? [] : tamam.dersler ? BASTAKILER.slice(0, 1) : BASTAKILER;
  const asama = simdi ? asamaKurallari(simdi, d) : [];
  return {
    alanlar: [...new Set([...asama, ...bas])],
    erken: !tamam.teslim && !asama.includes(ERKEN),
  };
}
export const kuralGruplari = (d: Duzey) =>
  KURAL_GRUPLARI.flatMap(([id, alanlar]) => {
    const l = (alanlar as readonly Alan[]).filter((a) => alanVar(a, d));
    return l.length ? [{ id, alanlar: l }] : [];
  });

/** Numbers of the national regulation with their article. eval/kurum/alanlar.ts holds them against its text. */
export const ULUSAL: Partial<Record<Alan, Partial<Record<Duzey, readonly [n: number, madde: string]>>>> = {
  dersSuresi: { yl: [4, '7/2'], dr: [4, '17/2'], drl: [6, '17/2'] },
  normalSure: { yl: [4, '7/1'], dr: [8, '17/1'], drl: [10, '17/1'] },
  azamiSure: { yl: [6, '7/1'], dr: [12, '17/1'], drl: [14, '17/1'] },
  danismanAtama: { yl: [1, '8/1'], dr: [2, '18/1'], drl: [2, '18/1'] },
  tezKonusu: { yl: [2, '8/1'] },
  tezOnerisi: { dr: [6, '21/1'], drl: [6, '21/1'] },
  kredi: { yl: [21, '6/2'], dr: [21, '15/2'], drl: [42, '15/2'] },
  dersSayisi: { yl: [7, '6/2'], dr: [7, '15/2'], drl: [14, '15/2'] },
  akts: { yl: [120, '6/2'], dr: [240, '15/2'], drl: [300, '15/2'] },
  yeterlikSuresi: { dr: [5, '19/2'], drl: [7, '19/2'] },
  tezIzleme: { dr: [2, '21/4'], drl: [2, '21/4'] },
  tezIzlemeRaporu: { dr: [3, '22/3'], drl: [3, '22/3'] },
  teslimSavunma: { yl: [1, '9/5'], dr: [1, '22/5'], drl: [1, '22/5'] },
  duzeltme: { yl: [3, '9/8'], dr: [6, '22/6'], drl: [6, '22/6'] },
  savunmaSonrasi: { yl: [1, '10/1'], dr: [1, '23/2'], drl: [1, '23/2'] },
};

/** The student is at an institute whose rules we did not read. No institute has this name. */
export const BASKA_ENSTITU = 'baska';

/** The university as far as it is known: `u` null when its rules were not read, or are not here yet. */
export interface KurumBilgisi {
  tur: ListeUniversitesi['tur'];
  u: Universite | null;
  enstitu: string | null;
}
/** The national regulation does not hold by itself in Northern Cyprus and in the vocational schools of foundations. */
export const ulusalGecerli = (tur: ListeUniversitesi['tur'] | undefined) =>
  tur !== 'kktc' && tur !== 'vakif-myo';

type Durum = 'metinde-yok' | 'belirsiz' | 'okunmadi' | 'baska-enstitu' | 'okunmamis';
export interface KuralGorunumu {
  alan: Alan;
  degerler: readonly Deger[];
  /** For whom the texts say nothing. */
  eksikler: readonly { kime: string; neden: string }[];
  /** Why there is no text to show; null when there is one. */
  yok: {
    durum: Durum;
    neden: string | null;
    enstituler: readonly string[];
    dayanaklar: readonly Dayanak[];
  } | null;
  /** Institutes with a rule of their own, while the student has not said which institute is theirs. */
  ayri: readonly string[];
  /** The national number, where no text of the university stands in its place. */
  ulusal: readonly [n: number, madde: string] | null;
  /** The student is given a question for the institute. */
  sor: boolean;
}

/** The values for a student of this institute, and the institutes the others are for. */
function hucre(k: KurumBilgisi, alan: Alan, d: Duzey): { h: Hucre; baska: string[] } | null {
  const h = k.u?.alanlar[alan][d];
  if (!h) return null;
  if (h.durum !== 'var') return { h, baska: [] };
  const uyar = (x: Deger) => !x.birimler || (k.enstitu !== null && x.birimler.includes(k.enstitu));
  return {
    h: { ...h, degerler: h.degerler.filter(uyar) },
    baska: [...new Set(h.degerler.filter((x) => !uyar(x)).flatMap((x) => x.birimler ?? []))],
  };
}

export function kuralGorunumu(k: KurumBilgisi, alan: Alan, d: Duzey): KuralGorunumu {
  const b = hucre(k, alan, d);
  const h = b?.h;
  const degerler = h?.durum === 'var' ? h.degerler : [];
  const eksikler = h?.durum === 'var' ? (h.eksikler ?? []) : [];
  const yok: KuralGorunumu['yok'] = degerler.length
    ? null
    : !h
      ? { durum: 'okunmamis', neden: null, enstituler: [], dayanaklar: [] }
      : h.durum === 'var'
        ? { durum: 'baska-enstitu', neden: null, enstituler: b.baska, dayanaklar: [] }
        : h.durum === 'metinde-yok'
          ? { durum: h.durum, neden: null, enstituler: [], dayanaklar: [] }
          : { durum: h.durum, neden: h.neden, enstituler: [], dayanaklar: h.dayanaklar ?? [] };
  return {
    alan,
    degerler,
    eksikler,
    yok,
    ayri: degerler.length && k.enstitu === null ? (b?.baska ?? []) : [],
    ulusal: yok && ulusalGecerli(k.tur) ? (ULUSAL[alan]?.[d] ?? null) : null,
    sor: !!yok || eksikler.length > 0,
  };
}

/** What a limit may be calculated from. */
export type Sinir =
  /** `madde`: the university writes the same number, in this article of its own text. */
  | { t: 'ulusal'; madde?: string }
  /** The university is unclear, says it in another way or parts its students: the national number is shown as the national one. */
  | { t: 'metin' }
  | { t: 'universite'; n: number; madde: string }
  /** No number is known to hold: nothing is calculated. */
  | { t: 'yok' };

/** Numbers that measure something else than the national one. */
const KIYASSIZ: readonly (string | null)[] = ['en-erken', 'seminer-dahil'];
export function sinir(k: KurumBilgisi | null, alan: Alan, d: Duzey, birim: 'yariyil' | 'ay'): Sinir {
  if (!k) return { t: 'ulusal' };
  const gecerli = ulusalGecerli(k.tur);
  const b = hucre(k, alan, d);
  const h = b?.h;
  if (h?.durum === 'belirsiz') return { t: gecerli ? 'metin' : 'yok' };
  if (h?.durum !== 'var' || !h.degerler.length) return { t: gecerli ? 'ulusal' : 'yok' };
  const [ilk] = h.degerler;
  const tekSayi =
    ilk &&
    ilk.sayi !== null &&
    !h.eksikler?.length &&
    // The institute of the student may be one of those with a rule of their own.
    !(k.enstitu === null && b?.baska.length) &&
    // One text that binds only some students says nothing sure about this one; two that agree do.
    (h.degerler.length > 1 || !ilk.uygulanir) &&
    h.degerler.every((x) => x.sayi === ilk.sayi && x.birim === birim && !KIYASSIZ.includes(x.kod));
  if (tekSayi) {
    const n = ilk.sayi ?? 0;
    // The same number is the national rule, which the pages already state with its article.
    return gecerli && ULUSAL[alan]?.[d]?.[0] === n
      ? { t: 'ulusal', madde: ilk.madde }
      : { t: 'universite', n, madde: ilk.madde };
  }
  return { t: gecerli ? 'metin' : 'yok' };
}
/** Stages whose limit is counted in semesters. */
const ASAMA_SINIRI: Partial<Record<AsamaId, Alan>> = {
  danisman: 'danismanAtama',
  konu: 'tezKonusu',
  dersler: 'dersSuresi',
  yeterlik: 'yeterlikSuresi',
  savunma: 'azamiSure',
};
export function asamaSiniri(k: KurumBilgisi | null, a: AsamaId, d: Duzey): Sinir {
  const alan = ASAMA_SINIRI[a];
  if (alan) return sinir(k, alan, d, 'yariyil');
  return { t: k && !ulusalGecerli(k.tur) ? 'yok' : 'ulusal' };
}

/** Half a year after the reading, the page says that the rule may have changed (ADR-0050). A date may lack its day. */
export const eskidi = (okuma: string, bugun: Date): boolean =>
  bugun.getTime() - Date.parse(okuma) > 180 * 86_400_000;
