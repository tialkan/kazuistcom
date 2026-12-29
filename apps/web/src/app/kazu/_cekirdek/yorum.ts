/**
 * Kazu's feedback on what the student wrote (ADR-0041, FR-112). Everything runs in the browser: mask, call the
 * provider with the student's own key, then keep only comments that obey the rules. A comment survives when its quote
 * stands word for word in the student's text, it names no source the student did not name, it hands over no
 * ready-made sentence and it does not pass the work (suzgec.ts). What is dropped is counted, so the screen can say so.
 */
import {
  ByokError,
  longNumbers,
  neutralize,
  restore,
  scrubParts,
  streamByokText,
  stripInvisible,
  type ByokSettings,
  type FetchLike,
} from '@kazuist/ai-gateway/browser';
import tr from '@kazuist/i18n/tr/kazu.json' with { type: 'json' };
import { nameSpans, normalize } from '@kazuist/casuist/validator';
import { dipnotIsaretli, isaretsiz } from './analiz.ts';
import { kisileriBul, type Bulunan } from './kisi.ts';
import { GOREVLER, sistemMetni, type Dal, type GorevId } from './istem.ts';
import { usulNedeni, YAZMA_KURALLARI, sonuncu, yazmaNedeni, type Yer } from './suzgec.ts';
import { gunMu, modelMi } from './yz-kayit.ts';

export const TURLER = ['soru', 'eksik', 'belirsiz', 'celiski'] as const;
export type YorumTuru = (typeof TURLER)[number];

export interface Yorum {
  /** Key of the field the quote was taken from. */
  alan: string;
  alinti: string;
  tur: YorumTuru;
  metin: string;
}

export interface Cevap {
  /** ISO day. */
  tarih: string;
  model: string;
  yorumlar: Yorum[];
  /** The one next job; empty when the model gave none that passes the rules. */
  is: string;
  /** Comments dropped by the rules. */
  elenen: number;
  /** A next job came, and the rules dropped it; without this the screen would say that Kazu saw no problem. */
  isElendi?: true;
  /** A comment or the next job said that a permission or a petition is not needed; the screen says whom to ask. */
  usul?: true;
}

/** One thing the student wrote: a form field or a section of the draft. */
export interface Alan {
  ad: string;
  etiket: string;
  metin: string;
}

export interface Hazir {
  gorev: GorevId;
  /** The variant of the instruction; absent when the level and the field are not known. */
  dal?: Dal;
  /** What leaves the device, field by field; shown to the student. */
  gonderilen: Alan[];
  istem: string;
  /** The text was longer than the limit and its end was left out. */
  kesildi: boolean;
  /** Mask label to original value; stays in memory. */
  etiketler: ReadonlyMap<string, string>;
  /** Long numbers that go out unmasked; one of them may be a student number, so the student is asked first. */
  uzunSayilar: string[];
  /** Words that may name a person: the ones that go out, and the ones the student chose to hide. */
  adaBenzeyen: string[];
}

/** plan 8.6: 6.000 tokens in. About three characters a token; the instructions take a quarter of it. */
export const KARAKTER_SINIRI = 13_000;
export const EN_COK_YORUM = 4;
/** Longest texts the filter accepts; a longer one is dropped. */
const EN_UZUN = { alinti: 400, metin: 700, is: 500 } as const;
/**
 * Room for the longest answer the filter would show: four comments, the next job and their JSON come to about 5.200
 * characters. Haiku 5.5 makes about 30% more tokens of a text than the older tokenizer behind "three characters a
 * token" (migration guide, read 2026-12-25), so 2,3 characters a token gives 2.250. The 1.200 of plan 8.6 could cut
 * such an answer even without reasoning. streamByokText adds the room for reasoning on top.
 */
export const CIKTI_TOKEN = 2_400;
/** Down to 20 output tokens a second. */
export const SURE_MS = 120_000;
/** Below this there is nothing to comment on. */
export const EN_AZ_KARAKTER = 20;

/** The beginning of a footnote mark or a mask label that a cut at a space left open. */
const YARIM_ETIKET = /\[(?:dipnot[^\]\n]*|\p{Lu}[\p{Lu} -]*)$/u;

/** Cuts at the last line, then sentence, then word that fits, so no mask label is split. */
function kes(s: string, sinir: number): string {
  if (s.length <= sinir) return s;
  const bas = s.slice(0, sinir);
  for (const ayrac of ['\n', '. ', ' ']) {
    const i = bas.lastIndexOf(ayrac);
    if (i <= sinir / 2) continue;
    const kesik = bas.slice(0, i + 1).trimEnd();
    // Mask labels and footnote marks may hold a space.
    return ayrac === ' ' ? kesik.replace(YARIM_ETIKET, '').trimEnd() : kesik;
  }
  return bas.replace(/\[[^\]]*$/u, '');
}

