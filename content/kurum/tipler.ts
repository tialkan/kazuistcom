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
  /** One sentence for the student. */
  ozet: string;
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
  | { durum: 'belirsiz'; neden: string }
  | { durum: 'okunmadi'; neden: string };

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
  alanlar: Record<Alan, Record<Duzey, Hucre>>;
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
