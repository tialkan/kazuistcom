import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KURALLAR, LISTE } from '../../../../../../content/kurum/index.ts';
import { enstituyle, KURUM, kurumdan, kurumOku, kurumYaz, listede, universiteAra } from './kurum.ts';

const u = LISTE.universiteler.find((x) => x.kural && KURALLAR[x.kural]);
if (!u) throw new Error('no university was read');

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
    const k = kurumdan(u, 'Bir Enstitü');
    expect(kurumYaz(k)).toBe(true);
    expect(kurumOku()).toEqual({ universite: u.id, ad: u.ad, tur: u.tur, enstitu: 'Bir Enstitü' });
    expect(enstituyle(k)).toEqual(kurumdan(u));
    kurumYaz({});
    expect(depo.has(KURUM)).toBe(false);
  });
  it('a broken, incomplete or foreign record is no choice', () => {
    for (const ham of ['{', 'null', '[1]', '{"universite":5}', '{"universite":"a","ad":"A","tur":"x"}']) {
      depo.set(KURUM, ham);
      expect(kurumOku()).toEqual({});
    }
  });
  it('blocked storage is said and is no error', () => {
    const kapali = () => {
      throw new Error('blocked');
    };
    vi.stubGlobal('localStorage', { getItem: kapali, setItem: kapali });
    expect(kurumOku()).toEqual({});
    expect(kurumYaz(kurumdan(u))).toBe(false);
  });
});

describe('finding a university', () => {
  const paket = { LISTE } as Parameters<typeof listede>[0];
  const bul = (s: string) => universiteAra(LISTE.universiteler, s);
  it('goes by the id, and by the name when the id is gone', () => {
    expect(listede(paket, kurumdan(u))).toBe(u);
    expect(listede(paket, { ...kurumdan(u), universite: 'gone' })).toBe(u);
    expect(listede(paket, { universite: 'gone', ad: 'Gone', tur: 'kktc' })).toBeNull();
  });
  it('takes any case, keyboard and order of words, and the short name', () => {
    for (const s of [
      'İSTANBUL TEKNİK',
      'istanbul teknik',
      'ISTANBUL TEKNIK',
      'teknik istanbul',
      'itü',
      'ITU',
    ])
      expect(bul(s)[0]?.id, s).toBe('itu');
    expect(bul('ankara')[0]?.ad).toBe('ANKARA ÜNİVERSİTESİ');
  });
  it('finds every university by its whole name, and nothing for an empty or strange one', () => {
    for (const x of LISTE.universiteler) expect(bul(x.ad), x.ad).toContain(x);
    expect(bul('  ')).toEqual([]);
    expect(bul('zzzz')).toEqual([]);
  });
});
