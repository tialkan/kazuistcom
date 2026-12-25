'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { EditorContent, Node, useEditor, useEditorState, type JSONContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { AltSimge, UstSimge } from './simge.ts';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';

const D = yazim.dipnot;

/** A footnote has no blocks of its own; several paragraphs (Enter or paste) are kept as lines of the one note. */
const Belge = Node.create({ name: 'doc', topNode: true, content: 'paragraph+' });
const satirlar = (json: JSONContent): JSONContent[] =>
  (json.content ?? []).flatMap((p, i) => [...(i ? [{ type: 'hardBreak' }] : []), ...(p.content ?? [])]);

/**
 * The text of one footnote, edited above the page so that nothing lies over the writing. Every change goes straight
 * into the draft, where it is saved and can be undone like any other change.
 */
export function DipnotCubugu({
  sira,
  icerik,
  odak,
  onDegisti,
  onDon,
  onSil,
}: {
  sira: number;
  /** The note's inline content as the draft holds it. */
  icerik: JSONContent[];
  /** Raised each time the student asks to write in the note; 0 shows it without taking the focus. */
  odak: number;
  onDegisti: (icerik: JSONContent[]) => void;
  onDon: () => void;
  onSil: () => void;
}) {
  const degisti = useRef(onDegisti);
  useEffect(() => {
    degisti.current = onDegisti;
  });
  const ad = D.baslik.replace('{n}', String(sira));
  const belge = () => ({ type: 'doc', content: [{ type: 'paragraph', content: icerik }] });
  // Only ever rendered after a click or a key press, never on the server: the field exists in the first render.
  const editor = useEditor({
    immediatelyRender: true,
    extensions: [
      Belge,
      StarterKit.configure({
        document: false,
        heading: false,
        blockquote: false,
        bulletList: false,
        orderedList: false,
        listItem: false,
        listKeymap: false,
        codeBlock: false,
        horizontalRule: false,
        trailingNode: false,
      }),
      UstSimge,
      AltSimge,
      Placeholder.configure({ placeholder: D.yerTutucu }),
    ],
    content: belge(),
    onUpdate: ({ editor: e }) => degisti.current(satirlar(e.getJSON())),
    editorProps: {
      attributes: {
        class: 'kazu-dipnot__metin',
        lang: 'tr',
        spellcheck: 'true',
        role: 'textbox',
        'aria-multiline': 'true',
      },
    },
  });
  const italik = useEditorState({ editor, selector: ({ editor: e }) => !!e?.isActive('italic') });
  useEffect(() => {
    editor?.view.dom.setAttribute('aria-label', D.alan.replace('{n}', String(sira)));
  }, [editor, sira]);
  // The draft changed under the note (undo, another copy opened): show what it holds now.
  useEffect(() => {
    if (!editor || JSON.stringify(satirlar(editor.getJSON())) === JSON.stringify(icerik)) return;
    editor.commands.setContent(
      { type: 'doc', content: [{ type: 'paragraph', content: icerik }] },
      { emitUpdate: false },
    );
  }, [editor, icerik]);
  useLayoutEffect(() => {
    if (!editor || !odak) return;
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    editor.view.focus();
  }, [editor, odak]);

  return (
    <section
      className="kazu-dipnot"
      aria-label={ad}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onDon();
      }}
    >
      <span className="kazu-dipnot__no" aria-hidden="true">
        {ad}
      </span>
      <EditorContent editor={editor} className="kazu-dipnot__alan" />
      <div className="kazu-dipnot__eylem">
        <button
          type="button"
          className="kazu-ikincil"
          aria-pressed={!!italik}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          {D.italik}
        </button>
        <button type="button" className="kazu-ikincil" onClick={onDon}>
          {D.don}
        </button>
        <button type="button" className="kazu-ikincil" onClick={onSil}>
          {D.sil}
        </button>
      </div>
    </section>
  );
}
