/**
 * Personal data scrubber (plan 8.5, structural recognisers of 6.4/1 and Ek E masks).
 * The mapping from label to original value lives only in the returned object (request memory).
 */

export interface NameSpan {
  start: number;
  end: number;
}

/** Pluggable person name recogniser (NER). Implementations must not log the text. */
export interface NameRecognizer {
  find(text: string): Promise<NameSpan[]> | NameSpan[];
}

export interface ScrubResult {
  text: string;
  /** Label to original value; keep in request memory only, never persist or log. */
  mapping: Map<string, string>;
  counts: Record<string, number>;
}

/** Separators people type inside numbers: whitespace (incl. line breaks), dot, dash. */
const stripSeparators = (s: string): string => s.replace(/[\s.-]/g, '');

export function isValidTckn(raw: string): boolean {
  const s = stripSeparators(raw);
  if (!/^[1-9]\d{10}$/.test(s)) return false;
  const d = [...s].map(Number) as number[];
  const at = (i: number): number => d[i] ?? 0;
  const odd = at(0) + at(2) + at(4) + at(6) + at(8);
  const even = at(1) + at(3) + at(5) + at(7);
  const d10 = (((odd * 7 - even) % 10) + 10) % 10;
  if (d10 !== at(9)) return false;
  const sum = d.slice(0, 10).reduce((a, b) => a + b, 0);
  return sum % 10 === at(10);
}

export function isValidIban(raw: string): boolean {
  const s = stripSeparators(raw).toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
  if (s.startsWith('TR') && s.length !== 26) return false;
  const moved = s.slice(4) + s.slice(0, 4);
  let rem = 0;
  for (const ch of moved) {
    const v = /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55);
    for (const c of v) rem = (rem * 10 + Number(c)) % 97;
  }
  return rem === 1;
}

