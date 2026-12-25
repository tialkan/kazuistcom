import { describe, expect, it } from 'vitest';
import { durak, sonraki } from '../arac.ts';

const acik = [false, false, false, false];
const kapali = [true, false, true, false];

describe('formatting toolbar keyboard (WAI-ARIA toolbar)', () => {
  it('moves with the arrows, Home and End, and wraps around', () => {
    expect(sonraki('ArrowRight', 0, acik)).toBe(1);
    expect(sonraki('ArrowRight', 3, acik)).toBe(0);
    expect(sonraki('ArrowLeft', 0, acik)).toBe(3);
    expect(sonraki('Home', 2, acik)).toBe(0);
    expect(sonraki('End', 0, acik)).toBe(3);
  });

  it('skips the tools that are switched off', () => {
    expect(sonraki('ArrowRight', 1, kapali)).toBe(3);
    expect(sonraki('ArrowLeft', 1, kapali)).toBe(3);
    expect(sonraki('Home', 3, kapali)).toBe(1);
    expect(sonraki('ArrowRight', 0, [true, true])).toBeNull();
  });

  it('leaves every other key to the page', () => {
    for (const t of ['Tab', 'Enter', ' ', 'ArrowDown', 'a']) expect(sonraki(t, 0, acik), t).toBeNull();
  });

  it('keeps one tab stop on a usable tool, and none when all are off', () => {
    expect(durak(acik, 2)).toBe(2);
    expect(durak(kapali, 2)).toBe(1);
    expect(durak([true, true], 0)).toBe(-1);
  });
});
