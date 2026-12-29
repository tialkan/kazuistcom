import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

/**
 * Runs eval/kurum where CI already runs tests: every quoted university rule (ADR-0050) must be found in its stored source.
 * Started as a program and not imported, for the reason given in danisman-olcum.test.ts.
 */
const kok = fileURLToPath(new URL('../../../../../../../', import.meta.url));

it('finds every quoted rule of content/kurum in its source text', () => {
  const r = spawnSync(process.execPath, ['--test', 'eval/kurum/kurum.test.ts'], {
    cwd: kok,
    encoding: 'utf8',
  });
  expect(r.status, `${r.stdout}${r.stderr}`).toBe(0);
  expect(r.stdout).toMatch(/pass [1-9]/);
}, 120_000);
