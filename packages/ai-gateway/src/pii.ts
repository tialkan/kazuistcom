/**
 * Personal data scrubber (plan 8.5, structural recognisers of 6.4/1 and Ek E masks).
 * The mapping from label to original value lives only in the returned object (request memory).
 */

export interface NameSpan {
  start: number;
  end: number;
  /** Mask label when the span is no person, such as an address. */
  label?: string;
}

/**
 * Pluggable person name recogniser (NER). Implementations must not log the text. `parts` are all texts of the request,
 * cleaned like `text`, for a recogniser that looks for a name of one part in the others. Spans may overlap.
 */
export interface NameRecognizer {
  find(text: string, parts?: readonly string[]): Promise<NameSpan[]> | NameSpan[];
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
  /** `before` and `after` are the text around the match, on the same line only (see LINE_EDGE). */
  check?: (m: string, before: string, after: string) => boolean;
}

const B = '(?<![\\p{L}\\p{N}])';
const E = '(?![\\p{L}\\p{N}])';
/** At most one separator between digit groups (quality gate O-03); checksums guard false positives. */
const S = '(?:[ \\t.\\-]|\\r?\\n)?';

const words = (s: string): ReadonlySet<string> => new Set(s.split(' '));
const YEAR = '(?:19|20)\\d\\d';
const IS_YEAR = new RegExp(`^${YEAR}$`);
const STATUTE = 'TCK TMK TBK TTK CMK HMK IIK KMK VUK SMK KTK GVK KVK DMK KHK';
const STATUTES = words(STATUTE);
/** Chambers and boards that stand between a number and a year: "22 HD 2016/1234". */
const COURTS = words('HD CD MD VD ID HGK CGK BGK IBK DDK BAM BIM AYM');
/** Law reports whose volume and page look like a plate; the year in brackets has to be there too. */
const REPORTERS = words('MLR CLJ LQR HLR YLJ CLR ALR DLR WLR SCR');
const PLATE_WORD_BEFORE = /plaka\p{L}*\s*(?:no\p{L}*)?\s*[:(]?\s*$/iu;
const PLATE_WORD_AFTER = /^\s*(?:(?:no['’]?lu|numaralı|sayılı)\s+)?plaka/iu;
/** An article mark or a statute right before the number. Lower case "m." only: "M." is a person's initial. */
const ARTICLE_BEFORE = new RegExp(
  `(?:§|(?<!\\p{L})(?:m\\.|md\\.|[Mm]adde|[Aa]rt\\.|${STATUTE.replaceAll(' ', '|')}))\\s*$`,
  'u',
);
/** "BGE 81 II 129, 85 III 45; 79 IV 101": nothing but numbers and marks since the name of the report. */
const BGE_BEFORE = /(?<!\p{L})(?:BGE|ATF|DTF)(?!\p{L})[^\p{Ll}]*$/u;
const VOLUME_BEFORE = /(?<!\p{L})(?:C\.?|[Cc]ilt)\s*$/u;
const CASE_NUMBER_BEFORE = new RegExp(`(?<!\\d)${YEAR}/$`);
const COUNCIL_BEFORE = /(?<!\p{L})(?:Danıştay|Dan\.)\s*$/u;
const COURT_WORD = /yarg|danıştay|mahkeme|karar|tarihli/iu;
const DOI_BEFORE = /(?<!\d)10\.\d{4,9}\/\S*$/;
const YEAR_IN_BRACKETS_BEFORE = new RegExp(`[([]${YEAR}[)\\]]\\s*$`);
const YEAR_IN_BRACKETS_AFTER = new RegExp(`^\\s*[([]${YEAR}[)\\]]`);
/** The digits were the day of a date: "22 HD 15.06.2016". */
const REST_OF_DATE = /^[./-]\d{1,2}[./-]\d{2,4}(?!\d)/;
/** Old style "number/year". */
const OVER_YEAR = new RegExp(`^/${YEAR}(?!\\d)`);

/** Letters alone never prove a citation; each rule also asks for what stands around them. */
function isCitation(letters: string, digits: string, before: string, after: string): boolean {
  const year = IS_YEAR.test(digits);
  const day = digits.length === 2 && REST_OF_DATE.test(after);
  // "TCK 43 TCK 53", "m. 12 TMK 124", the margin number in "TBK 49 N 12". Three letters and four digits are not the
  // usual plate, so a statute and its year ("12 TCK 1926") stand without an article mark.
  if ((STATUTES.has(letters) || letters === 'N') && ARTICLE_BEFORE.test(before)) return true;
  if (STATUTES.has(letters) && year) return true;
  if (/^[IVX]{1,4}$/.test(letters) && BGE_BEFORE.test(before)) return true;
  // Cilt 12 S 34
  if (letters === 'S' && (year || digits.length < 4) && VOLUME_BEFORE.test(before)) return true;
  // E 2020/12 K 2021/34 T 10.02.2021
  if (/^[EKT]$/.test(letters) && (year || day) && CASE_NUMBER_BEFORE.test(before)) return true;
  if (letters === 'D' && year && COUNCIL_BEFORE.test(before)) return true;
  if (COURTS.has(letters)) {
    if (day || OVER_YEAR.test(after)) return true;
    if (
      year &&
      (/^\/\d/.test(after) || COURT_WORD.test(before.slice(-24)) || COURT_WORD.test(after.slice(0, 24)))
    )
      return true;
  }
  if (REPORTERS.has(letters) && (YEAR_IN_BRACKETS_BEFORE.test(before) || YEAR_IN_BRACKETS_AFTER.test(after)))
    return true;
  return DOI_BEFORE.test(before);
}

/**
 * Plates and citations share one shape ("22 HD 2016/1234", "BGE 79 II 123"). Only a citation proven by its
 * surroundings lifts the mask, and the word "plaka" next to the match always keeps it: a wrong mask costs a comment,
 * a missed plate is personal data that left the device.
 */
function isPlate(m: string, before: string, after: string): boolean {
  if (PLATE_WORD_BEFORE.test(before) || PLATE_WORD_AFTER.test(after)) return true;
  const [, letters = '', digits = ''] = /([A-Z]+) ?(\d+)$/.exec(m) ?? [];
  return !isCitation(letters, digits, before, after);
}

/** The digits go on: a decimal, a fraction, a page range or the next cell of a table row. */
const NUMBER_BEFORE = /\d[ .,/-]?$|\/$/;
const NUMBER_AFTER = /^(?:[ .,/-]?\d|\s*%)/;
const THOUSANDS = /^\d{1,3}(?:([ .])\d{3})(?:\1\d{3})*$/;
const PHONE_WORD_BEFORE =
  /(?<!\p{L})(?:tel|telefon\p{L}{0,8}|gsm|cep|faks|santral|whatsapp)(?:\s+no\p{L}{0,8})?\s*[.:]?\s*$/iu;

/** "+49 151 23456789", "0049 ...". A plus sign also stands before a growth figure ("+12 345 678 kişi"). */
function isForeignPhone(m: string, before: string, after: string): boolean {
  if (DOI_BEFORE.test(before) || NUMBER_BEFORE.test(before) || /^[.,/]?\d/.test(after)) return false;
  const rest = m.replace(/^(?:\+|00)[ .-]?/, '');
  const digits = rest.replace(/\D/g, '').length;
  if (THOUSANDS.test(rest) && (digits < 10 || rest.endsWith('000'))) return false;
  return m.startsWith('+') || digits >= 10;
}

/** Without the zero nothing but its shape marks a number, so it has to stand alone, not in a row of numbers. */
const standsAlone = (_m: string, before: string, after: string): boolean =>
  !DOI_BEFORE.test(before) && !NUMBER_BEFORE.test(before) && !NUMBER_AFTER.test(after);

// Order matters: longer and checksummed identifiers first.
const RULES: Rule[] = [
  {
    kind: 'email',
    label: 'E-POSTA',
    numbered: true,
    // A run of name characters is tried once, from its start: a line of dots would otherwise be read again from each dot.
    re: /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}(?![\p{L}\p{N}])/gu,
  },
  {
    // First of the numbers: the rest of a foreign one may look like an identity or a Turkish phone number.
    kind: 'telefon',
    label: 'TELEFON',
    numbered: true,
    re: new RegExp(`${B}(?:\\+|00)[ .-]?[1-9](?:(?: ?\\(|\\)[ .-]?|[ .-])?\\d){6,14}${E}`, 'gu'),
    check: isForeignPhone,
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
    kind: 'telefon',
    label: 'TELEFON',
    numbered: true,
    // 312 444 55 66 and (312) 444 55 66: one kind of separator, and never a tab, which parts the cells of a table.
    re: new RegExp(
      `${B}(?:[2-4]\\d{2}|\\([2-4]\\d{2}\\))(?:${[' ', '\\.', '-'].map((a) => `${a}\\d{3}${a}\\d{2}${a}\\d{2}`).join('|')})${E}`,
      'gu',
    ),
    check: standsAlone,
  },
  {
    kind: 'telefon',
    label: 'TELEFON',
    numbered: true,
    // Three and four digits at the end, or no separator at all, say "phone" only with a bracket or the word.
    re: new RegExp(`${B}(?:[2-5]\\d{2}|\\([2-5]\\d{2}\\))[ .-]?\\d{3}[ .-]?\\d{2}[ .-]?\\d{2}${E}`, 'gu'),
    check: (m, before, after) =>
      standsAlone(m, before, after) && (m.startsWith('(') || PHONE_WORD_BEFORE.test(before)),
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

const PART_SEP = '\u0000\u0001';
/** How much text around a match a check may look at. */
const AROUND = 80;
/**
 * A check never looks past its line or part. Otherwise a passage's mask would depend on its neighbour (verify rebuilds
 * the passages without the question, scrubSourced), and the last check before sending, which sees the parts with tags
 * between them, could disagree with the first one.
 */
const LINE_EDGE = new RegExp(`[\\r\\n${PART_SEP}]`);

/** What stands around the match, on its own line. */
const surroundings = (all: string, at: number, end: number): [string, string] => [
  all
    .slice(Math.max(0, at - AROUND), at)
    .split(LINE_EDGE)
    .at(-1) ?? '',
  all.slice(end, end + AROUND).split(LINE_EDGE)[0] ?? '',
];

/** Runs a rule's check on a match with what stands around it. */
const holds = (rule: Rule, m: string, at: number, all: string): boolean =>
  !rule.check || rule.check(m, ...surroundings(all, at, at + m.length));

/**
 * Overlapping spans as one, in reading order: when two recognisers, or the student's own choice, cut the same words
 * differently, leaving either out would send its rest. The longest one names the label. A structural identifier that a
 * name reaches into goes along, since masking a piece of an e-mail address would hide the address from its own rule.
 */
function mergeSpans(text: string, names: readonly NameSpan[]): NameSpan[] {
  if (!names.length) return [];
  const all = names.map((s) => ({ ...s, name: true }));
  for (const rule of RULES)
    for (const m of text.matchAll(rule.re))
      if (holds(rule, m[0], m.index, text))
        all.push({ start: m.index, end: m.index + m[0].length, label: rule.label, name: false });
  all.sort((a, b) => a.start - b.start || b.end - a.end);
  const out: { span: NameSpan; longest: number; name: boolean }[] = [];
  for (const { name, ...s } of all) {
    const last = out.at(-1);
    if (!last || s.start >= last.span.end) {
      out.push({ span: s, longest: s.end - s.start, name });
      continue;
    }
    const { start } = last.span;
    const end = Math.max(last.span.end, s.end);
    if (s.end - s.start > last.longest) {
      last.longest = s.end - s.start;
      last.span = { ...s, start, end };
    } else last.span = { ...last.span, end };
    last.name ||= name;
  }
  // An identifier that no name touches waits for its rule.
  return out.filter((x) => x.name).map((x) => x.span);
}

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
    const found = (await ner.find(out, [out])).filter(
      (s) => s.start >= 0 && s.end <= out.length && s.end > s.start,
    );
    let masked = '';
    let at = 0;
    for (const s of mergeSpans(out, found)) {
      const [label, kind] = s.label ? [s.label, 'diger'] : ['KİŞİ', 'kisi'];
      masked += out.slice(at, s.start) + labelFor(label, kind, out.slice(s.start, s.end));
      at = s.end;
    }
    out = masked + out.slice(at);
  }
  for (const rule of RULES) {
    out = out.replace(rule.re, (m: string, at: number, all: string) => {
      return holds(rule, m, at, all) ? labelFor(rule.label, rule.kind, m) : m;
    });
  }
  return { text: out, mapping, counts };
}

/** C0 controls except tab and line breaks, and DEL: meaningless in legal text, removed before scrubbing. */
// eslint-disable-next-line no-control-regex -- the point is to match control characters
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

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
  if (!parts.length) return { parts: [], mapping: new Map(), counts: {} };
  const clean = parts.map((p) => stripInvisible(p).replace(CONTROL, ''));
  let perPart: NameRecognizer | undefined;
  if (ner) {
    const spans: NameSpan[] = [];
    let offset = 0;
    for (const p of clean) {
      for (const s of await ner.find(p, clean))
        if (s.start >= 0 && s.end <= p.length && s.end > s.start)
          spans.push({ ...s, start: s.start + offset, end: s.end + offset });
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

const PERSON_NUMBER_BEFORE =
  /(?<!\p{L})(?:öğrenci|okul|hasta|protokol|sicil|pasaport)\p{L}{0,8}\s+(?:(?:protokol|sicil|kayıt|dosya)\s+)?(?:no|numara)\p{L}{0,8}\s*[:=]?\s*$/iu;
const BOOK_NUMBER_BEFORE = /IS[BS]N(?:-?1[03])?\s*:?\s*$/iu;
const COMPACT_DATE = /^(?:19|20)\d\d(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])$/;
const UNIT_AFTER = /^\s*(?:TL|₺|lira|avro|euro|dolar|USD|EUR|kişi|adet|ton|hektar)/iu;

/** "2018-4471-23": a student number written in groups. With the word before it any mark and any grouping will do. */
const GROUPED = /(?<![\p{L}\p{N}./-])\d{2,8}(?:[-./ ]\d{2,8}){1,3}(?![\p{L}\p{N}]|[./-]\d)/gu;
const THREE_GROUPS = /^\d+-\d+-\d+(?:-\d+)?$/;
const DATE = /^(?:\d{4}([-./ ])\d{2}\1\d{2}|\d{2}([-./ ])\d{2}\2\d{4})$/;
const YEARS = new RegExp(`^${YEAR}(?:-${YEAR})+$`);
const BOOK_NUMBER = /^97[89]-/;
const ORCID = /^\d{4}-\d{4}-\d{4}-\d{4}$/;

/**
 * Numbers in an already masked text that may point to a person, such as a student number, each once. They have no
 * checksum and no fixed length, so masking them would eat data; the student is told and decides. Citations, book
 * numbers, addresses, decimals, dates and amounts are left out.
 */
export function longNumbers(text: string): string[] {
  const found = new Set<string>();
  for (const { 0: m, index } of text.matchAll(/(?<![\p{L}\p{N}])\d{5,12}(?![\p{L}\p{N}])/gu)) {
    const [before, after] = surroundings(text, index, index + m.length);
    // The `i` flag does not pair İ with i, and the Turkish rule would break ISBN, so only the Turkish words get it.
    if (PERSON_NUMBER_BEFORE.test(before.toLocaleLowerCase('tr-TR'))) found.add(m);
    else if (
      m.length >= 8 &&
      !/\/\S*$|\d[.,-]$/.test(before) &&
      !/^[/.,-]\d/.test(after) &&
      !BOOK_NUMBER_BEFORE.test(before) &&
      !UNIT_AFTER.test(after.toLocaleLowerCase('tr-TR')) &&
      !COMPACT_DATE.test(m)
    )
      found.add(m);
  }
  for (const { 0: m, index } of text.matchAll(GROUPED)) {
    const digits = m.replace(/\D/g, '').length;
    if (digits < 5 || digits > 14 || DATE.test(m) || YEARS.test(m)) continue;
    const [before, after] = surroundings(text, index, index + m.length);
    if (PERSON_NUMBER_BEFORE.test(before.toLocaleLowerCase('tr-TR'))) found.add(m);
    else if (
      THREE_GROUPS.test(m) &&
      digits >= 8 &&
      !ORCID.test(m) &&
      !BOOK_NUMBER.test(m) &&
      !BOOK_NUMBER_BEFORE.test(before) &&
      !DOI_BEFORE.test(before) &&
      !UNIT_AFTER.test(after.toLocaleLowerCase('tr-TR'))
    )
      found.add(m);
  }
  return [...found];
}