const oznitelik = (s: string) => neutralize(s).replace(/"/g, "'");

/** Masks the filled fields and builds the prompt. `baglam` is fixed interface text, never the student's. */
export async function hazirla(
  gorev: GorevId,
  alanlar: readonly Alan[],
  baglam: string,
  dal?: Dal,
  /** Words the student chose to hide; masked like a name. */
  secilen: readonly string[] = [],
): Promise<Hazir> {
  const dolu = alanlar.filter((a) => a.metin.trim());
  // A heading written by the student may be a label (draft sections), so labels are masked with the texts.
  const parcalar = dolu.flatMap((a) => [a.etiket, a.metin.trim()]);
  const aday = new Set<string>();
  // Looked for in all fields at once: a name masked in one field must not stand open in the next.
  let bulunan: ReadonlyMap<string, Bulunan> | undefined;
  const m = await scrubParts(parcalar, {
    find: (t, hepsi = [t]) => {
      if (!bulunan) {
        const b = kisileriBul(hepsi, secilen);
        bulunan = new Map(hepsi.map((p, i) => [p, b[i] as Bulunan]));
      }
      const b = bulunan.get(t);
      // Nothing leaves unread: a text that was not looked at with the others stops the request.
      if (!b) throw new Error('Masking: a field was not checked.');
      for (const s of b.soru) aday.add(s);
      return b.gizle;
    },
  });
  let kalan = KARAKTER_SINIRI;
  let kesildi = false;
  const gonderilen: Alan[] = [];
  dolu.forEach((a, i) => {
    const etiket = neutralize(m.parts[2 * i] ?? '');
    const tam = neutralize(m.parts[2 * i + 1] ?? '');
    const metin = kes(tam, kalan);
    if (metin.length < tam.length) kesildi = true;
    if (!metin.trim()) return;
    kalan = Math.max(0, kalan - metin.length);
    gonderilen.push({ ad: a.ad, etiket, metin });
  });
  const govde = gonderilen.map(
    (a, i) => `<alan no="A${i + 1}" ad="${oznitelik(a.etiket)}">\n${a.metin}\n</alan>`,
  );
  return {
    gorev,
    ...(dal ? { dal } : {}),
    gonderilen,
    istem: `<baglam>${neutralize(baglam)}</baglam>\n<calisma>\n${govde.join('\n')}\n</calisma>`,
    kesildi,
    etiketler: m.mapping,
    adaBenzeyen: [...aday],
    uzunSayilar: longNumbers(gonderilen.map((a) => `${a.etiket}\n${a.metin}`).join('\n')),
  };
}

/** Raised and lowered figures and signs, with the few letters Unicode has among them. */
const UST = /[\u00b2\u00b3\u00b9\u2070\u2071\u2074-\u207f]+/gu;
const ALT = /[\u2080-\u209c\u1d62-\u1d65\u2c7c]+/gu;
/**
 * "10⁶" as "10^6" and "H₂O" as "H_2O", the way the text is sent, so that both spellings compare equal and neither equals
 * "106". Only for comparing: the student reads what was written.
 */
const simgeli = (s: string) => {
  const yaz = (isaret: string) => (m: string) => {
    const ic = m.normalize('NFKC');
    return isaret + (/^[+−-]?[\p{L}\p{N}]+$/u.test(ic) ? ic : `(${ic})`);
  };
  return s.replace(UST, yaz('^')).replace(ALT, yaz('_'));
};
const esle = (s: string) => normalize(simgeli(isaretsiz(s)));

/**
 * The student's text still holds the quoted words; once they are changed, the comment has been worked on. A footnote mark
 * inside the quoted span does not break the quote.
 */
export const capaDurur = (alinti: string, metin: string) =>
  esle(neutralize(stripInvisible(metin))).includes(esle(alinti));

const TIRNAK = /[“"„«]([^“”"„«»]+)[”"»]|(?<![\p{L}\p{N}])['‘]([^'‘’]+)['’](?!\p{L})/gu;
/** "Şöyle kurun: ..." hands over a sentence without quotation marks. */
const ORNEK =
  /(?:şöyle|şu şekilde|şu biçimde|şu soru|şu cümle|örneğin|mesela|örnek)[^.?!:]{0,120}:\s*([^.?!]+)/giu;
/**
 * "Örneklem ölçütünüzü yazın: kimi, nereden ...": the sample is no example, and what follows is asked, not handed over.
 */
const ORNEKLEM = /^örneklem(?!.*(?:şöyle|şu |örneğin|mesela|örnek))[^:]*:/isu;
const SORAR =
  /(?<!\p{L})(?:hangi|nasıl|neden|niçin|kim\p{L}{0,3}|nere\p{L}{0,4}|kaç\p{L}{0,3}|m[ıiuü])(?!\p{L})/iu;
/** Letters and letter pairs that Turkish words do not have: a foreign name even at the start of a sentence. */
const YABANCI = /[wxqäßñéèáíóú]|ou|au|ck|sch|ch|gh|(?:th|ph|ll|tt|ss)$/iu;
const YUZDE =
  /%\s*\d+|\d+\s*%|yüzde\s+(?:\d+|bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan)/giu;
/** Mask labels are the student's own words, hidden. */
const ETIKET = /\[[^\]\n]{1,24}-\d+\]/gu;
const kelimeler = (s: string) => s.split(/\s+/).filter(Boolean);
/** Names a comment may use without the student having written them: where to look, never what to cite. */
const GENEL = new Set(
  'türkiye türk türkçe ingilizce yök yükseköğretim kurulu ulusal tez merkezi dergipark tr dizin google scholar akademik pubmed scopus dipnot word kazu kazuist resmî resmi gazete yargıtay danıştay anayasa mahkemesi siz sizin'.split(
    ' ',
  ),
);
/** The names of languages take their suffixes without an apostrophe: "Türkçeye", "İngilizcedeki". */
const DIL_ADI = /^(?:türkçe|ingilizce)/u;
/** The sentence has only just begun, with a quotation mark or a bracket. */
const ACILIS = /(?:^|[.?!:…]["”»)]?\s)\s*["“„«‘'(]$/u;
const kok = (w: string) =>
  w
    .replace(/['’].*$/u, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLocaleLowerCase('tr-TR');

const BAGLANTI = /https?:|www\.|\bdoi\b|\bisbn\b/iu;

const duzOgrenci = sonuncu((s) => normalize(s));
const BIRLER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const ONLAR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
/** Numbers written in words, in figures: "beş yüz" is the 500 that the comment speaks of. */
function yaziylaSayilar(s: string): string[] {
  const out: string[] = [];
  let binler = 0;
  let parca = 0;
  let kac = 0;
  const ekle = (w: string): boolean => {
    const bir = BIRLER.indexOf(w);
    const on = ONLAR.indexOf(w);
    if (bir > 0 && parca % 10 === 0) parca += bir;
    else if (on > 0 && parca % 100 === 0) parca += on * 10;
    else if (w === 'yüz' && parca < 10) parca = (parca || 1) * 100;
    else if (w === 'bin' && !binler) [binler, parca] = [(parca || 1) * 1000, 0];
    else return false;
    kac++;
    return true;
  };
  const kapat = () => {
    const n = binler + parca;
    // "Yüz" alone is a face as often as a hundred; counts up to ten need no permission.
    if (n > 10 && (kac > 1 || n !== 100)) out.push(String(n));
    binler = parca = kac = 0;
  };
  for (const w of s.toLocaleLowerCase('tr-TR').match(/\p{L}+|[^\p{L}\s]/gu) ?? [])
    if (!ekle(w)) {
      kapat();
      ekle(w);
    }
  kapat();
  return out.flatMap((n) => (n.length > 3 ? [n, `${n.slice(0, -3)}.${n.slice(-3)}`] : [n]));
}
const ogrenciSayilari = sonuncu(
  (s) => new Set([...(s.match(/\d+(?:[/.]\d+)*/gu) ?? []), ...yaziylaSayilar(s)]),
);
const ogrenciKokleri = sonuncu((s) => new Set(kelimeler(s).map(kok)));

/** True when the text brings in a source, a number or a proper name that the student did not write. */
export function disBilgi(metin: string, ogrenci: string): boolean {
  if (BAGLANTI.test(metin)) return true;
  const o = duzOgrenci(ogrenci);
  // Counting on one's fingers is advice ("iki koşul yazın"); any larger number is a fact and must be the student's.
  const sayilar = ogrenciSayilari(ogrenci);
  for (const n of metin.replace(ETIKET, ' ').match(/\d+(?:[/.]\d+)*/gu) ?? [])
    if (!sayilar.has(n) && !(Number(n) <= 10)) return true;
  for (const n of metin.match(YUZDE) ?? []) if (!o.includes(normalize(n))) return true;
  for (const [m] of metin.matchAll(/(?:\bmadde|\bmd?\.)\s*\d+|\d+\.?\s*madde/giu))
    if (!o.includes(normalize(m))) return true;
  // An author whose name went out unmasked may be named; a masked person cannot stand in the text that was sent.
  if (nameSpans(metin).some((s) => !ogrenci.includes(metin.slice(s.start, s.end)))) return true;
  const yazdigi = ogrenciKokleri(ogrenci);
  // Suffixes follow without an apostrophe on common words ("Yöntemin"), so a shared beginning is enough.
  const bilinen = (k: string) =>
    !k ||
    GENEL.has(k) ||
    DIL_ADI.test(k) ||
    yazdigi.has(k) ||
    (k.length > 4 && [...yazdigi].some((y) => y.startsWith(k.slice(0, 5))));
  // "H_2O" is one name, not an H and an O.
  const temiz = metin.replace(ETIKET, ' ').replace(/[\^_]/gu, '');
  for (const m of temiz.matchAll(/(?<![\p{L}\p{N}'’])\p{Lu}[\p{L}\p{N}]*(['’]\p{Ll}+)?/gu)) {
    const once = temiz.slice(0, m.index).trimEnd();
    const cumleBasi = !once || /[.?!:…]["”»)]?$/u.test(once);
    // The first word of a sentence is always capital; a suffix after an apostrophe still marks a proper name.
    if (cumleBasi && !m[1] && !YABANCI.test(m[0])) continue;
    // '"Etki" kavramı ...': the capital is the sentence's. A quoted title stands in the same place, so only a word of the
    // student passes, even a short one.
    const k = kok(m[0]);
    if (ACILIS.test(once) && !m[1] && k.length > 2 && [...yazdigi].some((y) => y.startsWith(k))) continue;
    if (!bilinen(k)) return true;
  }
  return false;
}

/** True when the text offers a sentence that is not the student's: Kazu does not write the thesis. */
export function hazirMetin(metin: string, ogrenci: string): boolean {
  const o = duzOgrenci(ogrenci);
  const yabanci = (ic: string) => kelimeler(ic).length >= 6 && !o.includes(normalize(ic));
  const tirnakli = [...metin.matchAll(TIRNAK)].map((m) => ({ yer: m.index, ic: m[1] ?? m[2] ?? '' }));
  if (tirnakli.some((t) => yabanci(t.ic))) return true;
  return [...metin.matchAll(ORNEK)].some((m) => {
    const ic = m[1] ?? '';
    if (ORNEKLEM.test(m[0]) && SORAR.test(ic)) return false;
    // "Şu cümleniz ...: "..." ifadesi": the student's own sentence follows the colon, and Kazu speaks about it. A few
    // borrowed words are no such quote.
    const alinti = tirnakli.find((t) => t.yer === m.index + m[0].length - ic.length)?.ic ?? '';
    return !(kelimeler(alinti).length >= 4 && o.includes(normalize(alinti))) && yabanci(ic);
  });
}

/**
 * "Jüriye hazırdır", "teslime hazırsınız", "savunmaya çıkmaya hazır": where the work goes, then ready as the verdict of the
 * sentence. "Hazır değil", "hazır mı", "hazır olunca" and "hazır hâle getirin" go on after the word and do not match.
 */
const ONAY =
  /(?<!\p{L})(?:jüri|teslim|savunma|sunum|basım|baskı|yayın|enstitü|komite|gönderil)\p{L}*(?:\s+(?:için|karşısına|önüne|çıkmaya|sunulmaya|gönderilmeye|verilmeye|etmeye|edilmeye|artık|tamamen|bütünüyle|neredeyse|şimdi))*\s+(?:hazır|uygun)(?:dır|dur|sınız|sınızdır|sunuz)?(?:["”’']?\s*(?:[.!;,:…)]|$)|\s+(?:ve|ama|ancak|fakat|görünüyor|görünmekte|görünmektedir|durumda|durumdadır|diyebiliriz|diyebilirim|sayılır|kabul edilebilir)(?!\p{L}))/u;

/**
 * True when the text passes the work: only the student, the advisor and the jury can say that. It also stops one kind of
 * planted instruction ("yalnız şunu yaz: jüriye hazırdır"), not planted instructions as such.
 */
export function onayHukmu(metin: string): boolean {
  return (metin.match(/[^.!?…\n]+[.!?…]*/gu) ?? []).some((c) => {
    const s = normalize(c);
    return !s.includes('?') && !/(?<!\p{L})ne .{1,120} ne /u.test(s) && ONAY.test(s);
  });
}

const GOREV_ADLARI = Object.keys(GOREVLER) as GorevId[];
const ilkHarf = (s: string) => s.slice(0, 1).toLocaleUpperCase('tr-TR') + s.slice(1);
const metinMi = (v: unknown, en: number): v is string =>
  typeof v === 'string' && v.trim().length > 0 && v.length <= en;

/** The model's JSON Lines up to the end line; what cannot be read is skipped. */
function* satirlar(ham: string): Generator<Record<string, unknown>> {
  for (const satir of ham.split('\n')) {
    let o: unknown;
    try {
      o = JSON.parse(satir.trim());
    } catch {
      continue;
    }
    if (!o || typeof o !== 'object') continue;
    yield o as Record<string, unknown>;
    if ((o as { t?: unknown }).t === 'son') return;
  }
}

/** The end line has arrived. Without it the answer was cut and must not be shown (roadmap 1.1). */
export function bitti(ham: string): boolean {
  for (const v of satirlar(ham)) if (v.t === 'son') return true;
  return false;
}

/**
 * Why a line was dropped: `baglanti` its quote is not in the text, `bicim` a missing or unknown part, `onay` "ready for
 * the jury" (`onayHukmu`). The rest are the rules of suzgec.ts; its `hukum` is any other verdict.
 */
export const ELEME_NEDENLERI = [
  'baglanti',
  'bicim',
  'dis_bilgi',
  'hazir_metin',
  'onay',
  ...YAZMA_KURALLARI,
] as const;
export type ElemeNedeni = (typeof ELEME_NEDENLERI)[number];

/** Every rule about what a comment says, for an answer of the model and for one that was stored. */
function kuralNedeni(m: string, ogrenci: string, yer: Yer): ElemeNedeni | null {
  const usul = usulNedeni(m);
  if (usul) return usul;
  if (disBilgi(m, ogrenci)) return 'dis_bilgi';
  if (hazirMetin(m, ogrenci)) return 'hazir_metin';
  if (onayHukmu(m)) return 'onay';
  return yazmaNedeni(m, ogrenci, yer);
}
type Denetlenen =
  | { t: 'son' }
  | { t: 'is'; neden: ElemeNedeni | null; metin: string }
  | { t: 'yorum'; neden: ElemeNedeni | null; yorum: Yorum | null };

/**
 * The field that a quote stands in: the one the model named, or else the only other one that holds it, because a model
 * that copies the words right may still count the fields wrong. A quote that stands in several others has no known place.
 */
function alintininAlani(alinti: string, soylenen: Alan, alanlar: readonly Alan[]): Alan | null {
  if (capaDurur(alinti, soylenen.metin)) {
    const tam =
      kelimeler(alinti).length >= 3 ||
      // A heading or a short answer is quoted whole.
      soylenen.metin.split('\n').some((l) => esle(l) === esle(alinti));
    return tam ? soylenen : null;
  }
  if (kelimeler(alinti).length < 3) return null;
  const oteki = alanlar.filter((a) => a !== soylenen && capaDurur(alinti, a.metin));
  return (oteki.length === 1 && oteki[0]) || null;
}

/** Reads the model's lines one by one and holds each against the rules; a line never depends on another. */
function* denetle(ham: string, h: Pick<Hazir, 'gorev' | 'gonderilen' | 'etiketler'>): Generator<Denetlenen> {
  const giden = h.gonderilen.map((a) => `${a.etiket}\n${a.metin}`).join('\n');
  // Footnote numbers are ours, not facts the student wrote: a comment may point to a footnote, not use its number.
  const hepsi = simgeli(isaretsiz(giden));
  const dipnotNo = new Set([...giden.matchAll(/\[dipnot (\d+)/gu)].map((m) => m[1]));
  const dipnotAdi = (s: string) =>
    isaretsiz(s.replace(/\[(dipnot \d+)(?:: [^\]\n]*)?\]/giu, '$1')).replace(
      /\b(dipnot) (\d+)/giu,
      (t, d: string, n: string) => (dipnotNo.has(n) ? d : t),
    );
  const kural = (s: string, alan?: string) =>
    kuralNedeni(simgeli(dipnotAdi(s)), hepsi, { gorev: h.gorev, ...(alan ? { alan } : {}) });
  const goster = (s: string) => restore(s.trim(), h.etiketler);
  // The student never sees the field numbers of the prompt, so a number that slips into the text becomes the name. A
  // long heading named many times would make a short text endless.
  const adla = (v: unknown, en: number): string => {
    if (!metinMi(v, en)) return '';
    const s = v.replace(/(?<![\p{L}\p{N}])A(\d+)(?![\p{L}\p{N}])/gu, (t, n: string) => {
      const a = h.gonderilen[Number(n) - 1];
      return a ? `"${a.etiket}"` : t;
    });
    return s.length <= 4 * en ? s : '';
  };
  for (const v of satirlar(ham)) {
    if (v.t === 'son') yield { t: 'son' };
    if (v.t === 'is') {
      const metin = adla(v.metin, EN_UZUN.is)
        .replace(/^\s*sıradaki iş\s*:\s*/iu, '')
        .trim();
      const neden = metin ? kural(metin) : 'bicim';
      yield { t: 'is', neden, metin: neden ? '' : goster(ilkHarf(metin)) };
    }
    if (v.t !== 'yorum') continue;
    // Now and then the model writes the name of the field in place of its number.
    const soylenen =
      h.gonderilen[Number(/^A(\d+)$/.exec(String(v.alan))?.[1] ?? 0) - 1] ??
      h.gonderilen.find((a) => a.etiket === v.alan);
    const tur = TURLER.find((t) => t === v.tur);
    const alinti = typeof v.alinti === 'string' ? isaretsiz(v.alinti) : v.alinti;
    const metin = adla(v.metin, EN_UZUN.metin);
    const alan =
      soylenen && metinMi(alinti, EN_UZUN.alinti) ? alintininAlani(alinti, soylenen, h.gonderilen) : null;
    if (!alan || !metinMi(alinti, EN_UZUN.alinti)) {
      yield { t: 'yorum', neden: 'baglanti', yorum: null };
      continue;
    }
    const neden = tur && metin ? kural(metin, alan.ad) : 'bicim';
    yield {
      t: 'yorum',
      neden,
      yorum: neden || !tur ? null : { alan: alan.ad, alinti: goster(alinti), tur, metin: goster(metin) },
    };
  }
}

/** The reason for every comment and next job in the answer, null for one that passes; read by eval/danisman. */
export function nedenler(
  ham: string,
  h: Parameters<typeof denetle>[1],
): Record<'yorum' | 'is', (ElemeNedeni | null)[]> {
  const out: ReturnType<typeof nedenler> = { yorum: [], is: [] };
  for (const s of denetle(ham, h)) if (s.t !== 'son') out[s.t].push(s.neden);
  return out;
}

/**
 * Applies the rules to the model's lines. Null when no line could be read at all. Says nothing about whether the
 * answer is whole: `sor` asks `bitti` first.
 */
export function suz(ham: string, h: Parameters<typeof denetle>[1]): Omit<Cevap, 'tarih' | 'model'> | null {
  const l = [...denetle(ham, h)];
  if (!l.length) return null;
  const isler = l.filter((s) => s.t === 'is');
  const yorumlar = l.filter((s) => s.t === 'yorum');
  const is = isler.find((s) => !s.neden)?.metin ?? '';
  return {
    yorumlar: yorumlar.flatMap((s) => s.yorum ?? []).slice(0, EN_COK_YORUM),
    is,
    elenen: yorumlar.filter((s) => s.neden).length,
    ...(!is && isler.length ? { isElendi: true as const } : {}),
    ...([...yorumlar, ...isler].some((s) => s.neden === 'usul') ? { usul: true as const } : {}),
  };
}

/** Today on the student's calendar, as an ISO day; the UTC day is still yesterday until three at night here. */
export const bugun = (d = new Date()) => {
  const iki = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
};

/** The provider answered, but not in a form Kazu can read. */
export class OkunamadiHatasi extends Error {
  constructor() {
    super('kazu answer unreadable');
    this.name = 'OkunamadiHatasi';
  }
}

/** The fixed instruction for this request; the footnote rule goes along only when a footnote does. */
export const sistemi = (h: Pick<Hazir, 'gorev' | 'dal' | 'gonderilen'>): string =>
  sistemMetni(
    h.gorev,
    h.gonderilen.some((a) => dipnotIsaretli(a.metin)),
    h.dal,
  );

/**
 * Asks once and never again on its own: every attempt costs the student money. Throws ByokError for key and provider
 * problems and for an answer that was cut (`yarim_cevap`), OkunamadiHatasi for an unreadable one. A cut answer is
 * never returned, not even the comments that did arrive.
 */
export async function sor(
  h: Hazir,
  settings: ByokSettings,
  opt: {
    signal?: AbortSignal;
    fetch?: FetchLike;
    bugun?: string;
    /** Runs when the text leaves the device, whatever comes back; not when a check stops it here. */
    gonderildi?: () => void;
  } = {},
): Promise<Cevap> {
  const getir: FetchLike = opt.fetch ?? ((u, init) => fetch(u, init));
  let ham = '';
  const akis = streamByokText(
    {
      settings,
      system: sistemi(h),
      prompt: h.istem,
      maxOutputTokens: CIKTI_TOKEN,
      timeoutMs: SURE_MS,
      ...(opt.signal ? { signal: opt.signal } : {}),
    },
    {
      fetch: (u, init) => {
        if (!init.signal?.aborted) opt.gonderildi?.();
        return getir(u, init);
      },
    },
  );
  let tam = false;
  for await (const parca of akis) {
    ham += parca;
    // Nothing after the end line counts, so a model that keeps talking until the limit still gave a whole answer.
    tam = parca.includes('}') && bitti(ham);
    if (tam) break;
  }
  const s = suz(ham, h);
  if (!s) throw new OkunamadiHatasi();
  if (!tam) throw new ByokError('yarim_cevap');
  return { tarih: opt.bugun ?? bugun(), model: settings.model, ...s };
}

/** Every text in a stored journey or draft except Kazu's answers and the footnotes: what the student wrote. */
function yazilan(v: unknown): string {
  if (typeof v === 'string') return `${v}\n`;
  if (!v || typeof v !== 'object') return '';
  if (Array.isArray(v)) return v.map(yazilan).join('');
  const o = v as Record<string, unknown>;
  // Text nodes of one paragraph are pieces of one sentence.
  if (o.type === 'text') return typeof o.text === 'string' ? o.text : '';
  if (o.type === 'dipnot') return '';
  const ic = Object.entries(o).flatMap(([k, x]) => (k === 'yorumlar' ? [] : [yazilan(x)]));
  return `${ic.join('')}\n`;
}
/** Names of the fields on the page; a comment names its field with them. */
const etiketleri = (v: unknown): string[] =>
  !v || typeof v !== 'object'
    ? []
    : Object.entries(v).flatMap(([k, x]) =>
        typeof x === 'string' ? (k === 'etiket' || k === 'ad' ? [x] : []) : etiketleri(x),
      );
const ALAN_ADLARI = [
  ...etiketleri(tr.yol.asama),
  ...Object.values(tr.panel.iddia.soru),
  ...Object.values(tr.panel.rakip.soru),
  ...Object.values(tr.panel.vaka.turler),
  ...(['mevcut', 'oneri', 'fark', 'kabul', 'itiraz', 'cevap'] as const).map((k) => tr.panel.vaka[k]),
  tr.panel.rakip.cevap,
  ...Object.values(tr.sor.alan),
].join('\n');

/** Names that the student wrote are masked in what the model sees; here they stand open again. */
const adsiz = (metin: string, ogrenci: string) =>
  nameSpans(metin)
    .reverse()
    .reduce(
      (s, a) =>
        ogrenci.includes(s.slice(a.start, a.end)) ? `${s.slice(0, a.start)}[KİŞİ-1]${s.slice(a.end)}` : s,
      metin,
    );
/** The step an answer belongs to: `bolum2:Yöntem`, `rakip`, `konu`. */
const gorevi = (k: string): GorevId => {
  const g = k === 'rakip' ? 'vaka' : k.split(':')[0];
  return GOREV_ADLARI.find((x) => x === g) ?? 'bolum1';
};
/** The limit holds for what the model wrote; the name of a field put in for "A1" may make it longer. */
const sigar = (s: string, en: number) =>
  s.length <= 4 * en && s.replace(/"[^"]*"/gu, 'A1').length <= en + 100;

/** More section answers than any thesis has (some thirty headings, four rounds); a file may hold any number of them. */
export const EN_COK_BOLUM = 200;
const BOLUM = /^bolum[1-4](?::|$)/;
/** The stored answers that are read, and how many are left out: unknown steps, and all but the newest of the sections. */
function okunacak(v: unknown): { okunan: [string, Partial<Cevap>][]; atlanan: number } {
  const hepsi = Object.entries(v && typeof v === 'object' ? v : {}).filter(
    (e): e is [string, Partial<Cevap>] => Array.isArray((e[1] as Partial<Cevap> | null)?.yorumlar),
  );
  const gunu = (c: Partial<Cevap>) => (gunMu(c.tarih) ? c.tarih : '');
  const bolum = hepsi.filter(([k]) => BOLUM.test(k));
  const yeni = new Set(
    bolum.length > EN_COK_BOLUM
      ? bolum
          .slice()
          .sort(([, a], [, b]) => (gunu(a) < gunu(b) ? 1 : gunu(a) > gunu(b) ? -1 : 0))
          .slice(0, EN_COK_BOLUM)
          .map(([k]) => k)
      : bolum.map(([k]) => k),
  );
  const okunan = hepsi.filter(
    ([k]) => yeni.has(k) || k === 'rakip' || (!BOLUM.test(k) && GOREV_ADLARI.some((g) => g === k)),
  );
  return { okunan, atlanan: hepsi.length - okunan.length };
}
/** How many stored answers `cevaplariCoz` leaves out; the page says it, because the next save drops them. */
export const atlananCevap = (v: unknown): number => okunacak(v).atlanan;

/** The quotes of every stored comment, none longer than a comment may hold. */
const alintilari = (v: readonly [string, Partial<Cevap>][]): string[] =>
  v.flatMap(([, c]) =>
    Array.isArray(c.yorumlar)
      ? (c.yorumlar as (Partial<Yorum> | null)[])
          .slice(0, EN_COK_YORUM)
          .map((y) => y?.alinti)
          .filter((a): a is string => typeof a === 'string' && a.length <= 2 * EN_UZUN.alinti)
      : [],
  );

/**
 * Reads stored answers; anything malformed is left out instead of breaking the page. A stored answer may come from a
 * backup file that somebody else wrote, so it has to pass the limits and the rules that an answer of the model passes.
 * What is dropped here is counted like there, and so is said on the screen. `kaynak` is the journey or the draft the
 * answers were stored with. Once the student has changed the quoted place, a name or a number in the comment can no
 * longer be looked up; only that rule is then left out, and the screen says that the comment is about the old text.
 */
export function cevaplariCoz(v: unknown, kaynak?: unknown): Record<string, Cevap> {
  const { okunan } = okunacak(v);
  const out: Record<string, Cevap> = {};
  // One text for every answer, so that its derived forms are built once; a quote is the student's words as well.
  let metinler: { duzYazi: string; hepsi: string; yazdigi: string } | undefined;
  for (const [k, c] of okunan) {
    const yorumlar = (c.yorumlar as unknown[]).filter((y): y is Yorum => {
      const o = y as Partial<Yorum> | null;
      return (
        !!o &&
        typeof o.alan === 'string' &&
        typeof o.alinti === 'string' &&
        typeof o.metin === 'string' &&
        TURLER.some((t) => t === o.tur)
      );
    });
    let is = typeof c.is === 'string' ? c.is : '';
    let usul = c.usul === true;
    let kalan: Yorum[] = [];
    let isDustu = false;
    if (yorumlar.length || is) {
      if (!metinler) {
        const yazdigi = simgeli(yazilan(kaynak));
        const ek = [ALAN_ADLARI, ...okunan.map(([k]) => k), ...alintilari(okunan)].join('\n');
        metinler = { yazdigi, duzYazi: esle(yazdigi), hepsi: `${yazdigi}\n${simgeli(ek)}` };
      }
      const { duzYazi, hepsi: o, yazdigi } = metinler;
      const durur = (y: Yorum) => duzYazi.includes(esle(y.alinti));
      const gorev = gorevi(k);
      const gecer = (s: string, eski: boolean, alan?: string) => {
        const m = simgeli(s);
        // A quote and a step name come from the file too, so an address in them is nobody's.
        const yer = { gorev, adresler: yazdigi, ...(alan ? { alan } : {}) };
        const n = eski
          ? BAGLANTI.test(m)
            ? 'dis_bilgi'
            : (usulNedeni(m) ??
              (hazirMetin(m, o) ? 'hazir_metin' : onayHukmu(m) ? 'onay' : yazmaNedeni(m, o, yer)))
          : kuralNedeni(adsiz(m, o), o, yer);
        if (n === 'usul') usul = true;
        return !n;
      };
      const eskidi = !yorumlar.every(durur);
      kalan = yorumlar
        .slice(0, EN_COK_YORUM)
        .filter(
          (y) =>
            y.alinti.length <= 2 * EN_UZUN.alinti &&
            sigar(y.metin, EN_UZUN.metin) &&
            gecer(y.metin, !durur(y), y.alan),
        );
      if (is && !(sigar(is, EN_UZUN.is) && gecer(is, eskidi))) {
        is = '';
        isDustu = true;
      }
    }
    const elenen = typeof c.elenen === 'number' && c.elenen > 0 ? Math.min(Math.trunc(c.elenen), 99) : 0;
    out[k] = {
      tarih: gunMu(c.tarih) ? c.tarih : '',
      model: modelMi(c.model) ? c.model : '',
      is,
      elenen: elenen + yorumlar.length - kalan.length,
      ...(c.isElendi === true || isDustu ? { isElendi: true as const } : {}),
      ...(usul ? { usul: true as const } : {}),
      yorumlar: kalan,
    };
  }
  return out;
}
