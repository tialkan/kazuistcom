import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const oku = (yol: string) => readFileSync(fileURLToPath(new URL(yol, import.meta.url)));
const DOSYALAR = ['./layout.tsx', './_karsilama/karsilama.css', '../../../../packages/ui/src/fonts.css'];

it('names every font with the version of its content, because browsers keep it for a year', () => {
  let n = 0;
  for (const dosya of DOSYALAR)
    for (const [, yol = '', v] of oku(dosya)
      .toString()
      .matchAll(/['"](\/fonts\/[^'"?]+)(?:\?v=(\w+))?['"]/g)) {
      n++;
      const ozet = createHash('sha256')
        .update(oku(`../../public${yol}`))
        .digest('hex');
      expect(v, `${dosya}: ${yol}`).toBe(ozet.slice(0, 8));
    }
  expect(n).toBe(11);
});
