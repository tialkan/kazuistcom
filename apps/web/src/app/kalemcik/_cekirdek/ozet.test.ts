import { describe, expect, it } from 'vitest';
import { mesajSec, ozetle, tonlar } from './ozet.ts';

describe('mesajSec', () => {
  it('writes the title of a project as it is, whatever characters it has', () => {
    const o = ozetle(
      {
        targetWords: 1000,
        currentWords: 100,
        deadline: '2027-01-10',
        createdOn: '2026-11-07',
        recentLogs: [],
      },
      '2026-11-07',
    );
    const tohum = tonlar.iyi.mesajlar.findIndex((m) => m.siz.includes('{calisma}'));
    expect(tohum).toBeGreaterThanOrEqual(0);
    const ad = "Ceza $& {gunluk} $' notu";
    expect(mesajSec('iyi', 'siz', o, ad, tohum)).toContain(ad);
  });
});
