/**
 * What the sentence that names the students of a text (`uygulanir.kime`, `eksikler.kime`) parts them by. The data hold
 * that sentence and no field for it, so it is read here; kurum-ayrimi.test.ts pins every sentence of every university to
 * its reading. What is not recognised is said to be so and never taken for a date of enrolment.
 */
export const AYRIM_TURLERI = ['kayit', 'donem', 'sinav', 'savunma', 'alan', 'kisi', 'baska'] as const;
export type AyrimTuru = (typeof AYRIM_TURLERI)[number];

const TANIMA: readonly (readonly [AyrimTuru, RegExp])[] = [
  ['kayit', /kay(?:ıt|dol)|öğreni(?:me|mine) .*başla|önce(?:sinde)? başlayan|sırasında .*öğrenci olan/iu],
  // A term from which, or until which, a text holds for everybody.
  ['donem', /başlayana kadar|itibaren tüm öğrenciler|^\d.* tarihinden itibaren$/u],
  ['sinav', /sınavına girm/u],
  ['savunma', /savunmasına girecek|savunacak/u],
  ['alan', /(?<!\p{L})alan(?:ı|lar)|bilimler|enstitü/iu],
  ['kisi', /danışmanı olan|rahatsızlığı|hükümlü|50\/d|af kanunları/iu],
];
/** Empty for "all doctoral students": such a sentence parts nobody. */
export function ayrimTurleri(kime: string): AyrimTuru[] {
  if (/^(?:Bütün|Tüm) /u.test(kime)) return [];
  const l = TANIMA.filter(([, r]) => r.test(kime)).map(([t]) => t);
  return l.length ? l : ['baska'];
}
/** Of all sentences of a rule, in a fixed order. */
export function ayrimlari(kimler: readonly string[]): AyrimTuru[] {
  const l = new Set(kimler.flatMap(ayrimTurleri));
  return AYRIM_TURLERI.filter((t) => l.has(t));
}

/** Which side of a date of enrolment. */
export type KayitYonu = 'once' | 'sonra';
/** What the student said about a date: one side of it, or that they are not sure. */
export type KayitCevabi = KayitYonu | 'emin-degil';
export const kayitCevabiMi = (v: unknown): v is KayitCevabi =>
  v === 'once' || v === 'sonra' || v === 'emin-degil';

/**
 * The date of enrolment a sentence parts the students by, and its side; null when it says anything else beside it. The
 * date is an ISO day, or an academic year with its term ("2020-2021", "2020-2021 güz").
 */
export function kayitSiniri(kime: string): { sinir: string; yon: KayitYonu } | null {
  const [tur, ...baska] = ayrimTurleri(kime);
  // "kayıtlı olan" may be somebody who enrolled before the date and is still a student.
  if (tur !== 'kayit' || baska.length || /kayıtlı|hariç|sırasında|\(|;/u.test(kime)) return null;
  const once = /önce/u.test(kime);
  if (once === /sonra|itibaren/u.test(kime)) return null;
  const yon = once ? 'once' : 'sonra';
  const g = /^(\d{1,2})[./](\d{1,2})[./](\d{4}) tarihi/u.exec(kime);
  if (g) return { sinir: `${g[3]}-${g[2]?.padStart(2, '0')}-${g[1]?.padStart(2, '0')}`, yon };
  const y = /^(\d{4}-\d{4}) (?:eğitim(?: ve |[- ])öğretim yılı\S* ?)?(güz|bahar)?/iu.exec(kime);
  return y ? { sinir: [y[1], y[2]?.toLocaleLowerCase('tr-TR')].filter(Boolean).join(' '), yon } : null;
}

/**
 * A term with which a text ends or begins for everybody, as the data name it. The day a term begins is in no text that
 * was read, so none is made up: the student says whether it has begun.
 */
export function donemSiniri(kime: string): { sinir: string; yon: KayitYonu } | null {
  const [tur, ...baska] = ayrimTurleri(kime);
  const y = /^(\d{4}-\d{4} (?:güz|bahar) yarıyılı) (başlayana kadar|başından itibaren) /u.exec(kime);
  if (tur !== 'donem' || baska.length || !y?.[1]) return null;
  return { sinir: y[1], yon: y[2] === 'başlayana kadar' ? 'once' : 'sonra' };
}

/** A condition that ends the enrolment. */
const KESEN = /ilişi[kğ]|kaydınız silin/iu;
const HAZIRLIK =
  /^(?:Bilimsel hazırlığa alındı|Bilimsel hazırlı(?:k ders|kta)|Zorunlu dil hazırlığı|Hazırlı[kğ])/u;
const TEZDE = /tezsiz.*diploma|tez aşaması|ek süre/iu;
const GECIS = /yatay geçiş/iu;
export const kesenKosul = (k: string): boolean => KESEN.test(k);
/** "For this ..." goes on with the condition before it and says nothing without it. */
const BAGLI = /^bu(?:nun için| diploma| ek )|^tez aşamasında bunun için/iu;
/**
 * Where each condition belongs for a student whose courses are finished: those of the thesis come first, those of the
 * preparatory year last.
 */
export function kosulYerleri(l: readonly string[]): ('tez' | 'hazirlik' | null)[] {
  let onceki: 'tez' | 'hazirlik' | null = null;
  return l.map((k) => {
    if (!BAGLI.test(k))
      onceki = HAZIRLIK.test(k) ? 'hazirlik' : TEZDE.test(k) && !GECIS.test(k) ? 'tez' : null;
    return onceki;
  });
}

const DERS =
  /devam (?:et|zorunlu|koşul)|derse devam|kaldığınız ders|%\s?\d|bir ders(?:i|ten)|dersin|dersi |sınav|not(?:u|lar|ta|unuz)|puan|ders (?:değiştir|ekle)|başarılı sayılmak/iu;
const SUREKLI = /kay(?:ıt|dı)(?!lı olduğu)|ilişi[kğ]|e-posta|tebligat|bildirim|duyuru|ilanları|ödem/iu;
/** A duty of every semester that is about courses and their examinations. When in doubt it is not. */
export const dersKurali = (ozet: string): boolean => DERS.test(ozet) && !SUREKLI.test(ozet);