export function isValidLuhn(raw: string): boolean {
  const s = stripSeparators(raw);
  if (!/^\d{13,19}$/.test(s)) return false;
  let sum = 0;
  let dbl = false;
  for (let i = s.length - 1; i >= 0; i--) {
    let n = Number(s[i]);
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

/**
 * Characters nobody sees but the model reads: zero width and direction marks (U+200B to U+200F, U+202A to U+202E),
 * joiners and isolates (U+2060 to U+2069), the byte order mark (U+FEFF) and the tag block (U+E0000 to U+E007F), which
 * can carry a whole hidden instruction. The soft hyphen (U+00AD) comes with text copied from a PDF. They also split a
 * number or a name so that no recogniser sees it, hence they go before masking.
 */
const INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u{E0000}-\u{E007F}]/gu;

export function stripInvisible(text: string): string {
  return text.replace(INVISIBLE, '');
}

interface Rule {
  kind: string;
  label: string;
  numbered: boolean;
  re: RegExp;
  /** `before` and `after` are the text right around the match. */
  check?: (m: string, before: string, after: string) => boolean;
}

const B = '(?<![\\p{L}\\p{N}])';
const E = '(?![\\p{L}\\p{N}])';
/** At most one separator between digit groups (quality gate O-03); checksums guard false positives. */
const S = '(?:[ \\t.\\-]|\\r?\\n)?';

/** Turkish statutes students write without a dot between two article numbers: "m. 12 TMK 124". */
const STATUTES = new Set('TCK TMK TBK TTK CMK HMK IIK KMK VUK SMK KTK GVK KVK DMK KHK'.split(' '));
/** Court bodies and the letters of a case number (Esas, Karar, Tarih, Sayı, Cilt); they stand next to a year. */
const COURT_MARKS = new Set('HD CD MD VD ID HGK CGK BGK IBK DDK BAM BIM AYM E K T S C D'.split(' '));
const YEAR = '(?:19|20)\\d\\d';
const PLATE_WORD_BEFORE = /plaka\p{L}*\s*(?:no\p{L}*)?\s*[:(]?\s*$/iu;
const PLATE_WORD_AFTER = /^\s*(?:(?:no['’]?lu|numaralı|sayılı)\s+)?plaka/iu;
/** Article, volume or page mark, a reporter, the year of a law report, a case number or a DOI that ended just before. */
const CITED_BEFORE = new RegExp(
  `(?:§|(?<!\\p{L})(?:m|md|madde|art|c|cilt|vol|bd|s|bge|atf|dtf)\\.?|[([]${YEAR}[)\\]])\\s*$|${YEAR}/$|10\\.\\d{4,9}/\\S*$`,
  'iu',
);
/** An old style "number/year" goes on, or the year of a law report follows in brackets. */
const CITED_AFTER = new RegExp(`^(?:/${YEAR}(?!\\d)|\\s*[([]${YEAR}[)\\]])`, 'u');
/** The two digits were the day of a date: "22 HD 15.06.2016". */
const REST_OF_DATE = /^[./-]\d{1,2}[./-]\d{2,4}(?!\d)/;

/**
 * Plates and citations share one shape ("22 HD 2016/1234", "12 TCK 1926", "BGE 79 II 123"). Only evidence of a
 * citation lifts the mask, and the word "plaka" next to the match always keeps it: a wrong mask costs a comment, a
 * missed plate is personal data that left the device. A law report without its year ("34 MLR 123") stays masked.
 */
function isPlate(m: string, before: string, after: string): boolean {
  if (PLATE_WORD_BEFORE.test(before) || PLATE_WORD_AFTER.test(after)) return true;
  const [, letters = '', digits = ''] = /([A-Z]+) ?(\d+)$/.exec(m) ?? [];
  const year = /^(?:19|20)\d\d$/.test(digits);
  if (STATUTES.has(letters) || /^[IVX]{2,3}$/.test(letters)) return false;
  // "N" is the margin number of a commentary: "TBK 49 N 12".
  if (letters === 'N' && digits.length < 4) return false;
  if (year && (COURT_MARKS.has(letters) || /^\/\d/.test(after))) return false;
  if (digits.length === 2 && REST_OF_DATE.test(after)) return false;
  return !CITED_BEFORE.test(before) && !CITED_AFTER.test(after);
}

// Order matters: longer and checksummed identifiers first.
const RULES: Rule[] = [
  {
    kind: 'email',
    label: 'E-POSTA',
    numbered: true,
    re: new RegExp(`${B}[\\p{L}\\p{N}._%+-]+@[\\p{L}\\p{N}.-]+\\.[\\p{L}]{2,}${E}`, 'gu'),
  },
  {
    kind: 'iban',
    label: 'IBAN',
    numbered: true,
    re: new RegExp(`${B}[A-Za-z]{2}\\d{2}(?:${S}[A-Za-z0-9]{4}){3,7}(?:${S}[A-Za-z0-9]{1,4})?${E}`, 'gu'),
    check: isValidIban,
  },
  {
    kind: 'kart',
    label: 'KART',
    numbered: true,
    re: new RegExp(`${B}\\d{4}(?:${S}\\d{4}){2}${S}\\d{1,7}${E}`, 'gu'),
    check: isValidLuhn,
  },
  {
    kind: 'tckn',
    label: 'KİMLİK NO',
    numbered: true,
    re: new RegExp(`${B}[1-9](?:${S}\\d){10}${E}`, 'gu'),
    check: isValidTckn,
  },
  {
    kind: 'telefon',
    label: 'TELEFON',
    numbered: true,
    re: new RegExp(`${B}(?:\\+90${S}|0${S})?\\(?5\\d{2}\\)?${S}\\d{3}${S}\\d{2}${S}\\d{2}${E}`, 'gu'),
  },
  {
    kind: 'telefon',
    label: 'TELEFON',
    numbered: true,
    re: new RegExp(`${B}(?:\\+90${S}|0${S})\\(?[2-4]\\d{2}\\)?${S}\\d{3}${S}\\d{2}${S}\\d{2}${E}`, 'gu'),
  },
  {
    kind: 'plaka',
    label: 'PLAKA',
    numbered: true,
    // Turkish plate: province 01..81, 1..3 letters, 2..4 digits.
    re: new RegExp(`${B}(?:0[1-9]|[1-7]\\d|8[01]) ?[A-Z]{1,3} ?\\d{2,4}${E}`, 'gu'),
    check: isPlate,
  },
];

/** How much text around a match a check may look at. */
const AROUND = 24;

/**
 * Drops invisible characters, then masks structural identifiers and person names. Repeated values reuse the same label, so
 * [KİŞİ-1] always means the same person within one request.
 */
export async function scrub(text: string, ner?: NameRecognizer): Promise<ScrubResult> {
  const mapping = new Map<string, string>();
  const reverse = new Map<string, string>();
  const counters: Record<string, number> = {};
  const counts: Record<string, number> = {};
  const labelFor = (label: string, kind: string, value: string): string => {
    const key = `${label}\u0000${value}`;
    const existing = reverse.get(key);
    counts[kind] = (counts[kind] ?? 0) + 1;
    if (existing) return existing;
    const n = (counters[label] = (counters[label] ?? 0) + 1);
    const tag = `[${label}-${n}]`;
    mapping.set(tag, value);
    reverse.set(key, tag);
    return tag;
  };

  let out = stripInvisible(text);
  if (ner) {
    const spans = [...(await ner.find(out))]
      .filter((s) => s.start >= 0 && s.end <= out.length && s.end > s.start)
      .sort((a, b) => b.start - a.start);
    // Assign numbers in reading order, replace from the end.
    const ordered = [...spans].sort((a, b) => a.start - b.start);
    const tags = new Map<NameSpan, string>();
    for (const s of ordered) tags.set(s, labelFor('KİŞİ', 'kisi', out.slice(s.start, s.end)));
    let last = Number.POSITIVE_INFINITY;
    for (const s of spans) {
      if (s.end > last) continue;
      out = out.slice(0, s.start) + (tags.get(s) ?? '') + out.slice(s.end);
      last = s.start;
    }
  }
  for (const rule of RULES) {
    out = out.replace(rule.re, (m: string, at: number, all: string) => {
      const end = at + m.length;
      if (rule.check && !rule.check(m, all.slice(Math.max(0, at - AROUND), at), all.slice(end, end + AROUND)))
        return m;
      return labelFor(rule.label, rule.kind, m);
    });
  }
  return { text: out, mapping, counts };
}

/** C0 controls except tab and line breaks, and DEL: meaningless in legal text, removed before scrubbing. */
// eslint-disable-next-line no-control-regex -- the point is to match control characters
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const PART_SEP = '\u0000\u0001';

export interface ScrubPartsResult {
  parts: string[];
  /** Label to original value; keep in request memory only, never persist or log. */
  mapping: Map<string, string>;
  counts: Record<string, number>;
}

/**
 * Scrubs several texts (question and passages) with one label space, so [KİŞİ-1] means the same person in all
 * of them. Control and invisible characters are stripped first, so a question that contains the internal separator can no
 * longer shift the passages (review.md P8.5). Names are recognised per part, never across a boundary.
 */
export async function scrubParts(parts: readonly string[], ner?: NameRecognizer): Promise<ScrubPartsResult> {
  const clean = parts.map((p) => stripInvisible(p).replace(CONTROL, ''));
  let perPart: NameRecognizer | undefined;
  if (ner) {
    const spans: NameSpan[] = [];
    let offset = 0;
    for (const p of clean) {
      for (const s of await ner.find(p))
        if (s.start >= 0 && s.end <= p.length && s.end > s.start)
          spans.push({ start: s.start + offset, end: s.end + offset });
      offset += p.length + PART_SEP.length;
    }
    perPart = { find: () => spans };
  }
  const r = await scrub(clean.join(PART_SEP), perPart);
  const out = r.text.split(PART_SEP);
  if (out.length !== parts.length) {
    r.mapping.clear();
    throw new Error('scrub changed part boundaries');
  }
  return { parts: out, mapping: r.mapping, counts: r.counts };
}

export interface ScrubSourcedResult {
  question: string;
  passages: string[];
  /** Label to original value; keep in request memory only, never persist or log. */
  mapping: Map<string, string>;
  counts: Record<string, number>;
}

/**
 * Sourced summary scrub (plan 8.5): question and passages in one label space, passages first. Labels are numbered
 * in reading order, so a passage's masked text depends on the passages alone and never on the question. That lets
 * POST /v1/answers/verify rebuild exactly what the model saw from the store, without keeping the question.
 */
export async function scrubSourced(
  question: string,
  passages: readonly string[],
  ner?: NameRecognizer,
): Promise<ScrubSourcedResult> {
  const r = await scrubParts([...passages, question], ner);
  return {
    question: r.parts[passages.length] ?? '',
    passages: r.parts.slice(0, passages.length),
    mapping: r.mapping,
    counts: r.counts,
  };
}

/** Puts original values back into model output, for display to the same user only. */
export function restore(text: string, mapping: ReadonlyMap<string, string>): string {
  return text.replace(/\[[^\]\n]{1,24}-\d+\]/gu, (tag) => mapping.get(tag) ?? tag);
}
