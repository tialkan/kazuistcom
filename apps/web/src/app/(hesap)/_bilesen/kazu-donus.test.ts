import { expect, it } from 'vitest';
import { kazuDonusu } from './kazu-donus.ts';

it('leads back only to the two pages of Kazu, whatever the header says', () => {
  expect(kazuDonusu('https://kazuist.com/kazu')).toBe('/kazu#devam');
  expect(kazuDonusu('https://kazuist.com/kazu/yol?x=1')).toBe('/kazu/yol');
  // A foreign address cannot carry anything of its own into the link.
  expect(kazuDonusu('https://kotu.example/kazu')).toBe('/kazu#devam');
  for (const r of [
    null,
    '',
    '/kazu',
    '//kotu.example',
    '/\\\\kotu.example',
    'javascript:alert(1)',
    'https://kotu.example/kazu/../giris',
    'https://kazuist.com/kazuist',
    'https://kazuist.com/hesap',
  ])
    expect(kazuDonusu(r), String(r)).toBeNull();
});
