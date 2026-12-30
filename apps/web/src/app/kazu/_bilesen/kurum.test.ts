import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KURUM, kurumOku, kurumVerisi, kurumYaz } from './kurum.ts';

/** The choice of the university, kept in this browser only. */
describe('the stored choice', () => {
  const depo = new Map<string, string>();
  beforeEach(() => {
    depo.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => depo.get(k) ?? null,
      setItem: (k: string, v: string) => void depo.set(k, v),
      removeItem: (k: string) => void depo.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('comes back as it was chosen, and an emptied one leaves no entry', () => {
    kurumYaz({ universite: 'Ankara Üniversitesi', enstitu: ' Sosyal Bilimler Enstitüsü ', anabilimDali: '' });
    expect(kurumOku()).toEqual({ universite: 'Ankara Üniversitesi', enstitu: 'Sosyal Bilimler Enstitüsü' });
    kurumYaz({});
    expect(depo.has(KURUM)).toBe(false);
  });
  it('a broken or foreign record is no choice', () => {
    for (const ham of ['{', 'null', '[1]', '{"universite":5,"x":"y"}']) {
      depo.set(KURUM, ham);
      expect(kurumOku()).toEqual({});
    }
  });
  it('blocked storage is no error', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(kurumOku()).toEqual({});
    expect(() => kurumYaz({ universite: 'X' })).not.toThrow();
  });
  it('nothing is asked while the data are missing', () => expect(kurumVerisi()).toBeNull());
});
