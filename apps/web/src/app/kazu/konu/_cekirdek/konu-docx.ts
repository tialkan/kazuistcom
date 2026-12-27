import { Document, Packer, Paragraph, TextRun } from 'docx';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import { xmlMetni } from '../../_cekirdek/xml-metni.ts';
import { ALANLAR, cevabi, DENETIMLER, kalanIsler, soruAlanlari, SORULAR, type Aday } from './konu.ts';

const W = tr.word;
const KENAR = 1134;

/** One part of the page: a heading and its lines. */
export interface Parca {
  baslik: string;
  satirlar: string[];
}

/** What the page says, in order. The sentences are the student's; only the headings, jobs and checks are fixed texts. */
export function sayfaParcalari(a: Aday, digerleri: readonly Aday[]): Parca[] {
  const isler = kalanIsler(a);
  const sorular = digerleri.map((d) => cevabi(d, 'soru')).filter(Boolean);
  const parca = (baslik: string, satirlar: string[]): Parca[] =>
    satirlar.length ? [{ baslik, satirlar }] : [];
  return [
    { baslik: tr.sira.soru.kisa, satirlar: [cevabi(a, 'soru') || tr.adaylar.sorusuz] },
    ...SORULAR.filter((s) => s !== 'soru').flatMap((s) =>
      parca(
        tr.sira[s].kisa,
        soruAlanlari(s)
          .map((x) => cevabi(a, x))
          .filter(Boolean),
      ),
    ),
    ...parca(
      W.yapacagim,
      isler.map((s) => tr.sira[s].is),
    ),
    ...parca(
      W.soracagim,
      DENETIMLER.filter((d) => !a.denetim[d]).map((d) => tr.denetim.soru[d]),
    ),
    ...parca(W.digerleri, sorular),
  ];
}

/**
 * The page for the advisor: portrait A4, single spaced, so that it stays one page. The writer of the drafts
 * (docx-aktar.ts) sets a thesis, 12 point with 1.5 spacing, and the same answers run to a second page there.
 */
export async function konuDocx(a: Aday, digerleri: readonly Aday[]): Promise<Uint8Array> {
  const satir = (metin: string) =>
    new Paragraph({
      spacing: { after: 20 },
      children: xmlMetni(metin)
        .split(/\r\n?|\n/)
        .map((text, i) => new TextRun({ text, ...(i ? { break: 1 } : {}) })),
    });
  const uzun = ALANLAR.reduce((n, x) => n + cevabi(a, x).length, 0) > 1200;
  const doc = new Document({
    title: W.baslik,
    creator: 'Kazuist',
    styles: {
      default: {
        document: {
          run: { font: 'Times New Roman', size: uzun ? 20 : 22, language: { value: 'tr-TR' } },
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
            children: [new TextRun({ text: W.baslik, bold: true, size: 26 })],
          }),
          ...sayfaParcalari(a, digerleri).flatMap((p) => [
            new Paragraph({
              keepNext: true,
              spacing: { before: 80, after: 0 },
              children: [new TextRun({ text: p.baslik, bold: true })],
            }),
            ...p.satirlar.map(satir),
          ]),
          new Paragraph({
            spacing: { before: 160, after: 900 },
            children: [new TextRun({ text: `${W.notlar}:`, bold: true })],
          }),
          new Paragraph({ children: [new TextRun({ text: W.dip, italics: true, size: 16 })] }),
        ],
      },
    ],
  });
  return new Uint8Array(await Packer.toArrayBuffer(doc));
}
