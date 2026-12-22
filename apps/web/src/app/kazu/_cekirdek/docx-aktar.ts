import {
  AlignmentType,
  Document,
  Footer,
  LevelFormat,
  LineRuleType,
  Packer,
  PageNumber,
  Paragraph,
  TextRun,
} from 'docx';

/**
 * Word export of the /kazu draft (ADR-0040: Word through the `docx` library). Turns the editor's ProseMirror
 * JSON into a plain academic document: A4, 2.5 cm margins, Times New Roman 12 pt, 1.5 lines, justified body with
 * a first line indent, page numbers at the bottom. Journal and university profiles come later as rule packs.
 * Runs in the browser; the text never leaves the device.
 */

export interface PmDugum {
  type: string;
  attrs?: Record<string, unknown>;
  content?: PmDugum[];
  text?: string;
  marks?: { type: string }[];
}

const cm = (n: number) => Math.round(n * 567);
const NUMARALI = 'kazu-numarali';
const MADDE = 'kazu-madde';

function satirlar(d: PmDugum | undefined): TextRun[] {
  const out: TextRun[] = [];
  for (const c of d?.content ?? []) {
    if (c.type === 'text') {
      const m = new Set((c.marks ?? []).map((x) => x.type));
      // only set marks that are on: an explicit "false" would override the paragraph style (bold headings)
      const bicim = {
        ...(m.has('bold') ? { bold: true } : {}),
        ...(m.has('italic') ? { italics: true } : {}),
        ...(m.has('underline') ? { underline: {} } : {}),
        ...(m.has('strike') ? { strike: true } : {}),
      };
      // a code block keeps its line ends inside the text
      (c.text ?? '').split('\n').forEach((text, i) => {
        out.push(new TextRun({ text, ...bicim, ...(i > 0 ? { break: 1 } : {}) }));
      });
    } else if (c.type === 'hardBreak') out.push(new TextRun({ break: 1 }));
  }
  return out;
}

interface Baglam {
  /** The list this block is in. `ilk` until its item has its number: further paragraphs are only indented. */
  liste?: { ref: string; seviye: number; ilk: boolean };
  alinti?: boolean;
  /** Numbered lists of the document so far; each has its own definition, so each starts on its own number. */
  numaralilar: { ref: string; seviye: number; baslangic: number }[];
}

const girinti = (seviye: number) => cm(1.25 * (seviye + 1));

function bloklar(dugumler: PmDugum[], b: Baglam): Paragraph[] {
  const out: Paragraph[] = [];
  for (const d of dugumler) {
    switch (d.type) {
      case 'heading': {
        const seviye = Number(d.attrs?.level ?? 2);
        out.push(new Paragraph({ style: seviye <= 2 ? 'Bolum1' : 'Bolum2', children: satirlar(d) }));
        break;
      }
      case 'paragraph':
      case 'codeBlock': {
        const children = satirlar(d);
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
        out.push(...bloklar(d.content ?? [], { alinti: true, numaralilar: b.numaralilar }));
        break;
      case 'bulletList':
      case 'orderedList': {
        const seviye = b.liste ? Math.min(b.liste.seviye + 1, 2) : 0;
        let ref = MADDE;
        if (d.type === 'orderedList') {
          ref = `${NUMARALI}-${b.numaralilar.length + 1}`;
          const bas = Number(d.attrs?.start ?? 1);
          b.numaralilar.push({ ref, seviye, baslangic: Number.isInteger(bas) && bas >= 0 ? bas : 1 });
        }
        for (const li of d.content ?? [])
          out.push(...bloklar(li.content ?? [], { ...b, liste: { ref, seviye, ilk: true } }));
        break;
      }
      default:
        if (d.content) out.push(...bloklar(d.content, b));
    }
  }
  return out;
}

/** Build the .docx bytes for a draft. */
export async function taslakDocx(govde: PmDugum, baslik: string): Promise<Uint8Array> {
  const metin = { font: 'Times New Roman', size: 24 };
  const numaralilar: Baglam['numaralilar'] = [];
  const paragraflar = bloklar(govde.content ?? [], { numaralilar });
  const doc = new Document({
    title: baslik,
    creator: 'Kazuist',
    styles: {
      default: {
        document: { run: metin, paragraph: { spacing: { line: 360, lineRule: LineRuleType.AUTO } } },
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
          id: 'Bolum1',
          name: 'Bölüm başlığı 1',
          basedOn: 'Normal',
          next: 'Govde',
          run: { bold: true, color: '000000' },
          paragraph: { spacing: { before: 360, after: 120 }, keepNext: true, outlineLevel: 0 },
        },
        {
          id: 'Bolum2',
          name: 'Bölüm başlığı 2',
          basedOn: 'Normal',
          next: 'Govde',
          run: { bold: true, italics: true, color: '000000' },
          paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 },
        },
        {
          id: 'Baslik',
          name: 'Çalışma başlığı',
          basedOn: 'Normal',
          run: { bold: true, size: 28 },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { after: 360 } },
        },
      ],
    },
    numbering: {
      config: [
        ...numaralilar.map(({ ref, seviye, baslangic }) => ({
          reference: ref,
          levels: [0, 1, 2].map((level) => ({
            level,
            start: level === seviye ? baslangic : 1,
            format: [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN][level],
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
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: cm(2.5), right: cm(2.5), bottom: cm(2.5), left: cm(2.5) },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ children: [PageNumber.CURRENT] })],
              }),
            ],
          }),
        },
        children: [
          ...(baslik ? [new Paragraph({ style: 'Baslik', children: [new TextRun(baslik)] })] : []),
          ...paragraflar,
        ],
      },
    ],
  });
  return new Uint8Array(await Packer.toArrayBuffer(doc));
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
