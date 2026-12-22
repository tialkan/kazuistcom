import { afterEach, expect, it, vi } from 'vitest';

const catalog = vi.hoisted(() => ({ calls: 0, failures: 1 }));
vi.mock('@/app/(kabuk)/_hukuki/yukle', () => ({
  kazuistOrtami: () => 'development',
  hukukiMetin: () => ({ fm: { version: '2026-10-27.1', status: 'taslak' }, ham: '' }),
}));

import { PgBillingStore } from '@kazuist/ledger/billing';
import { getBillingService, setBillingService } from '../context.ts';

const dummy = {
  DATABASE_URL: 'postgres://dummy.invalid/none',
  IYZICO_API_KEY: 'dummy',
  IYZICO_SECRET_KEY: 'dummy',
  IYZICO_MERCHANT_ID: 'dummy',
  BETTER_AUTH_SECRET: 'dummy',
  BETTER_AUTH_URL: 'https://k.test',
};

afterEach(() => {
  setBillingService(undefined);
  vi.restoreAllMocks();
});

it('tries the price catalog again after the database was unreachable at the first request', async () => {
  vi.spyOn(PgBillingStore.prototype, 'ensureCatalog').mockImplementation(async () => {
    catalog.calls++;
    if (catalog.calls <= catalog.failures) throw new Error('connection refused');
  });
  await expect(getBillingService(dummy)).rejects.toThrow('connection refused');
  const service = await getBillingService(dummy);
  expect(await getBillingService(dummy)).toBe(service);
  // Checked once more after the failure, then never again.
  expect(catalog.calls).toBe(2);
});
