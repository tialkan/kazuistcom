/**
 * Reads the /kazu draft for the Kazu panel: the outline, words per section, open "support to be added" notes
 * and the automatic part of the pre-submission check (docs/kazu/danismanlik-ilkeleri.md, interaction 6).
 * Pure functions over the editor's ProseMirror JSON, so they run in tests without a browser.
 */

import type { BeyanBilgisi } from './beyan.ts';
import type { Disiplin } from './disiplin.ts';
import type { Cevap } from './yorum.ts';

export interface PmDugum {
  type: string;
  attrs?: Record<string, unknown>;
  content?: PmDugum[];
  text?: string;
  marks?: { type: string }[];
}

export interface Bolum {
  baslik: string;
  /** The heading as it is sent to Kazu, only when raised or lowered figures make it differ. */
  giden?: string;
  seviye: number;
  kelime: number;
  /** Words including the deeper sections below it: a heading followed only by sub-headings is not empty. */
  toplam: number;
  not: number;
}

export interface KaynakNotu {
  eser: string;
  yer: string;
  iddia: string;
  tur: 'asil' | 'ikincil';
}

export interface Vaka {
  tur: string;
  mevcut: string;
  oneri: string;
  fark: string;
  kabul: string;
}

export interface Calisma {
  iddia: { sorun: string; cevap: string; yakin: string; katki: string };
  kaynaklar: KaynakNotu[];
  vakalar: Vaka[];
  itiraz: string;
  cevap: string;
  tur: number;
  isaret: Record<string, boolean>;
  /** Kazu's last answer per step or section; absent in drafts saved before ADR-0041. */
  yorumlar?: Record<string, Cevap>;
  /** What the student added to the AI use declaration; absent until something is written. */
  beyan?: Partial<BeyanBilgisi>;
  /** Field of study; absent until chosen, also in every older draft. */
  disiplin?: Disiplin;
  /** The rival explanation, which stands in for the cases outside law; absent until something is written. */
  rakip?: Partial<Record<RakipSorusu, string>>;
}

export const RAKIP_SORULARI = ['aciklama', 'ayiran', 'saglamlik', 'sonuc'] as const;
export type RakipSorusu = (typeof RAKIP_SORULARI)[number];

export const BOS_CALISMA: Calisma = {
  iddia: { sorun: '', cevap: '', yakin: '', katki: '' },
  kaynaklar: [],
  vakalar: [],
  itiraz: '',
  cevap: '',
  tur: 1,
  isaret: {},
};

/** Nothing was typed in the panel yet; a field that was only chosen is no work to lose. */
export const calismaBos = (c: Calisma): boolean =>
  !Object.values(c.iddia).some((v) => v.trim()) &&
  !c.kaynaklar.length &&
  !c.vakalar.length &&
  !c.itiraz.trim() &&
  !c.cevap.trim() &&
  !Object.values(c.rakip ?? {}).some((v) => v?.trim()) &&
  !Object.keys(c.beyan ?? {}).length;

/** Notes the writer leaves for later ("buraya dayanak eklenecek", "kaynak aranacak"), matched loosely. */
const NOT = /dayanak eklenecek|kaynak aranacak|\[\[[^\]]*\]\]/giu;

/** Marks split a word into several text nodes, so the parts of one line are joined without a space. */
const satir = new Set(['paragraph', 'heading', 'codeBlock']);
const metin = (d: PmDugum, simgeli = false): string => {
  if (d.type === 'text') return d.text ?? '';
  if (d.type === 'hardBreak') return ' ';
  // Footnotes are read apart: their words are not the section's, and a heading is named without them.
  if (d.type === DIPNOT) return '';
  const cocuklar = d.content ?? [];
  return (simgeli && satir.has(d.type) ? simgeyle(cocuklar) : cocuklar.map((c) => metin(c, simgeli))).join(
    satir.has(d.type) ? '' : ' ',
  );
};

const simge = (d: PmDugum | undefined): '^' | '_' | '' =>
  d?.marks?.some((m) => m.type === 'superscript')
    ? '^'
    : d?.marks?.some((m) => m.type === 'subscript')
      ? '_'
      : '';

/**
 * The parts of a line with each raised run behind "^" and each lowered one behind "_", in brackets when it is more than
 * one word or number. Plain text has no other way to keep "10⁶" from being read as "106". Only for the text Kazu gets:
 * words are counted, and headings are named on the screen, without the signs.
 */
