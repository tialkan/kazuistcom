import { Document, Packer, Paragraph, TextRun } from 'docx';
import { xmlMetni } from './xml-metni.ts';

/** One part of the page: a heading and its lines. */
export interface Parca {
  baslik: string;
  satirlar: string[];
}
const KENAR = 1134;

/**
 * A page a student takes to the advisor: portrait A4, single spaced. The writer of the drafts (docx-aktar.ts) is not used,
 * because it sets a thesis: 12 point with 1.5 spacing. It holds no texts of its own.
 */
export async function sayfaDocx(s: {
  baslik: string;
  parcalar: readonly Parca[];
  /** The heading over the room for what the advisor says. */
  notlar: string;
  dip?: string;
  /** Long texts in smaller type, so that they stay on one page. */
  uzun?: boolean;
}): Promise<Uint8Array> {
  const satir = (metin: string) =>
    new Paragraph({
      spacing: { after: 20 },
      children: xmlMetni(metin)
        .split(/\r\n?|\n/)
        .map((text, i) => new TextRun({ text, ...(i ? { break: 1 } : {}) })),
    });
  const doc = new Document({
    title: s.baslik,
    creator: 'Kazuist',
    styles: {
      default: {
        document: {
          run: { font: 'Times New Roman', size: s.uzun ? 20 : 22, language: { value: 'tr-TR' } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: KENAR, right: KENAR, bottom: KENAR, left: KENAR },
          },
        },
        children: [
          new Paragraph({
            spacing: { after: 120 },
            children: [new TextRun({ text: s.baslik, bold: true, size: 26 })],
          }),
          ...s.parcalar.flatMap((p) => [
            new Paragraph({
              keepNext: true,
              spacing: { before: 80, after: 0 },
              children: [new TextRun({ text: p.baslik, bold: true })],
            }),
            ...p.satirlar.map(satir),
          ]),
          new Paragraph({
            spacing: { before: 160, after: 900 },
            children: [new TextRun({ text: `${s.notlar}:`, bold: true })],
          }),
          ...(s.dip
            ? [new Paragraph({ children: [new TextRun({ text: s.dip, italics: true, size: 16 })] })]
            : []),
        ],
      },
    ],
  });
  return new Uint8Array(await Packer.toArrayBuffer(doc));
}
