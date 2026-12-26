import {
  AlignmentType,
  Document,
  Footer,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import tr from '@kazuist/i18n/tr/kazu.json';
import { doluSatirlar, gerekceEksik, type Satir } from './duzeltme.ts';
import { xmlMetni } from './xml-metni.ts';

const D = tr.duzeltme;
/** Column widths in twips; together the text width of a landscape A4 page with 2 cm margins. */
const GENISLIK = [650, 1700, 1900, 4000, 1250, 1250, 3820];
const TOPLAM = GENISLIK.reduce((a, b) => a + b, 0);
const KENAR = 1134;

const gun = (iso: string) => (iso ? iso.split('-').reverse().join('.') : '');

/** The cells of the table, header first: the document says what the page says. */
export function cizelge(satirlar: readonly Satir[]): string[][] {
  return [
    [...Object.values(D.word.sutun)],
    ...doluSatirlar(satirlar).map((s, i) => [
      String(i + 1),
      [D.kimden[s.kimden], gun(s.tarih)].filter(Boolean).join('\n'),
      s.yer,
      s.istek,
      s.tur ? D.tur[s.tur] : '',
      D.durum[s.durum],
      gerekceEksik(s) ? D.word.gerekceYok : s.yanit,
    ]),
  ];
}

const hucre = (metin: string, genislik: number, baslik: boolean) =>
  new TableCell({
    width: { size: genislik, type: WidthType.DXA },
    margins: { top: 60, bottom: 60, left: 90, right: 90 },
    ...(baslik ? { shading: { fill: 'EDEDED' } } : {}),
    children: xmlMetni(metin)
      .split('\n')
      .map((text) => new Paragraph({ children: [new TextRun({ text, ...(baslik ? { bold: true } : {}) })] })),
  });

/** The correction table a student hands to the jury: landscape A4, the header row repeated on every page. */
export async function duzeltmeDocx(satirlar: readonly Satir[]): Promise<Uint8Array> {
  const doc = new Document({
    title: D.word.baslik,
    creator: 'Kazuist',
    styles: {
      default: {
        document: { run: { font: 'Times New Roman', size: 20, language: { value: 'tr-TR' } } },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE },
            margin: { top: KENAR, right: KENAR, bottom: KENAR, left: KENAR },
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
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 240 },
            children: [new TextRun({ text: D.word.baslik, bold: true, size: 26 })],
          }),
          new Table({
            width: { size: TOPLAM, type: WidthType.DXA },
            columnWidths: GENISLIK,
            layout: TableLayoutType.FIXED,
            rows: cizelge(satirlar).map(
              (r, i) =>
                new TableRow({
                  ...(i === 0 ? { tableHeader: true } : {}),
                  children: r.map((m, k) => hucre(m, GENISLIK[k] ?? 1000, i === 0)),
                }),
            ),
          }),
        ],
      },
    ],
  });
  return new Uint8Array(await Packer.toArrayBuffer(doc));
}
