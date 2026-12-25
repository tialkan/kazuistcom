/**
 * Lasting identity of headings, paragraphs and footnotes (ADR-0040 item 2): comments and cross references attach to
 * it. New blocks get a random id from the UniqueID extension. A draft written before ids existed gets them here,
 * derived from the text itself, so two devices that open the same old draft agree on every id.
 */
import type { PmDugum } from '../_cekirdek/analiz.ts';

export const KIMLIKLI = ['heading', 'paragraph', 'dipnot'];

const duzMetin = (d: PmDugum): string => (d.text ?? '') + (d.content ?? []).map(duzMetin).join('');

/** 32 bit FNV-1a. */
function ozet(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

/** A copy of the document in which every block that needs an id has one of its own. Existing ids are kept. */
export function kimliklendir(belge: PmDugum): PmDugum {
  const goren = new Set<string>();
  let sira = 0;
  const gez = (d: PmDugum): PmDugum => {
    let attrs = d.attrs;
    if (KIMLIKLI.includes(d.type)) {
      sira++;
      let id = typeof attrs?.id === 'string' && attrs.id ? attrs.id : null;
      if (id === null || goren.has(id)) id = `k${sira}-${ozet(`${d.type}\n${duzMetin(d)}`)}`;
      goren.add(id);
      attrs = { ...attrs, id };
    }
    return {
      ...d,
      ...(attrs ? { attrs } : {}),
      ...(d.content ? { content: d.content.map(gez) } : {}),
    };
  };
  return gez(belge);
}
