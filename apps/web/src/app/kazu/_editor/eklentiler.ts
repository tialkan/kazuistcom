/**
 * The schema of the /kazu editor, in one place: the desk and the tests use the same list, so a node or mark that the
 * editor can hold and the Word export cannot write fails a test.
 */
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import UniqueID from '@tiptap/extension-unique-id';
import { Dipnot } from './dipnot.ts';
import { KIMLIKLI } from './kimlik.ts';

export const eklentiler = (yerTutucu = '') => [
  StarterKit.configure({ heading: { levels: [2, 3] } }),
  Dipnot,
  UniqueID.configure({ types: KIMLIKLI }),
  Placeholder.configure({ placeholder: yerTutucu }),
];
