/**
 * Shape of the university rule data (ADR-0050). Plain types, no dependency: the pages import these together with
 * `index.ts`; the strict zod schema and the checks against the source texts live in eval/kurum.
 */
export type Duzey = 'yl' | 'dr' | 'drl';
export type Katman = 'universite' | 'enstitu' | 'anabilim-dali';

export type Alan =
  | 'dersSuresi'
  | 'normalSure'
  | 'azamiSure'
  | 'danismanAtama'
  | 'tezKonusu'
  | 'tezOnerisi'
  | 'seminer'
  | 'kredi'
  | 'dersSayisi'
  | 'akts'
  | 'yeterlikSuresi'
  | 'tezIzleme'
  | 'tezIzlemeRaporu'
  | 'yayinSarti'
  | 'benzerlik'
  | 'teslimSavunma'
  | 'juri'
  | 'duzeltme'
  | 'savunmaSonrasi'
  | 'tezDili'
  | 'yapayZeka'
  | 'kayitDondurma';

/**
 * The questions above, and the duties of every semester whatever the stage: enrolment, attendance, pass marks, exams,
 * notices. In `herYariyil` each record is one subject; several stand side by side and all of them hold.
 */
export type TumAlan = Alan | 'herYariyil';

export type Birim =
  'yariyil' | 'ay' | 'gun' | 'kredi' | 'ders' | 'akts' | 'yilda-kez' | 'rapor' | 'yuzde' | 'uye';

/** Against the national regulation: the same number, stricter, or looser where that regulation sets no hard limit. */
export type YokKarsilastirma = 'ayni' | 'daha-siki' | 'daha-genis';

export interface Uygulanir {
  /** Which students the rule is for, e.g. those enrolled before a given year. Always show it next to the rule. */
  kime: string;
  madde?: string;
  alinti?: string;
}

export interface Deger {
  katman: Katman;
  /** Institutes the rule is limited to; null when it holds for the whole university. */
  birimler: string[] | null;
  /** One or two short sentences for the student: the limit, the average it asks for and a dismissal. */
  ozet: string;
  /**
   * The other conditions of the rule, one short phrase each, e.g. what a publication has to satisfy to count. All of
   * them hold together unless a phrase says otherwise. Always show them under `ozet`: without them it is incomplete.
   */
  kosullar?: string[];
  /**
   * How many of `kosullar`, from the first, must be seen at a glance: up to the last one whose neglect ends the enrolment
   * or costs a right. A lighter one can stand among them because it explains the one before it. Usually at most three. Given whenever `kosullar` is, 0 when none is of that
   * weight. After them come dates and applications, then the rest.
   */
  oncelikli?: number;
  /**
   * What the regulation itself says happens to a student who misses this limit or the condition in `ozet`. Only
   * dismissal is coded; `ozet` says it too, and for which failure: not always for the average in `ortalama`. Absent means that no text we read says so, not that nothing happens.
   */
  sonuc?: 'ilisik-kesilir';
  /**
   * Lowest grade average (out of 4) the rule asks for at this step: at the end of the courses in `dersSuresi`, for the
   * qualifying exam in `yeterlikSuresi`, for the defence in `teslimSavunma`. Always in `ozet` as well.
   */
  ortalama?: number;
  /** Other articles `ozet` rests on, quoted like `alinti`. Show them with it. */
  dayanaklar?: Dayanak[];
  sayi: number | null;
  /** All allowed numbers when the text gives a choice ("three or five members"). */
  sayilar?: number[];
  birim: Birim | null;
  kod: string | null;
  yok: YokKarsilastirma | null;
  uygulanir: Uygulanir | null;
  /** Id in `kaynaklar`. */
  kaynak: string;
  madde: string;
  /** Verbatim from the source. */
  alinti: string;
}

export interface Dayanak {
  /** Id in `kaynaklar`. */
  kaynak: string;
  madde: string;
  /** Verbatim from the source. */
  alinti: string;
}

/** Students for whom a rule exists but could not be read: tell them to ask their institute. */
export interface Eksik {
  kime: string;
  neden: string;
}

export type Hucre =
  | { durum: 'var'; degerler: Deger[]; eksikler?: Eksik[] }
  /** Not in the texts listed in `bakilan`. It does not mean that no rule exists. */
  | { durum: 'metinde-yok'; bakilan: string[] }
  /** The two readings disagree, or the text contradicts itself. No value is given; `neden` says why. */
  | { durum: 'belirsiz'; neden: string; dayanaklar?: Dayanak[] }
  | { durum: 'okunmadi'; neden: string; dayanaklar?: Dayanak[] };

export interface Kaynak {
  id: string;
  ad: string;
  katman: Katman;
  birimler: string[] | null;
  url: string;
  okumaTarihi: string;
  /** Date of the first publication or decision, null when the document does not give one. */
  ilkTarih: string | null;
  /** Last amendment the text we read contains. */
  sonDegisiklik: string | null;
  /** How we know that no later amendment is missing. `arama` does not prove completeness. */
  guncellik: 'birlesik-metin' | 'yayim-metni' | 'arama' | 'sayfa';
  guncellikNotu?: string;
  /** SHA-256 of the downloaded file; null when the page was only read in a browser. */
  hamSha256: string | null;
  /** SHA-256 of the plain text the quotes are checked against. */
  metinSha256: string;
  /** True when that plain text is in eval/kurum/kaynak. */
  metinDepoda: boolean;
}

export interface Universite {
  surum: 1;
  id: string;
  ad: string;
  okumaTarihi: string;
  /** Page where the student can find the current text. */
  resmiSayfa: string;
  tezKilavuzu: { url: string; not: string } | null;
  /** Warning for one level, e.g. the university does not take bachelor graduates into the doctorate. */
  duzeyNotlari: Partial<Record<Duzey, string>>;
  kaynaklar: Kaynak[];
  alanlar: Record<TumAlan, Record<Duzey, Hucre>>;
}

export interface ListeUniversitesi {
  /**
   * Written down in the browsers of students, so it never changes: neither when the site moves nor when the rules are
   * read later (`kural` is set then). Given first as the id of the rule file, the host of the site, or the name in ASCII.
   */
  id: string;
  /** Name as the Council of Higher Education writes it. */
  ad: string;
  tur: 'devlet' | 'vakif' | 'kktc' | 'vakif-myo';
  sehir: string;
  site: string | null;
  /** File id when the rules were read, otherwise null. */
  kural: string | null;
}

export interface Liste {
  kaynaklar: { tur: ListeUniversitesi['tur']; url: string; sayi: number }[];
  okumaTarihi: string;
  universiteler: ListeUniversitesi[];
}
