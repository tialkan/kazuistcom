/**
 * The footnote: an inline atom that keeps its own text where the mark stands (ProseMirror's footnote pattern), so
 * moving, copying or deleting a passage takes its footnotes along. The number is never stored: the page counts the
 * marks with a CSS counter and Word numbers them itself.
 */
import { Node, mergeAttributes, type Editor, type JSONContent } from '@tiptap/react';
import type { Node as PmNode } from '@tiptap/pm/model';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { NodeSelection, Plugin, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';

export const DIPNOT = 'dipnot';
/** Transaction meta that asks the desk to open a footnote: `{ id, odakla }`. */
export const DIPNOT_AC = 'kazuDipnotAc';
export interface AcmaIstegi {
  id: string;
  odakla: boolean;
}

const secili = (state: EditorState): PmNode | null =>
  state.selection instanceof NodeSelection && state.selection.node.type.name === DIPNOT
    ? state.selection.node
    : null;

const ac = (tr: Transaction, node: PmNode, odakla: boolean): Transaction =>
  tr.setMeta(DIPNOT_AC, { id: String(node.attrs.id), odakla } satisfies AcmaIstegi);

export interface DipnotKaydi {
  id: string;
  sira: number;
  pos: number;
  node: PmNode;
}

/** Every footnote in reading order, with its number. */
export function dipnotlar(doc: PmNode): DipnotKaydi[] {
  const out: DipnotKaydi[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== DIPNOT) return true;
    out.push({ id: String(node.attrs.id), sira: out.length + 1, pos, node });
    return false;
  });
  return out;
}

/** True when a footnote can stand at the end of the selection (not inside a code block). */
export function dipnotEklenebilir(state: EditorState): boolean {
  const tip = state.schema.nodes[DIPNOT];
  const $p = state.selection.$to;
  return !!tip && $p.parent.inlineContent && $p.parent.canReplaceWith($p.index(), $p.index(), tip);
}

/** Inserts an empty footnote after the selection (selected text stays) and returns its id. */
export function dipnotEkle(editor: Editor): string | null {
  const tip = editor.state.schema.nodes[DIPNOT];
  if (!tip || !dipnotEklenebilir(editor.state)) return null;
  const pos = editor.state.selection.to;
  const tr = editor.state.tr.insert(pos, tip.create());
  tr.setSelection(TextSelection.create(tr.doc, pos + 2));
  editor.view.dispatch(tr);
  // The UniqueID extension gave it an id in the same update.
  const id = editor.state.doc.nodeAt(pos)?.attrs.id;
  return typeof id === 'string' ? id : null;
}

/** Replaces the text of one footnote. */
export function dipnotYaz(editor: Editor, id: string, icerik: JSONContent[]): void {
  const kayit = dipnotlar(editor.state.doc).find((d) => d.id === id);
  if (!kayit) return;
  const yeni = icerik.map((c) => editor.state.schema.nodeFromJSON(c));
  const { pos, node } = kayit;
  editor.view.dispatch(editor.state.tr.replaceWith(pos + 1, pos + 1 + node.content.size, yeni));
}

export function dipnotSil(editor: Editor, id: string): void {
  const kayit = dipnotlar(editor.state.doc).find((d) => d.id === id);
  if (!kayit) return;
  const tr = editor.state.tr.delete(kayit.pos, kayit.pos + kayit.node.nodeSize);
  tr.setSelection(TextSelection.near(tr.doc.resolve(kayit.pos)));
  editor.view.dispatch(tr);
}

/**
 * Puts the cursor right after the footnote's mark and returns to the text. The view is focused at once (the focus
 * command waits for the next frame), so nothing typed right after is lost.
 */
export function dipnotaDon(editor: Editor, id: string): void {
  const kayit = dipnotlar(editor.state.doc).find((d) => d.id === id);
  editor.view.focus();
  if (!kayit) return;
  const sec = TextSelection.create(editor.state.doc, kayit.pos + kayit.node.nodeSize);
  editor.view.dispatch(editor.state.tr.setSelection(sec).scrollIntoView());
}

/**
 * Word's habit for a footnote next to the cursor: the first Backspace or Delete selects the mark (and shows its
 * text), the second removes it. One key press cannot silently take a whole footnote away.
 */
function komsuyuSec(editor: Editor, yon: -1 | 1): boolean {
  const { selection, doc } = editor.state;
  if (!selection.empty) return false;
  const $p = selection.$from;
  const komsu = yon < 0 ? $p.nodeBefore : $p.nodeAfter;
  if (komsu?.type.name !== DIPNOT) return false;
  const pos = yon < 0 ? $p.pos - komsu.nodeSize : $p.pos;
  editor.view.dispatch(ac(editor.state.tr.setSelection(NodeSelection.create(doc, pos)), komsu, false));
  return true;
}

export const Dipnot = Node.create({
  name: DIPNOT,
  group: 'inline',
  inline: true,
  atom: true,
  // Text and line breaks only: no footnote inside a footnote.
  content: '(text | hardBreak)*',
  parseHTML: () => [{ tag: 'span[data-dipnot]' }],
  // The hole keeps the text in copy and paste; on the page the node view below shows only the mark.
  renderHTML: ({ HTMLAttributes }) => ['span', mergeAttributes(HTMLAttributes, { 'data-dipnot': '' }), 0],
  addNodeView() {
    return () => {
      const dom = document.createElement('sup');
      dom.className = 'kazu-dipnot-isareti';
      const ad = document.createElement('span');
      ad.className = 'kazu-gizli';
      ad.textContent = `${yazim.dipnot.isaret} `;
      dom.appendChild(ad);
      return { dom, ignoreMutation: () => true };
    };
  },
  addKeyboardShortcuts() {
    return {
      'Mod-Alt-f': () => {
        const id = dipnotEkle(this.editor);
        if (id === null) return false;
        this.editor.view.dispatch(
          this.editor.state.tr.setMeta(DIPNOT_AC, { id, odakla: true } satisfies AcmaIstegi),
        );
        return true;
      },
      Enter: () => {
        const node = secili(this.editor.state);
        if (!node) return false;
        this.editor.view.dispatch(ac(this.editor.state.tr, node, true));
        return true;
      },
      Backspace: () => komsuyuSec(this.editor, -1),
      Delete: () => komsuyuSec(this.editor, 1),
    };
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          handleClickOn(view, _pos, node, nodePos, _event, direct) {
            if (!direct || node.type.name !== DIPNOT) return false;
            const sec = view.state.tr.setSelection(NodeSelection.create(view.state.doc, nodePos));
            view.dispatch(ac(sec, node, true));
            return true;
          },
          // Typing while a mark is selected goes after it instead of replacing the footnote.
          handleTextInput(view, _from, to, text) {
            if (!secili(view.state)) return false;
            const tr = view.state.tr.insertText(text, to);
            view.dispatch(tr.setSelection(TextSelection.create(tr.doc, to + text.length)));
            return true;
          },
        },
      }),
    ];
  },
});
