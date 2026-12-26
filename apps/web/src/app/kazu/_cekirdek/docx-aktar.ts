import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  FootnoteReferenceRun,
  HeadingLevel,
  LevelFormat,
  LineRuleType,
  NumberFormat,
  Packer,
  PageNumber,
  Paragraph,
  SectionType,
  TableOfContents,
  TextRun,
  type ISectionOptions,
  type ParagraphChild,
} from 'docx';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { sayfaTahmini } from '../../yazma/_cekirdek/sayfa-tahmini.ts';
import { xmlMetni } from './xml-metni.ts';

/**
 * Word export of the /kazu draft (ADR-0040: Word through the `docx` library). Turns the editor's ProseMirror JSON
 * into an academic document: A4, 2.5 cm margins, Times New Roman 12 pt, 1.5 lines, built-in heading styles and real
 * Word footnotes. A thesis also gets an unnumbered cover, its front matter and a table of contents numbered in Roman,
 * and the main text numbered from 1 at "Giriş". Journal and university rules come later as rule packs.
 * Runs in the browser; the text never leaves the device.
 *
 * Nothing the student wrote may drop out silently: a node or mark that is not written here stops the export.
 */

export interface PmIsaret {
  type: string;
  attrs?: Record<string, unknown>;
}
export interface PmDugum {
  type: string;
  attrs?: Record<string, unknown>;
  content?: PmDugum[];
  text?: string;
  marks?: PmIsaret[];
}

/** Every node and mark the export writes. A test compares this with the editor's schema. */
export const AKTARILAN = {
  dugumler: [
    'doc',
    'paragraph',
    'heading',
    'codeBlock',
    'blockquote',
    'bulletList',
    'orderedList',
    'listItem',
    'horizontalRule',
    'text',
    'hardBreak',
    'dipnot',
  ],
  isaretler: ['bold', 'italic', 'underline', 'strike', 'code', 'link', 'superscript', 'subscript'],
};

export class AktarilamayanIcerik extends Error {
  readonly turler: string[];
  constructor(turler: string[]) {
    super(`cannot export: ${turler.join(', ')}`);
    this.turler = turler;
  }
}

export interface Aktarim {
  bayt: Uint8Array;
  /** What the student should know about the file. */
  uyari: {
    /** The file has a table of contents; its page numbers are estimates. */
    icindekiler: boolean;
    /** Headings whose page number could not be worked out and is blank. */
    eksikNumara: number;
    /** A thesis without a "Giriş" heading: no boundary between front matter and main text. */
    girisYok: boolean;
    bosDipnot: number;
  };
}

/** The draft with every string in it, addresses included, as XML can hold it; the draft itself is not touched. */
const temiz = (d: PmDugum): PmDugum =>
  JSON.parse(JSON.stringify(d), (_, v: unknown) => (typeof v === 'string' ? xmlMetni(v) : v)) as PmDugum;

const cm = (n: number) => Math.round(n * 567);
const NUMARALI = 'kazu-numarali';
const MADDE = 'kazu-madde';
const BICIMLER: Record<string, (typeof LevelFormat)[keyof typeof LevelFormat]> = {
  '1': LevelFormat.DECIMAL,
  a: LevelFormat.LOWER_LETTER,
  A: LevelFormat.UPPER_LETTER,
  i: LevelFormat.LOWER_ROMAN,
  I: LevelFormat.UPPER_ROMAN,
};

interface Sayim {
  /** Numbered lists of the document so far; each has its own definition, so each starts on its own number. */
  numaralilar: { ref: string; seviye: number; baslangic: number; bicim: string | null }[];
  basliklar: number;
  bosDipnot: number;
}

interface Baglam {
  /** The list this block is in. `ilk` until its item has its number: further paragraphs are only indented. */
  liste?: { ref: string; seviye: number; ilk: boolean };
  alinti?: boolean;
  sayim: Sayim;
}

const girinti = (seviye: number) => cm(1.25 * (seviye + 1));

