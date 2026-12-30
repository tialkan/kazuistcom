/**
 * Where the student was writing, kept in the history entry of the desk. It comes back with that entry after a reload, a
 * tab the phone threw away, or back and forward, and nothing new is stored in the browser (cerezler.md lists those).
 */
import type { Editor } from '@tiptap/react';
import type { Node } from '@tiptap/pm/model';

const ANAHTAR = 'kazuImlec';
/** A block by its id and the place in it, so that edits elsewhere in the text do not move it. */
interface Yer {
  blok: string;
  konum: number;
}

/** The saved place in this document, when the block is still there. */
export function imlecOku(doc: Node): number | null {
  const y = (history.state as { [ANAHTAR]?: Partial<Yer> } | null)?.[ANAHTAR];
  if (!y || typeof y.blok !== 'string' || typeof y.konum !== 'number') return null;
  const { blok, konum } = y;
  let yer: number | null = null;
  doc.descendants((d, p) => {
    if (yer === null && d.isTextblock && d.attrs.id === blok)
      yer = p + 1 + Math.min(Math.max(0, konum), d.content.size);
    return yer === null;
  });
  return yer;
}

/** Writes the place while `adreste` says the desk's own history entry is the current one. */
export function imlecIzle(editor: Editor, adreste: () => boolean): () => void {
  const yaz = () => {
    const { $head } = editor.state.selection;
    const blok = $head.parent.attrs.id as unknown;
    if (typeof blok !== 'string' || !adreste()) return;
    try {
      history.replaceState({ ...history.state, [ANAHTAR]: { blok, konum: $head.parentOffset } }, '');
    } catch {
      // WebKit refuses the hundredth change of the address in half a minute; the next one is written.
    }
  };
  // Once a second at most: WebKit counts every write.
  let zaman: ReturnType<typeof setTimeout> | null = null;
  const sonra = () => {
    zaman ??= setTimeout(() => {
      zaman = null;
      yaz();
    }, 1000);
  };
  const gizlendi = () => {
    if (document.visibilityState === 'hidden') yaz();
  };
  editor.on('selectionUpdate', sonra);
  window.addEventListener('pagehide', yaz);
  document.addEventListener('visibilitychange', gizlendi);
  return () => {
    if (zaman !== null) clearTimeout(zaman);
    editor.off('selectionUpdate', sonra);
    window.removeEventListener('pagehide', yaz);
    document.removeEventListener('visibilitychange', gizlendi);
  };
}
