import { describe, expect, it } from 'vitest';
import { gunCoz, SORMA_ARALIGI, yariyilSorulur } from './yariyil-gunu.ts';

const k = (gun: string, soruldu = gun, yariyil = 3) => ({ yariyil, gun, soruldu });

describe('whether the student is asked about the semester', () => {
  it('asks once of an older journey, and of one that came with another number', () => {
    expect(yariyilSorulur(null, 3, '2026-12-30')).toBe(true);
    expect(yariyilSorulur(k('2026-12-20', '2026-12-20', 2), 3, '2026-12-30')).toBe(true);
    expect(yariyilSorulur(k('', ''), 3, '2026-12-30')).toBe(true);
  });
  it('not again the next day when it was left unanswered', () => {
    expect(yariyilSorulur(k('', '2026-12-29'), 3, '2026-12-30')).toBe(false);
    expect(yariyilSorulur(k('2026-01-01', '2026-12-29'), 3, '2026-12-30')).toBe(false);
    expect(yariyilSorulur(k('', '2026-12-29'), 3, '2027-02-27')).toBe(true);
  });
  it('never twice on one day', () => {
    expect(yariyilSorulur(k('', '2026-12-30'), 3, '2026-12-30')).toBe(false);
    expect(yariyilSorulur(k('2026-01-01', '2026-12-30'), 3, '2026-12-30')).toBe(false);
  });
  it('again after the answer has grown old, and not when the clock was put back', () => {
    expect(SORMA_ARALIGI).toBe(60);
    expect(yariyilSorulur(k('2026-12-30'), 3, '2027-01-13')).toBe(false);
    expect(yariyilSorulur(k('2026-12-30'), 3, '2027-02-27')).toBe(false);
    expect(yariyilSorulur(k('2026-12-30'), 3, '2027-02-28')).toBe(true);
    expect(yariyilSorulur(k('2026-12-30'), 3, '2026-01-01')).toBe(false);
  });
  it('takes a foreign record for none', () => {
    for (const x of [null, '', '[]', '{"gun":"2026-12-30"}', 'yarım{']) expect(gunCoz(x)).toBeNull();
    expect(gunCoz('{"yariyil":3,"gun":"dün"}')).toEqual({ yariyil: 3, gun: '', soruldu: '' });
  });
});