const WORD_BASLIKLARI = [
  HeadingLevel.HEADING_1,
  HeadingLevel.HEADING_2,
  HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4,
  HeadingLevel.HEADING_5,
];
/** The editor's level 2 is Word's "Başlık 1"; levels 2 to 6 are the five the desk offers. */
const wordSeviyesi = (d: PmDugum) => Math.min(Math.max(Number(d.attrs?.level ?? 2) - 1, 1), 5);
/** The deepest heading the table of contents has to reach: never less than two, as drafts always had. */
const enDerin = (d: PmDugum): number =>
  Math.max(d.type === 'heading' ? wordSeviyesi(d) : 2, ...(d.content ?? []).map(enDerin));

const yabanciTurler = (d: PmDugum, out = new Set<string>()): Set<string> => {
  if (!AKTARILAN.dugumler.includes(d.type)) out.add(d.type);
  for (const m of d.marks ?? []) if (!AKTARILAN.isaretler.includes(m.type)) out.add(m.type);
  d.content?.forEach((c) => yabanciTurler(c, out));
  return out;
};

/** Only addresses Word may safely open become links. */
const guvenliAdres = (v: unknown): string | null =>
  typeof v === 'string' && /^(https?:\/\/|mailto:|tel:)/i.test(v) ? v : null;

/** The inline content of one block (or one footnote) as runs. */
function satirlar(d: PmDugum, sayim: Sayim): ParagraphChild[] {
  const out: ParagraphChild[] = [];
  let bag: { adres: string; parcalar: TextRun[] } | null = null;
  const bagiBitir = () => {
    if (bag) out.push(new ExternalHyperlink({ link: bag.adres, children: bag.parcalar }));
    bag = null;
  };
  const cocuklar = d.content ?? [];
  cocuklar.forEach((c, sira) => {
    if (c.type === 'text') {
      const m = new Map((c.marks ?? []).map((x) => [x.type, x.attrs]));
      const href = m.get('link')?.href;
      const adres = guvenliAdres(href);
      // only set marks that are on: an explicit "false" would override the paragraph style (bold headings)
      const bicim = {
        ...(m.has('bold') ? { bold: true } : {}),
        ...(m.has('italic') ? { italics: true } : {}),
        ...(m.has('underline') ? { underline: {} } : {}),
        ...(m.has('strike') ? { strike: true } : {}),
        ...(m.has('code') ? { font: 'Courier New' } : {}),
        ...(m.has('superscript') ? { superScript: true } : {}),
        ...(m.has('subscript') ? { subScript: true } : {}),
        ...(adres ? { style: 'Hyperlink' } : {}),
      };
      let metin = c.text ?? '';
      // An address Word must not open as a link is still written out, once, after its text.
      const sonraki = cocuklar[sira + 1]?.marks?.find((x) => x.type === 'link')?.attrs?.href;
      if (typeof href === 'string' && !adres && sonraki !== href) metin += ` (${href})`;
      // a code block keeps its line ends inside the text
      const parcalar = metin
        .split('\n')
        .map((text, i) => new TextRun({ text, ...bicim, ...(i > 0 ? { break: 1 } : {}) }));
      if (!adres) {
        bagiBitir();
        out.push(...parcalar);
      } else {
        if (bag && bag.adres !== adres) bagiBitir();
        bag ??= { adres, parcalar: [] };
        bag.parcalar.push(...parcalar);
      }
      return;
    }
    bagiBitir();
    if (c.type === 'hardBreak') out.push(new TextRun({ break: 1 }));
    else if (c.type === 'dipnot') out.push(dipnot(c, sayim));
    else throw new AktarilamayanIcerik([c.type]);
  });
  bagiBitir();
  return out;
}

/** A real Word footnote; Word numbers it. */
function dipnot(d: PmDugum, sayim: Sayim): FootnoteReferenceRun {
  if (!d.content?.length) sayim.bosDipnot++;
  return new FootnoteReferenceRun({
    children: [new Paragraph({ style: 'FootnoteText', children: [new TextRun(' '), ...satirlar(d, sayim)] })],
  });
}