function simgeyle(cocuklar: PmDugum[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < cocuklar.length;) {
    const isaret = simge(cocuklar[i]);
    if (!isaret) {
      out.push(metin(cocuklar[i++] as PmDugum, true));
      continue;
    }
    // One run may be several nodes, when another mark starts or ends inside it.
    let parca = '';
    while (simge(cocuklar[i]) === isaret) parca += cocuklar[i++]?.text ?? '';
    const [, on = '', ic = '', son = ''] = /^(\s*)([\s\S]*?)(\s*)$/u.exec(parca) ?? [];
    out.push(!ic ? parca : `${on}${isaret}${/^[+−-]?[\p{L}\p{N}]+$/u.test(ic) ? ic : `(${ic})`}${son}`);
  }
  return out;
}

const DIPNOT = 'dipnot';
/**
 * Where a footnote stands in the text that Kazu reads. The footnote's own words never leave the browser: they are mostly
 * names of authors, and Kazu does not judge sources. The mark says only what this code found: that it is empty, or that
 * the student left a note to find the source. The number is the one the page shows. Not in the form of a mask label
 * ([KİŞİ-1]), so the two are never mixed up.
 */
const DIPNOT_DURUMU = { dolu: '', bos: ': boş', aranacak: ': kaynak aranacak' } as const;
const ISARET = /\[dipnot \d+(?:: (?:boş|kaynak aranacak))?\]/gu;
export const dipnotIsaretli = (s: string): boolean => s.search(ISARET) >= 0;
export const isaretsiz = (s: string): string => s.replace(ISARET, '');

interface Blok {
  d: PmDugum;
  /** The running text, as it would be without any footnote. */
  duz: string;
  /** The same text with a mark at each footnote, and signs before raised and lowered runs: what Kazu reads. */
  isaretli: string;
  /** `duz` with those signs. */
  giden: string;
  dipnot: number;
  /** Open notes inside the footnotes; counted here, on the device. */
  dipnotNotu: number;
}

/** The top blocks of the draft in order, with footnotes numbered through the whole draft like on the page. */
function bloklar(govde: PmDugum | null | undefined): Blok[] {
  let sira = 0;
  return (govde?.content ?? []).map((d) => {
    const ilk = sira;
    let dipnotNotu = 0;
    const isaretle = (x: PmDugum): PmDugum => {
      if (x.type !== DIPNOT) return x.content ? { ...x, content: x.content.map(isaretle) } : x;
      const ic = (x.content ?? []).map((c) => metin(c)).join('');
      const not = notSay(ic);
      dipnotNotu += not;
      const durum = not ? 'aranacak' : ic.trim() ? 'dolu' : 'bos';
      return { type: 'text', text: `[dipnot ${++sira}${DIPNOT_DURUMU[durum]}]` };
    };
    const isaretli = metin(isaretle(d), true);
    return { d, duz: metin(d), isaretli, giden: metin(d, true), dipnot: sira - ilk, dipnotNotu };
  });
}

const kelimeSay = (s: string) => s.split(/\s+/).filter(Boolean).length;

const notSay = (s: string) => (s.match(NOT) ?? []).length;

/** Sections in order: text before the first heading counts as an untitled opening section. */
export function bolumler(govde: PmDugum | null | undefined): Bolum[] {
  const out: Bolum[] = [];
  let simdiki: Bolum | null = null;
  for (const { d, duz: m, giden, dipnot, dipnotNotu } of bloklar(govde)) {
    if (d.type === 'heading') {
      simdiki = {
        baslik: m.trim(),
        ...(giden.trim() === m.trim() ? {} : { giden: giden.trim() }),
        seviye: Number(d.attrs?.level ?? 2),
        kelime: 0,
        toplam: 0,
        not: dipnotNotu,
      };
      out.push(simdiki);
      continue;
    }
    if (!simdiki) {
      if (!m.trim() && !dipnot) continue;
      simdiki = { baslik: '', seviye: 2, kelime: 0, toplam: 0, not: 0 };
      out.push(simdiki);
    }
    simdiki.kelime += kelimeSay(m);
    simdiki.not += notSay(m) + dipnotNotu;
  }
  out.forEach((b, i) => {
    const son = out.findIndex((x, j) => j > i && x.seviye <= b.seviye);
    b.toplam = out.slice(i, son < 0 ? undefined : son).reduce((t, x) => t + x.kelime, 0);
  });
  return out;
}

