/**
 * Reads the /kazu draft for the Kazu panel: the outline, words per section, open "support to be added" notes
 * and the automatic part of the pre-submission check (docs/kazu/danismanlik-ilkeleri.md, interaction 6).
 * Pure functions over the editor's ProseMirror JSON, so they run in tests without a browser.
 */

import type { BeyanBilgisi } from './beyan.ts';
import type { Cevap } from './yorum.ts';

export interface PmDugum {
  type: string;
  attrs?: Record<string, unknown>;
  content?: PmDugum[];
  text?: string;
}

export interface Bolum {
  baslik: string;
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
}

export const BOS_CALISMA: Calisma = {
  iddia: { sorun: '', cevap: '', yakin: '', katki: '' },
  kaynaklar: [],
  vakalar: [],
  itiraz: '',
  cevap: '',
  tur: 1,
  isaret: {},
};

/** Notes the writer leaves for later ("buraya dayanak eklenecek", "kaynak aranacak"), matched loosely. */
const NOT = /dayanak eklenecek|kaynak aranacak|\[\[[^\]]*\]\]/giu;

/** Marks split a word into several text nodes, so the parts of one line are joined without a space. */
const satir = new Set(['paragraph', 'heading', 'codeBlock']);
const metin = (d: PmDugum): string => {
  if (d.type === 'text') return d.text ?? '';
  if (d.type === 'hardBreak') return ' ';
  return (d.content ?? []).map(metin).join(satir.has(d.type) ? '' : ' ');
};
const kelimeSay = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Sections in order: text before the first heading counts as an untitled opening section. */
export function bolumler(govde: PmDugum | null | undefined): Bolum[] {
  const out: Bolum[] = [];
  let simdiki: Bolum | null = null;
  for (const d of govde?.content ?? []) {
    if (d.type === 'heading') {
      simdiki = {
        baslik: metin(d).trim(),
        seviye: Number(d.attrs?.level ?? 2),
        kelime: 0,
        toplam: 0,
        not: 0,
      };
      out.push(simdiki);
      continue;
    }
    const m = metin(d);
    if (!simdiki) {
      if (!m.trim()) continue;
      simdiki = { baslik: '', seviye: 2, kelime: 0, toplam: 0, not: 0 };
      out.push(simdiki);
    }
    simdiki.kelime += kelimeSay(m);
    simdiki.not += (m.match(NOT) ?? []).length;
  }
  out.forEach((b, i) => {
    const son = out.findIndex((x, j) => j > i && x.seviye <= b.seviye);
    b.toplam = out.slice(i, son < 0 ? undefined : son).reduce((t, x) => t + x.kelime, 0);
  });
  return out;
}

/** Text of section `i` as counted by bolumler(), one block a line, with the deeper sections below it. */
export function bolumMetni(govde: PmDugum | null | undefined, i: number): string {
  const b = bolumler(govde);
  const hedef = b[i];
  if (!hedef) return '';
  const son = b.findIndex((x, j) => j > i && x.seviye <= hedef.seviye);
  const satirlar: string[] = [];
  // Same walk as bolumler(): an opening text without a heading is section 0.
  let n = -1;
  for (const d of govde?.content ?? []) {
    const m = metin(d).trim();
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
  const bosBolum = b.filter((x) => x.baslik && x.toplam === 0 && ad(x.baslik) !== 'kaynakça');
  const dolu = (x: string) => b.some((y) => ad(y.baslik) === ad(x) && y.toplam > 0);
  const gerekli = (x: string) => iskelet.some((y) => ad(y) === ad(x));
  const iddiaDolu = Object.values(c.iddia).every((v) => v.trim().length > 0);
  const yersiz = c.kaynaklar.filter((k) => k.eser.trim() && !k.yer.trim()).length;
  return [
    { id: 'baslik', durum: baslik.trim() ? 'tamam' : 'eksik' },
    { id: 'iddia', durum: iddiaDolu ? 'tamam' : 'eksik' },
    ...(gerekli('Özet') ? [{ id: 'ozet', durum: dolu('Özet') ? 'tamam' : 'eksik' } as const] : []),
    ...(gerekli('Sonuç') ? [{ id: 'sonuc', durum: dolu('Sonuç') ? 'tamam' : 'eksik' } as const] : []),
    { id: 'bosBolum', durum: bosBolum.length ? 'eksik' : 'tamam', sayi: bosBolum.length },
    { id: 'not', durum: notlar ? 'eksik' : 'tamam', sayi: notlar },
    { id: 'kaynakYer', durum: yersiz ? 'eksik' : 'tamam', sayi: yersiz },
  ];
}
