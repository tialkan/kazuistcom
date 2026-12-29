/** What the desk needs to know about a stored or open draft. Pure functions, no browser. */
import { getSchema } from '@tiptap/react';
import type { Node as PmNode } from '@tiptap/pm/model';
import type { PmDugum } from '../_cekirdek/analiz.ts';
import { DIPNOT } from './dipnot.ts';
import { eklentiler } from './eklentiler.ts';

/**
 * The node and mark names in a stored draft that this editor cannot hold, empty when it can open it. Tiptap answers
 * unknown content with an empty document, which the autosave would then write over the only copy, so this is asked
 * before the editor is built.
 */
export function taninmayanIcerik(belge: PmDugum): string[] {
  const sema = getSchema(eklentiler());
  const yabanci = new Set<string>();
  const gez = (d: PmDugum) => {
    if (!sema.nodes[d.type]) yabanci.add(d.type);
    for (const m of (d as { marks?: { type: string }[] }).marks ?? [])
      if (!sema.marks[m.type]) yabanci.add(m.type);
    d.content?.forEach(gez);
  };
  gez(belge);
  if (yabanci.size) return [...yabanci];
  try {
    sema.nodeFromJSON(belge).check();
  } catch {
    // Known names in places the schema does not allow.
    return ['yapi'];
  }
  return [];
}

/** The draft without its footnotes: the Kazu panel counts and reads the running text only. */
export function dipnotsuz(belge: PmDugum): PmDugum {
  return belge.content
    ? { ...belge, content: belge.content.filter((c) => c.type !== DIPNOT).map(dipnotsuz) }
    : belge;
}

const say = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Words of the running text and of the footnotes, counted apart: journal limits leave footnotes out. */
export function kelimeler(doc: PmNode): { metin: number; dipnot: number } {
  let metin = 0;
  let dipnot = 0;
  doc.descendants((node) => {
    if (!node.isTextblock) return true;
    let satir = '';
    node.forEach((c) => {
      if (c.type.name === DIPNOT) dipnot += say(c.textBetween(0, c.content.size, '', ' '));
      else satir += c.isText ? c.text : ' ';
    });
    metin += say(satir);
    return false;
  });
  return { metin, dipnot };
}

/** The section an empty line stands in: its heading, and whether nothing is written in it yet. Null before a heading. */
export function bolumYeri(doc: PmNode, yer: number): { baslik: string; bos: boolean } | null {
  let baslik: string | null = null;
  let bos = true;
  let bitti = false;
  doc.forEach((d, p) => {
    if (bitti) return;
    if (d.type.name === 'heading') {
      if (p > yer) {
        bitti = true;
        return;
      }
      baslik = d.textContent;
      bos = true;
    } else if (d.textContent.trim()) bos = false;
  });
  return baslik === null ? null : { baslik, bos };
}

/** Something stands on the page besides the headings it opened with. */
export function yaziVar(doc: PmNode): boolean {
  let v = false;
  doc.forEach((d) => {
    if (d.type.name !== 'heading' && d.textContent.trim()) v = true;
  });
  return v;
}
