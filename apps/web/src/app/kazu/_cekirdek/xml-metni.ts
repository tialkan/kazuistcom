/** What XML 1.0 has no place for, not even as an entity: control characters, U+FFFE, U+FFFF and half surrogates. */
const GECERSIZ = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

/**
 * Text as a Word file can hold it. Such characters come in with pasted text (some PDF readers put U+FFFE where a line was
 * broken) and one of them makes the whole file invalid. A line or page break of an old word processor (U+000B, U+000C)
 * becomes a space, so that two words do not join. Everything valid, emoji and superscripts included, is left alone.
 */
export const xmlMetni = (s: string): string =>
  s.replace(GECERSIZ, (k) => (k === '\u000b' || k === '\u000c' ? ' ' : ''));