function bloklar(dugumler: PmDugum[], b: Baglam): Paragraph[] {
  const out: Paragraph[] = [];
  for (const d of dugumler) {
    switch (d.type) {
      case 'heading': {
        const children = satirlar(d, b.sayim);
        // Word leaves a heading without text out of the table of contents, and so does the library.
        if (d.content?.some((c) => c.type === 'text' && c.text?.trim())) b.sayim.basliklar++;
        out.push(
          new Paragraph({
            heading: WORD_BASLIKLARI[wordSeviyesi(d) - 1] ?? HeadingLevel.HEADING_5,
            children,
          }),
        );
        break;
      }
      case 'paragraph':
      case 'codeBlock': {
        const children = satirlar(d, b.sayim);
        const l = b.liste;
        if (l?.ilk) {
          l.ilk = false;
          out.push(new Paragraph({ children, numbering: { reference: l.ref, level: l.seviye } }));
        } else if (l) out.push(new Paragraph({ children, indent: { left: girinti(l.seviye) } }));
        else if (b.alinti) out.push(new Paragraph({ children, style: 'Alinti' }));
        else if (d.type === 'codeBlock') out.push(new Paragraph({ children }));
        else out.push(new Paragraph({ children, style: 'Govde' }));
        break;
      }
      case 'blockquote':
        out.push(...bloklar(d.content ?? [], { alinti: true, sayim: b.sayim }));
        break;
      case 'horizontalRule':
        out.push(
          new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' } } }),
        );
        break;
      case 'bulletList':
      case 'orderedList': {
        const seviye = b.liste ? Math.min(b.liste.seviye + 1, 2) : 0;
        let ref = MADDE;
        if (d.type === 'orderedList') {
          ref = `${NUMARALI}-${b.sayim.numaralilar.length + 1}`;
          const bas = Number(d.attrs?.start ?? 1);
          b.sayim.numaralilar.push({
            ref,
            seviye,
            baslangic: Number.isInteger(bas) && bas >= 0 ? bas : 1,
            bicim: typeof d.attrs?.type === 'string' ? d.attrs.type : null,
          });
        }
        for (const li of d.content ?? []) {
          if (li.type !== 'listItem') throw new AktarilamayanIcerik([li.type]);
          out.push(...bloklar(li.content ?? [], { ...b, liste: { ref, seviye, ilk: true } }));
        }
        break;
      }
      default:
        throw new AktarilamayanIcerik([d.type]);
    }
  }
  return out;
}

const duzMetin = (d: PmDugum): string =>
  d.type === 'dipnot' ? '' : (d.text ?? '') + (d.content ?? []).map(duzMetin).join('');

/** "Giriş", "GİRİŞ", "1. Giriş" and "I. Giriş:" all start the main text of a thesis. */
const girisMi = (d: PmDugum) =>
  d.type === 'heading' &&
  Number(d.attrs?.level ?? 2) <= 2 &&
  duzMetin(d)
    .replace(/^\s*(?:\d+(?:\.\d+)*[.)]?|[IVXLC]+[.)])\s+/u, '')
    .replace(/[\s:.]+$/u, '')
    .toLocaleLowerCase('tr-TR')
    .trim() === 'giriş';

const altbilgi = () => ({
  default: new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ children: [PageNumber.CURRENT] })],
      }),
    ],
  }),
});

type SayfaNumarasi = NonNullable<NonNullable<ISectionOptions['properties']>['page']>['pageNumbers'];
const sayfa = (pageNumbers?: SayfaNumarasi): ISectionOptions['properties'] => ({
  type: SectionType.NEXT_PAGE,
  page: {
    size: { width: 11906, height: 16838 },
    margin: { top: cm(2.5), right: cm(2.5), bottom: cm(2.5), left: cm(2.5) },
    ...(pageNumbers ? { pageNumbers } : {}),
  },
});

const baslikP = (baslik: string) => new Paragraph({ style: 'Baslik', children: [new TextRun(baslik)] });