/**
 * Text of section `i` as counted by bolumler(), one block a line, with the deeper sections below it. Footnotes
 * are marks here; their text is left out.
 */
export function bolumMetni(govde: PmDugum | null | undefined, i: number): string {
  const b = bolumler(govde);
  const hedef = b[i];
  if (!hedef) return '';
  const son = b.findIndex((x, j) => j > i && x.seviye <= hedef.seviye);
  const satirlar: string[] = [];
  // Same walk as bolumler(): an opening text without a heading is section 0.
  let n = -1;
  for (const { d, isaretli } of bloklar(govde)) {
    const m = isaretli.trim();
    if (d.type === 'heading') n++;
    else if (n < 0 && m) n = 0;
    if (!m || n < i || (son >= 0 && n >= son) || (d.type === 'heading' && n === i)) continue;
    satirlar.push(m);
  }
  return satirlar.join('\n');
}

export type KontrolDurumu = 'tamam' | 'eksik';
export interface Kontrol {
  id: string;
  durum: KontrolDurumu;
  sayi?: number;
}

/** "1. ÖZET", "II. Özet" and "Özet:" are the same heading; the number needs a dot or bracket, or a following space. */
const ad = (s: string) =>
  s
    .replace(/^\s*(?:\d+(?:\.\d+)*[.)]?|[IVXLC]+[.)])\s+/u, '')
    .replace(/[\s:.]+$/u, '')
    .toLocaleLowerCase('tr-TR')
    .trim();

/*
 * The names a section goes by in Turkish theses, matched against `ad()`: "Sonuçlar", "Sonuç ve Öneriler", "Tartışma ve
 * Sonuç" and a "Beşinci bölüm:" in front are all the conclusion; "Sonuçların tartışılması" is not.
 */
const OZET = /^(?:özet|öz)$/u;
const KAYNAKCA = /^(?:kaynakça|kaynaklar)$/u;
const SONUC =
  /^(?:(?:[\p{L}\d]+\.? )?bölüm\s*[:.\p{Pd}]?\s*)?(?:genel )?(?:(?:tartışma|değerlendirme)(?:,| ve) )?sonuç(?:lar)?(?:(?:,| ve) (?:genel )?(?:öneri(?:ler)?|değerlendirme(?:ler)?|tartışma))*$/u;

/** Headings with nothing under them; the reference list is not waited for. */
export const bosBolumler = (b: readonly Bolum[]): Bolum[] =>
  b.filter((x) => x.baslik && x.toplam === 0 && !KAYNAKCA.test(ad(x.baslik)));

/**
 * The automatic checks; the reader-only checks are ticked by hand in the panel. `iskelet` holds the headings that this
 * kind of work starts with, so a deleted abstract counts as missing, and a seminar paper is not asked for one.
 */
export function otomatikKontroller(
  govde: PmDugum | null | undefined,
  baslik: string,
  c: Calisma,
  iskelet: readonly string[],
): Kontrol[] {
  const b = bolumler(govde);
  const notlar = b.reduce((t, x) => t + x.not, 0);
  const bosBolum = bosBolumler(b);
  const dolu = (uyan: RegExp) => b.some((y) => uyan.test(ad(y.baslik)) && y.toplam > 0);
  const gerekli = (x: string) => iskelet.some((y) => ad(y) === ad(x));
  const iddiaDolu = Object.values(c.iddia).every((v) => v.trim().length > 0);
  const yersiz = c.kaynaklar.filter((k) => k.eser.trim() && !k.yer.trim()).length;
  return [
    { id: 'baslik', durum: baslik.trim() ? 'tamam' : 'eksik' },
    { id: 'iddia', durum: iddiaDolu ? 'tamam' : 'eksik' },
    ...(gerekli('Özet') ? [{ id: 'ozet', durum: dolu(OZET) ? 'tamam' : 'eksik' } as const] : []),
    ...(gerekli('Sonuç') ? [{ id: 'sonuc', durum: dolu(SONUC) ? 'tamam' : 'eksik' } as const] : []),
    { id: 'bosBolum', durum: bosBolum.length ? 'eksik' : 'tamam', sayi: bosBolum.length },
    { id: 'not', durum: notlar ? 'eksik' : 'tamam', sayi: notlar },
    { id: 'kaynakYer', durum: yersiz ? 'eksik' : 'tamam', sayi: yersiz },
  ];
}
