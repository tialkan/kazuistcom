import { describe, expect, it } from 'vitest';
import { restore, scrub, scrubParts, type NameSpan } from '../src/pii.ts';

/** A recogniser that names these places, in the order given. */
const yerler = (...s: [string, string?][]) => ({
  find: (t: string): NameSpan[] =>
    s.map(([m, label]) => ({
      start: t.indexOf(m),
      end: t.indexOf(m) + m.length,
      ...(label ? { label } : {}),
    })),
});

describe('spans that overlap', () => {
  it('are hidden as one: no part of either is left standing', async () => {
    const t = 'Sonra Tahire Zorbey bana belgeyi gösterdi.';
    for (const s of [
      yerler(['Sonra Tahire'], ['Tahire Zorbey']),
      yerler(['Tahire Zorbey'], ['Sonra Tahire']),
      yerler(['Sonra Tahire Zorbey'], ['Tahire'], ['Zorbey']),
    ]) {
      const r = await scrub(t, s);
      expect(r.text).toBe('[KİŞİ-1] bana belgeyi gösterdi.');
      expect(restore(r.text, r.mapping)).toBe(t);
    }
  });

  it('that only touch or stand apart keep a label each', async () => {
    const r = await scrub('Tahire Zorbey geldi.', yerler(['Tahire'], [' Zorbey']));
    expect(r.text).toBe('[KİŞİ-1][KİŞİ-2] geldi.');
  });

  it('take the label of the longest', async () => {
    const r = await scrub(
      'Zorbey Lale Sokak No 3 adresi',
      yerler(['Zorbey Lale'], ['Lale Sokak No 3', 'ADRES']),
    );
    expect(r.text).toBe('[ADRES-1] adresi');
  });

  it('a name inside an address or a number hides all of it, not a piece that breaks its shape', async () => {
    const t = 'Bana tahire.zorbey@ornek.com adresinden yazdı.';
    const r = await scrub(t, yerler(['zorbey']));
    expect(r.text).toBe('Bana [E-POSTA-1] adresinden yazdı.');
    expect(restore(r.text, r.mapping)).toBe(t);
  });
});

it('a recogniser sees every part, cleaned like the one it is asked about', async () => {
  const gelen: (readonly string[] | undefined)[] = [];
  await scrubParts(['a\u200bb', 'c\u0001d'], {
    find: (_t, parts) => {
      gelen.push(parts);
      return [];
    },
  });
  expect(gelen).toEqual([
    ['ab', 'cd'],
    ['ab', 'cd'],
  ]);
});

it('no part, no error', async () => {
  expect((await scrubParts([])).parts).toEqual([]);
});
