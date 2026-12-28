/**
 * Runs after `lhci autorun`. Lighthouse CI only judges the reports it finds: a page without a report, a page that was
 * redirected and a rule whose URL pattern matches nothing all pass in silence. Here each of them is a failure, because
 * a measurement that could not be taken has not passed (docs/uzmanlik/kalite-guvenlik.md, gate row 12).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Pages that must be in the list, and the limits that must stop the release there. */
export const REQUIRED = ['/kazu', '/kazu/yol', '/kazu/konu'];
export const LIMITS = { 'largest-contentful-paint': 2500, 'cumulative-layout-shift': 0.1 };

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));

/** Problems of one run set: the config, the Lighthouse reports and the assertion results LHCI saved. */
export function problems(config, reports, assertions) {
  const out = [];
  const { url: urls, numberOfRuns } = config.ci.collect;
  for (const path of REQUIRED)
    if (!urls.some((u) => new URL(u).pathname === path)) out.push(`${path}: not in the list of pages`);

  for (const url of urls) {
    const runs = reports.filter((r) => r.requestedUrl === url);
    if (runs.length !== numberOfRuns)
      out.push(`${url}: ${runs.length} of ${numberOfRuns} runs have a report`);
    for (const r of runs) {
      if (r.runtimeError) out.push(`${url}: ${r.runtimeError.code}`);
      if (r.finalUrl !== url) out.push(`${url}: ended at ${r.finalUrl}`);
      for (const id of Object.keys(LIMITS))
        if (!Number.isFinite(r.audits?.[id]?.numericValue)) out.push(`${url}: no value for ${id}`);
      for (const id of ['performance', 'accessibility'])
        if (!Number.isFinite(r.categories?.[id]?.score)) out.push(`${url}: no ${id} score`);
    }
    if (!REQUIRED.includes(new URL(url).pathname)) continue;
    for (const [id, limit] of Object.entries(LIMITS))
      if (
        !assertions.some(
          (a) => a.url === url && a.auditId === id && a.level === 'error' && a.expected <= limit,
        )
      )
        out.push(`${url}: ${id} was not checked against ${limit} as an error`);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? '.lighthouseci';
  const config = read(process.argv[3] ?? join(import.meta.dirname, 'lighthouserc.json'));
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^lhr-\d+\.json$/.test(f)) : [];
  const reports = files.map((f) => read(join(dir, f)));
  const results = join(dir, 'assertion-results.json');
  for (const r of reports) {
    const [lcp, cls] = Object.keys(LIMITS).map((id) => r.audits?.[id]?.numericValue);
    console.log(`${r.requestedUrl} LCP ${Math.round(lcp)} ms, CLS ${cls?.toFixed(3)}`);
  }
  const found = problems(config, reports, existsSync(results) ? read(results) : []);
  for (const p of found) console.error(`FAILED ${p}`);
  if (found.length) process.exit(1);
  console.log(`${reports.length} runs, every page measured`);
}
