/**
 * The five heading levels of the desk. The stored document keeps level 2 for the top one, as every draft written so
 * far does, so "Başlık 1" is level 2 and "Başlık 5" is level 6.
 */
import { Extension } from '@tiptap/react';

export const BASLIKLAR = [1, 2, 3, 4, 5] as const;
export const seviye = (n: number) => (n + 1) as 2 | 3 | 4 | 5 | 6;

/**
 * Ctrl or Cmd, Alt and 1 to 5, as in Word. Tiptap would bind the digits to the stored levels, so this one runs first.
 * On Windows layouts where Ctrl+Alt is AltGr the browser types the character instead; the toolbar always works.
 */
export const BaslikKisayollari = Extension.create({
  name: 'baslikKisayollari',
  priority: 101,
  addKeyboardShortcuts() {
    return Object.fromEntries(
      BASLIKLAR.map((n) => [`Mod-Alt-${n}`, () => this.editor.commands.toggleHeading({ level: seviye(n) })]),
    );
  },
});
