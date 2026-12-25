/** The accessibility gate shared by the page list and the pages in use. */
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, type TestInfo } from '@playwright/test';

/** The gate widths (CLAUDE.md "375, 768, 1440 px"; plan 15.3/9). */
export const WIDTHS = [375, 768, 1440] as const;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/**
 * No critical or serious violation and no horizontal overflow. Moderate and minor violations are attached to the
 * result and listed in docs/kalite/dalga-<n>.md. `state` names what is on the screen.
 */
export async function axeGate(page: Page, info: TestInfo, state: string) {
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const rows = result.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.length,
    target: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
  }));
  await info.attach(`axe ${state}.json`, {
    body: JSON.stringify(rows, null, 2),
    contentType: 'application/json',
  });
  for (const r of rows)
    info.annotations.push({ type: `axe-${r.impact}`, description: `${state}: ${r.id} x${r.nodes}` });

  // /kazu is a fixed layer that scrolls by itself (kazu.css), so the document never grows with it.
  const overflow = await page.evaluate(() =>
    Math.max(
      ...[document.documentElement, ...document.querySelectorAll('.kazu, .kazu-sayfa, .kazu-panel')].map(
        (e) => e.scrollWidth - e.clientWidth,
      ),
    ),
  );
  expect(overflow, `${state} horizontal overflow`).toBeLessThanOrEqual(0);
  const blocking = rows.filter((r) => r.impact === 'critical' || r.impact === 'serious');
  expect(blocking, `${state} critical or serious axe violations`).toEqual([]);
}
