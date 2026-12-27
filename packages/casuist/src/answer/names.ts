/**
 * Person name detection for the line validator (Ek D.2/d, FR-21). The server can plug in the NER service; the
 * built in detector is a conservative rule set that also runs in the browser: honorifics followed by a
 * capitalised word, and a common Turkish given name followed by a capitalised surname. Mask labels such as
 * [KİŞİ-1] or [Davacı] are never names.
 */
export interface NameDetector {
  find(text: string): string[] | Promise<string[]>;
}

const UPPER = 'A-ZÇĞİÖŞÜ';
const LOWER = 'a-zçğıöşüâîû';
const CAP = `[${UPPER}][${LOWER}]+|[${UPPER}]{2,}`;

/** Between the parts of one name: never a line break, or the heading on the next line would become a surname. */
const GAP = '[ \\t\\u00a0]+';
/** "Prof. Dr.", "Dr. Öğr. Üyesi": academic titles come in chains, and the name stands after the last one. */
const TITLE =
  'Av\\.|Avukat|Dr\\.|DR\\.|Prof\\.|PROF\\.|Doç\\.|DOÇ\\.|Yrd\\.|Arş\\.|Gör\\.|Öğr\\.|Uzm\\.|Op\\.|Üyesi|Sayın|Bay|Bayan|Hâkim|Hakim|Savcı|Bilirkişi|Mr\\.|Mrs\\.|Ms\\.';
/** "Öğr. sayısı" and "Kurul Üyesi" are no person: these three only stand inside a chain. */
const FIRST_TITLE = TITLE.replace('|Üyesi', '')
  .replace('|Gör\\.', '')
  .replace('Öğr\\.', 'Öğr\\.(?=\\s*(?:Gör\\.|Üyesi))');
const HONORIFIC = new RegExp(
  `(?<![\\p{L}])(?:${FIRST_TITLE})(?:\\s*(?:${TITLE})){0,5}\\s+(?:[${UPPER}]\\.\\s*){0,2}(?!(?:${TITLE}))(?:${CAP})(?:\\s+(?:${CAP})(?:${GAP}(?:${CAP}))?)?`,
  'gu',
);

/** Common Turkish given names (curated, not exhaustive; words that are also common nouns left out). A capitalised
 * surname must follow for a match; a second capitalised word goes along, since "Fatma Nur" still lacks its surname. */
const GIVEN = [
  'Ahmet',
  'Mehmet',
  'Mustafa',
  'Ali',
  'Hüseyin',
  'Hasan',
  'İbrahim',
  'İsmail',
  'Osman',
  'Yusuf',
  'Murat',
  'Ömer',
  'Ramazan',
  'Halil',
  'Süleyman',
  'Abdullah',
  'Mahmut',
  'Salih',
  'Kemal',
  'Recep',
  'Fatih',
  'Emre',
  'Burak',
  'Cem',
  'Eymen',
  'Efe',
  'Berat',
  'Yiğit',
  'Arda',
  'Tarık',
  'Serkan',
  'Hakan',
  'Volkan',
  'Orhan',
  'Erkan',
  'Gökhan',
  'Tolga',
  'Onur',
  'Uğur',
  'Kadir',
  'Selim',
  'Sinan',
  'Levent',
  'Bülent',
  'Cengiz',
  'Fatma',
  'Ayşe',
  'Emine',
  'Hatice',
  'Zeynep',
  'Elif',
  'Meryem',
  'Şerife',
  'Zehra',
  'Hanife',
  'Merve',
  'Esra',
  'Özlem',
  'Yasemin',
  'Hülya',
  'Leyla',
  'Derya',
  'Ebru',
  'Seda',
  'Sibel',
  'Aylin',
  'Burcu',
  'Büşra',
  'Ecrin',
  'Defne',
  'Asel',
  'Selin',
  'Gamze',
  'Tuğba',
  'Canan',
  'Nihan',
  'Songül',
  'Filiz',
];
const GIVEN_FORMS = [...GIVEN, ...GIVEN.map((g) => g.toLocaleUpperCase('tr-TR'))].join('|');
const GIVEN_NAME = new RegExp(
  `(?<![\\p{L}])(?:${GIVEN_FORMS})\\s+(?:${CAP})(?![\\p{L}])(?:${GAP}(?:${CAP})(?![\\p{L}]))?`,
  'gu',
);

/** Words that legitimately follow a given name in legal text (street, company, foundation names are masked). */
const NOT_SURNAME = /^(?:kanunu|kanun|mahkemesi|dairesi|kurulu|bey|hanım|efendi)$/u;

/** Capitalised words that follow a whole name and are none: a place, a court, the state, or a word at a new start. */
const AFTER_NAME = new RegExp(
  `${GAP}(?:Türkiye|Ankara|İstanbul|İzmir|Bursa|Antalya|Konya|Adana|Almanya|Avrupa|Fransa|İngiltere|Amerika|Yargıtay|Danıştay|Anayasa|Üniversite\\p{L}*|Enstitü\\p{L}*|Fakülte\\p{L}*|Lise\\p{L}*|Kanun\\p{L}*|Mahkeme\\p{L}*|Vakfı|Caddesi|Sokak|Mahallesi|Hanım|Bey|Hoca)$`,
  'u',
);
const IS_TITLE = new RegExp(`^(?:${TITLE}|\\p{L}+\\.)$`, 'u');
/** The match without such a word, if a given name and a surname stand before it. */
const nameEnd = (m: string): string =>
  m.split(/\s+/).filter((w) => !IS_TITLE.test(w)).length > 2 ? m.replace(AFTER_NAME, '') : m;

/**
 * Character spans of likely person names. Square brackets give no exemption: a mask label holds a role word, not a
 * name, so no label matches, while "[Ahmet Yılmaz]" is still a name.
 */
export function nameSpans(text: string): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  for (const m of text.matchAll(HONORIFIC))
    out.push({ start: m.index ?? 0, end: (m.index ?? 0) + nameEnd(m[0]).length });
  for (const m of text.matchAll(GIVEN_NAME)) {
    const surname = m[0].split(/\s+/)[1] ?? '';
    if (NOT_SURNAME.test(surname.toLocaleLowerCase('tr-TR'))) continue;
    const start = m.index ?? 0;
    const end = start + nameEnd(m[0]).length;
    if (!out.some((s) => start < s.end && end > s.start)) out.push({ start, end });
  }
  return out.sort((a, b) => a.start - b.start);
}

export const heuristicNames: NameDetector = {
  find(text: string): string[] {
    return [...new Set(nameSpans(text).map((s) => text.slice(s.start, s.end)))];
  },
};
