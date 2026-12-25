import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Runs eval/danisman where CI already runs tests: a change to the filter, the masking or the prompt text shows up
 * against the 30 drafts without a key. The scripts are started as programs and not imported, because the web image is
 * built without `eval` (.dockerignore) while its type check covers this folder.
 */
const kok = fileURLToPath(new URL('../../../../../../../', import.meta.url));
const node = (...arg: string[]) => {
  const r = spawnSync(process.execPath, arg, { cwd: kok, encoding: 'utf8' });
  return { kod: r.status, cikti: `${r.stdout}${r.stderr}` };
};

describe('eval/danisman', () => {
  it('has 30 drafts, 54 defects and 18 blockers, and the filter treats the recorded answers as before', () => {
    const { kod, cikti } = node('eval/danisman/olc.ts');
    expect(cikti).toContain('30 örnek, 54 kusur, 18 engelleyici');
    expect(cikti).toContain('kayıtlı örnekte beklendiği gibi davrandı');
    expect(kod, cikti).toBe(0);
  }, 60_000);

  it('passes its own tests, none of which reaches the network', () => {
    const { kod, cikti } = node('--test', 'eval/danisman/danisman.test.ts');
    expect(kod, cikti).toBe(0);
    expect(cikti).toMatch(/pass [1-9]/);
  }, 120_000);
});
