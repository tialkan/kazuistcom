import { expect, it } from 'vitest';
import { YOL_ANAHTARI } from '../kazu/_bilesen/yol-anahtari.ts';
import { ESKI_ANAHTAR, VT_ADI } from '../kazu/_editor/depo.ts';
import { KUYRUK_ANAHTARI } from '../kazu/_editor/taslak-kaydi.ts';
import { TASLAKLAR, VT, YOL } from './kayitli.ts';

it('looks for the records under the names /kazu writes them', () => {
  expect(YOL).toBe(YOL_ANAHTARI);
  expect([...TASLAKLAR]).toEqual([ESKI_ANAHTAR, KUYRUK_ANAHTARI]);
  expect(VT).toBe(VT_ADI);
});