function tezBolumleri(dugumler: PmDugum[], baslik: string, sayim: Sayim) {
  const giris = dugumler.findIndex(girisMi);
  const on = giris < 0 ? [] : dugumler.slice(0, giris);
  const ana = giris < 0 ? dugumler : dugumler.slice(giris);
  const onParagraflar = bloklar(on, { sayim });
  const icindekiler = [
    new Paragraph({
      style: 'IcindekilerBasligi',
      pageBreakBefore: true,
      children: [new TextRun(yazim.word.icindekiler.toLocaleUpperCase('tr-TR'))],
    }),
    new TableOfContents(yazim.word.icindekiler, {
      hyperlink: true,
      headingStyleRange: `1-${enDerin({ type: 'doc', content: dugumler })}`,
    }),
  ];
  const bolumler: ISectionOptions[] = [];
  if (baslik)
    bolumler.push({
      // Counted as page i, printed without a number.
      properties: sayfa({ start: 1, formatType: NumberFormat.LOWER_ROMAN }),
      children: [new Paragraph({ style: 'Kapak', children: [new TextRun(baslik)] })],
    });
  bolumler.push({
    properties: sayfa({ formatType: NumberFormat.LOWER_ROMAN, ...(baslik ? {} : { start: 1 }) }),
    footers: altbilgi(),
    children: [...onParagraflar, ...icindekiler],
  });
  bolumler.push({
    properties: sayfa({ start: 1, formatType: NumberFormat.DECIMAL }),
    footers: altbilgi(),
    children: bloklar(ana, { sayim }),
  });
  return { bolumler, girisYok: giris < 0 };
}

/** The .docx bytes of a short text without footnotes or front matter (the thesis journey's stage forms). */
export async function taslakDocx(govde: PmDugum, baslik: string): Promise<Uint8Array> {
  return (await taslakAktar(govde, baslik)).bayt;
}

