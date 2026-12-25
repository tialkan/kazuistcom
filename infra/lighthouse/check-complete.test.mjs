import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { LIMITS, problems } from './check-complete.mjs';

const config = JSON.parse(readFileSync(join(import.meta.dirname, 'lighthouserc.json'), 'utf8'));
const { url: urls, numberOfRuns } = config.ci.collect;
const KAZU = 'http://localhost:3000/kazu';

const report = (url) => ({
  requestedUrl: url,
  finalUrl: url,
  categories: { performance: { score: 0.95 }, accessibility: { score: 1 } },
  audits: Object.fromEntries(Object.keys(LIMITS).map((id) => [id, { numericValue: 0 }])),
});
const complete = () => urls.flatMap((u) => Array.from({ length: numberOfRuns }, () => report(u)));
const checked = urls.flatMap((url) =>
  Object.entries(LIMITS).map(([auditId, expected]) => ({ url, auditId, expected, level: 'error' })),
);
/** The complete set with the first /kazu report changed. */
const changed = (change) => {
  const all = complete();
  Object.assign(
    all.find((r) => r.requestedUrl === KAZU),
    change,
  );
  return all;
};

test('a complete set has no problem', () => assert.deepEqual(problems(config, complete(), checked), []));

const noReport = complete().filter((r) => r.requestedUrl !== KAZU);
const noLcp = changed({ audits: { ...report(KAZU).audits, 'largest-contentful-paint': { score: null } } });
const warnOnly = checked.map((a) => ({ ...a, level: 'warn' }));
const loosened = checked.map((a) => ({ ...a, expected: a.expected * 2 }));
const unlisted = { ci: { collect: { numberOfRuns, url: urls.filter((u) => u !== KAZU) } } };

for (const [name, args, message] of [
  ['no report at all', [config, [], checked], /0 of 3 runs/],
  ['a page without a report', [config, noReport, checked], /\/kazu: 0 of 3 runs/],
  ['one run is missing', [config, complete().slice(1), checked], /2 of 3 runs/],
  ['a run without LCP', [config, noLcp, checked], /no value for largest-contentful-paint/],
  ['a redirect', [config, changed({ finalUrl: 'http://localhost:3000/giris' }), checked], /ended at .*giris/],
  ['a page that failed to load', [config, changed({ runtimeError: { code: 'NO_FCP' } }), checked], /NO_FCP/],
  ['a limit that only warns', [config, complete(), warnOnly], /not checked against 2500 as an error/],
  ['a loosened limit', [config, complete(), loosened], /not checked against 2500 as an error/],
  ['/kazu taken off the list', [unlisted, complete(), checked], /\/kazu: not in the list/],
])
  test(`${name} is a failure`, () => assert.match(problems(...args).join('\n'), message));
