/** Which footnote the desk is showing: it follows clicks, the keyboard and the selection in the text. */
import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Editor } from '@tiptap/react';
import { NodeSelection, type Transaction } from '@tiptap/pm/state';
import { DIPNOT, DIPNOT_AC, type AcmaIstegi } from './dipnot.ts';

export interface AcikDipnot {
  id: string;
  /** Raised each time the student asks to write in it; 0 only shows it. */
  odak: number;
}

export function useDipnot(editor: Editor | null) {
  const [acik, setAcik] = useState<AcikDipnot | null>(null);
  /** Rendered at once, so the note has the focus before the next key press arrives. */
  const yazmayaAc = useCallback(
    (id: string) => flushSync(() => setAcik((a) => ({ id, odak: (a?.odak ?? 0) + 1 }))),
    [],
  );
  useEffect(() => {
    if (!editor) return;
    const izle = ({ transaction }: { transaction: Transaction }) => {
      const istek = transaction.getMeta(DIPNOT_AC) as AcmaIstegi | undefined;
      if (istek) {
        if (istek.odakla) yazmayaAc(istek.id);
        else setAcik({ id: istek.id, odak: 0 });
        return;
      }
      // Changes made from the note itself arrive while the focus is there and must not close it.
      if (!transaction.selectionSet || !editor.isFocused) return;
      const s = editor.state.selection;
      setAcik(
        s instanceof NodeSelection && s.node.type.name === DIPNOT
          ? { id: String(s.node.attrs.id), odak: 0 }
          : null,
      );
    };
    editor.on('transaction', izle);
    return () => {
      editor.off('transaction', izle);
    };
  }, [editor, yazmayaAc]);
  return { acik, yazmayaAc, kapat: () => setAcik(null) };
}
