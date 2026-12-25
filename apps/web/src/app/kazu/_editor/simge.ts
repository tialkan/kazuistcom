/**
 * Superscript and subscript, kept from a paste so that "10⁶" does not turn into "106". There is no button for them: a
 * student formats in Word, and the desk only has to not lose what came from there.
 */
import { Mark } from '@tiptap/react';

const simge = (name: 'superscript' | 'subscript', tag: 'sup' | 'sub', dikey: 'super' | 'sub') =>
  Mark.create({
    name,
    // What is typed after "10⁶" is ordinary text again.
    inclusive: false,
    excludes: 'superscript subscript',
    parseHTML: () => [{ tag }, { style: `vertical-align=${dikey}` }],
    renderHTML: () => [tag, 0],
  });

export const UstSimge = simge('superscript', 'sup', 'super');
export const AltSimge = simge('subscript', 'sub', 'sub');
