import { expect, type Page } from '@playwright/test';

/** Mailpit of infra/docker-compose.dev.yml (HTTP API); the server under test sends its mail there. */
export const mailpit = process.env.KAZUIST_E2E_MAILPIT_URL ?? 'http://127.0.0.1:8025';

/** The newest 6 digit code mailed to `to`. */
export async function kod(page: Page, to: string): Promise<string> {
  let code = '';
  await expect
    .poll(async () => {
      // Newest first (Mailpit GET /api/v1/messages).
      const r = await page.request.get(`${mailpit}/api/v1/messages?limit=200`);
      const { messages } = (await r.json()) as { messages: { To: { Address: string }[]; Snippet: string }[] };
      const m = messages.find((x) => x.To.some((t) => t.Address === to));
      code = /\b\d{6}\b/.exec(m?.Snippet ?? '')?.[0] ?? '';
      return code;
    })
    .toMatch(/^\d{6}$/);
  return code;
}

/** Proves the address of the account signed in on this page: a copy in the account needs it. */
export async function adresiDogrula(page: Page, email: string, baseURL: string | undefined): Promise<void> {
  const headers = {
    origin: new URL(baseURL ?? 'http://localhost:3300').origin,
    'x-real-ip': `192.0.2.${Math.floor(Math.random() * 250) + 1}`,
  };
  const gonder = await page.request.post('/api/auth/email-otp/send-verification-otp', {
    headers,
    data: { email, type: 'email-verification' },
  });
  expect(gonder.status(), await gonder.text()).toBe(200);
  const onay = await page.request.post('/api/auth/email-otp/verify-email', {
    headers,
    data: { email, otp: await kod(page, email) },
  });
  expect(onay.status(), await onay.text()).toBe(200);
}
