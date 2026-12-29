/**
 * The schema of the /kazu editor, in one place: the desk and the tests use the same list, so a node or mark that the
 * editor can hold and the Word export cannot write fails a test.
 */
import StarterKit from '@tiptap/starter-kit';
import Placeholder, { type PlaceholderOptions } from '@tiptap/extension-placeholder';
import UniqueID from '@tiptap/extension-unique-id';
import { BaslikKisayollari, BASLIKLAR, seviye } from './baslik.ts';
import { Dipnot } from './dipnot.ts';
import { KIMLIKLI } from './kimlik.ts';
import { AltSimge, UstSimge } from './simge.ts';

export const eklentiler = (yerTutucu: PlaceholderOptions['placeholder'] = '') => [
  StarterKit.configure({ heading: { levels: BASLIKLAR.map(seviye) } }),
  BaslikKisayollari,
  UstSimge,
  AltSimge,
  Dipnot,
  UniqueID.configure({ types: KIMLIKLI }),
  Placeholder.configure({ placeholder: yerTutucu, showOnlyCurrent: typeof yerTutucu === 'string' }),
];
