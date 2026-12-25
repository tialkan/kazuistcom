import type { Page } from '@playwright/test';

/** Stops every request that leaves our own origin and returns the list of them; a test expects it to stay empty. */
export async function outsideRequests(page: Page, baseURL: string | undefined): Promise<string[]> {
  const own = new URL(baseURL ?? 'http://localhost:3300').origin;
  const seen: string[] = [];
  await page.route(
    (url) => url.origin !== own,
    (route) => {
      seen.push(route.request().url());
      return route.abort();
    },
  );
  return seen;
}