/** Build the .docx for a draft. `tur` is the kind of work chosen on the start screen. */
export async function taslakAktar(ham: PmDugum, hamBaslik: string, tur = 'makale'): Promise<Aktarim> {
  const govde = temiz(ham);
  const baslik = xmlMetni(hamBaslik);
  const yabanci = yabanciTurler(govde);
  if (yabanci.size) throw new AktarilamayanIcerik([...yabanci]);
  const tez = tur === 'tez';
  const yazi = 'Times New Roman';
  const sayim: Sayim = { numaralilar: [], basliklar: 0, bosDipnot: 0 };
  const dugumler = govde.content ?? [];
  const { bolumler, girisYok } = tez
    ? tezBolumleri(dugumler, baslik, sayim)
    : {
        bolumler: [
          {
            properties: sayfa(),
            footers: altbilgi(),
            children: [...(baslik ? [baslikP(baslik)] : []), ...bloklar(dugumler, { sayim })],
          },
        ],
        girisYok: false,
      };
  const baslikStili = (ek: { italics?: boolean }, once: number, sayfaBasi: boolean) => ({
    run: { font: yazi, size: 24, bold: true, color: '000000', ...ek },
    paragraph: {
      spacing: { before: once, after: 120 },
      keepNext: true,
      ...(sayfaBasi ? { pageBreakBefore: true } : {}),
    },
  });
  const h1 = baslikStili({}, 360, tez);
  const h2 = baslikStili({ italics: true }, 240, false);
  // The third level and below are indented, so that they are not mistaken for a chapter or a section heading.
  const altBaslik = (ek: { italics?: boolean; bold?: boolean }, outlineLevel: number) => {
    const s = baslikStili(ek, 240, false);
    return {
      run: { ...s.run, ...ek },
      paragraph: { ...s.paragraph, indent: { left: cm(1.25) }, outlineLevel },
    };
  };
  const icindekilerSatiri = (id: string, ad: string, sol: number) => ({
    id,
    name: ad,
    basedOn: 'Normal',
    next: 'Normal',
    paragraph: { indent: { left: sol }, spacing: { line: 240, after: 100 } },
  });
  const tahmin = sayfaTahmini();
  const doc = new Document({
    title: baslik,
    creator: 'Kazuist',
    // With page numbers given, the table of contents is written complete and Word does not ask to update it.
    ...(tez ? { pageNumbers: tahmin.tahminci } : {}),
    styles: {
      default: {
        document: {
          run: { font: yazi, size: 24, language: { value: 'tr-TR' } },
          paragraph: { spacing: { line: 360, lineRule: LineRuleType.AUTO } },
        },
        heading1: { ...h1, paragraph: { ...h1.paragraph, outlineLevel: 0 } },
        heading2: { ...h2, paragraph: { ...h2.paragraph, outlineLevel: 1 } },
        heading3: altBaslik({}, 2),
        heading4: altBaslik({ italics: true }, 3),
        heading5: altBaslik({ italics: true, bold: false }, 4),
        footnoteText: {
          run: { font: yazi, size: 20 },
          paragraph: {
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO },
          },
        },
      },
      paragraphStyles: [
        {
          id: 'Govde',
          name: 'Gövde',
          basedOn: 'Normal',
          paragraph: {
            alignment: AlignmentType.JUSTIFIED,
            indent: { firstLine: cm(1.25) },
            spacing: { after: 120 },
          },
        },
        {
          id: 'Alinti',
          name: 'Blok alıntı',
          basedOn: 'Normal',
          run: { size: 22 },
          paragraph: { indent: { left: cm(1.25), right: cm(1.25) }, spacing: { line: 240, after: 120 } },
        },
        {
          id: 'Baslik',
          name: 'Çalışma başlığı',
          basedOn: 'Normal',
          run: { bold: true, size: 28 },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { after: 360 } },
        },
        {
          id: 'Kapak',
          name: 'Kapak başlığı',
          basedOn: 'Normal',
          run: { bold: true, size: 28 },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: cm(8) } },
        },
        {
          // Looks like a chapter heading but stays out of the table of contents.
          id: 'IcindekilerBasligi',
          name: 'İçindekiler Başlığı',
          basedOn: 'Normal',
          run: { bold: true },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { after: 240 } },
        },
        icindekilerSatiri('TOC1', 'toc 1', 0),
        icindekilerSatiri('TOC2', 'toc 2', cm(0.5)),
        icindekilerSatiri('TOC3', 'toc 3', cm(1)),
        icindekilerSatiri('TOC4', 'toc 4', cm(1.5)),
        icindekilerSatiri('TOC5', 'toc 5', cm(2)),
      ],
    },
    numbering: {
      config: [
        ...sayim.numaralilar.map(({ ref, seviye, baslangic, bicim }) => ({
          reference: ref,
          levels: [0, 1, 2].map((level) => ({
            level,
            start: level === seviye ? baslangic : 1,
            format:
              (level === seviye && bicim ? BICIMLER[bicim] : undefined) ??
              [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN][level],
            text: `%${level + 1}.`,
            alignment: AlignmentType.START,
            style: { paragraph: { indent: { left: girinti(level), hanging: cm(0.63) } } },
          })),
        })),
        {
          reference: MADDE,
          levels: [0, 1, 2].map((level) => ({
            level,
            format: LevelFormat.BULLET,
            text: ['•', '◦', '▪'][level] ?? '•',
            alignment: AlignmentType.START,
            style: { paragraph: { indent: { left: girinti(level), hanging: cm(0.63) } } },
          })),
        },
      ],
    },
    sections: bolumler,
  });
  const bayt = new Uint8Array(await Packer.toArrayBuffer(doc));
  return {
    bayt,
    uyari: {
      icindekiler: tez,
      eksikNumara: tez ? Math.max(0, sayim.basliklar - (tahmin.sonuc()?.bookmarks.size ?? 0)) : 0,
      girisYok,
      bosDipnot: sayim.bosDipnot,
    },
  };
}

/** File name from the title: Turkish letters kept, unsafe characters dropped. */
export function dosyaAdi(baslik: string): string {
  const yasak = '\\/:*?"<>|';
  const temiz = [...baslik]
    .filter((ch) => ch.charCodeAt(0) > 31 && !yasak.includes(ch))
    .join('')
    .trim();
  // by character, not by code unit: half a surrogate pair is not a valid name
  return `${[...temiz].slice(0, 80).join('') || 'kazuist-taslak'}.docx`;
}
