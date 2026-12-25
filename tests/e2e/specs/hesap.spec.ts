import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Sign up and sign in (gate "giris calisir", plan 10.1). The API flow runs through the real Better Auth
 * handler and Postgres; the UI flow checks that /kayit and /giris offer the forms a user needs.
 * Each run uses a fresh example.invalid address, so no real person data is created.
 */
const password = `kalite-${Math.random().toString(36).slice(2)}-Parola1`;
const email = () => `kalite-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.invalid`;

/**
 * Better Auth and withAuth accept cookie writes only from our own origin (plan 5.6/3). A distinct
 * documentation-range client IP keeps repeated local runs out of one per-IP auth bucket; behind Traefik
 * the proxy overwrites the header.
 */
const origin = (baseURL: string | undefined) => ({
  origin: new URL(baseURL ?? 'http://localhost:3300').origin,
  'x-real-ip': `203.0.113.${Math.floor(Math.random() * 250) + 1}`,
});

test.describe('account API flow', () => {
  test('sign up, read /v1/me, sign out, sign in again; session cookie attributes', async ({
    page,
    baseURL,
    context,
  }) => {
    const headers = origin(baseURL);
    const address = email();

    const up = await page.request.post('/api/auth/sign-up/email', {
      headers,
      data: { email: address, password, name: 'Kalite Deneme' },
    });
    expect(up.status(), await up.text()).toBe(200);

    const me = await page.request.get('/api/v1/me');
    expect(me.status()).toBe(200);
    expect((await me.json()).email).toBe(address);

    const cookies = await context.cookies();
    const session = cookies.find((c) => /session_token$/.test(c.name));
    expect(session, `session cookie among ${cookies.map((c) => c.name).join(', ')}`).toBeTruthy();
    expect(session?.httpOnly).toBe(true);
    expect(session?.sameSite).toBe('Lax');
    test.info().annotations.push({
      type: 'cookies',
      description: cookies
        .map((c) => `${c.name} httpOnly=${c.httpOnly} secure=${c.secure} sameSite=${c.sameSite}`)
        .join('; '),
    });

    const out = await page.request.post('/api/auth/sign-out', { headers, data: {} });
    expect(out.status()).toBe(200);
    expect((await page.request.get('/api/v1/me')).status()).toBe(401);

    const wrong = await page.request.post('/api/auth/sign-in/email', {
      headers,
      data: { email: address, password: [...password].reverse().join('') },
    });
    expect(wrong.status()).toBe(401);

    const inAgain = await page.request.post('/api/auth/sign-in/email', {
      headers,
      data: { email: address, password },
    });
    expect(inAgain.status()).toBe(200);
    expect((await (await page.request.get('/api/v1/me')).json()).email).toBe(address);
  });

  test('a short password is refused (minPasswordLength 10)', async ({ page, baseURL }) => {
    const r = await page.request.post('/api/auth/sign-up/email', {
      headers: origin(baseURL),
      data: { email: email(), password: 'kisa1', name: 'Kalite' },
    });
    expect(r.status()).toBe(400);
  });
});

/** Mailpit of infra/docker-compose.dev.yml (HTTP API); the server under test sends its mail there. */
const mailpit = process.env.KAZUIST_E2E_MAILPIT_URL ?? 'http://127.0.0.1:8025';

/** The newest 6 digit code mailed to `to`. */
async function kod(page: Page, to: string): Promise<string> {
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
async function ihlalYok(page: Page) {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual(
    [],
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test.describe('address check after sign up', () => {
  test('a common password is refused with advice; a mistyped address is corrected and verified', async ({
    page,
    baseURL,
    context,
  }) => {
    const reachable = await page.request.get(`${mailpit}/api/v1/messages?limit=1`).then(
      (r) => r.ok(),
      () => false,
    );
    // In CI Mailpit always runs, so an unreachable one is a failure there, not a skip.
    test.skip(!process.env.CI && !reachable, 'Mailpit is not running');
    await context.setExtraHTTPHeaders({ 'x-real-ip': origin(baseURL)['x-real-ip'] });
    const wrong = email();
    const right = email();

    await page.goto('/kayit');
    await page.getByLabel('E-posta').fill(wrong);
    await page.getByLabel('Parola').fill('qwertyuiop');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Hesap oluştur' }).click();
    await expect(page.getByText('Bu parola çok yaygın')).toBeVisible();
    await page.getByLabel('Parola').fill(password);
    await page.getByRole('button', { name: 'Hesap oluştur' }).click();

    // The address is shown at once, so the mistake is noticed here.
    await expect(page.getByText(`${wrong} adresine 6 haneli bir kod gönderdik`)).toBeVisible();
    // The account exists, so the page no longer asks to create one.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('E-posta adresinizi doğrulayın');
    await ihlalYok(page);
    await page.getByRole('button', { name: 'Adresi düzeltin' }).click();
    await page.getByLabel('Doğru e-posta adresiniz').fill(right);
    await ihlalYok(page);
    await page.getByRole('button', { name: 'Bu adrese kod gönderin' }).click();
    await page.getByLabel('Doğrulama kodu').fill(await kod(page, right));
    await page.getByRole('button', { name: 'Doğrulayın' }).click();
    await expect(page.getByText(`E-posta adresiniz doğrulandı: ${right}`)).toBeVisible();
    expect((await (await page.request.get('/api/v1/me')).json()).email).toBe(right);
    await page.getByRole('link', { name: 'Devam edin' }).click();
    await expect(page.getByRole('heading', { name: 'Hesabım' })).toBeVisible();
    await expect(page.getByText('E-posta adresiniz doğrulanmadı')).toHaveCount(0);
  });

  test('the check can be skipped; /hesap reminds and /kazu stays open', async ({
    page,
    baseURL,
    context,
  }) => {
    await context.setExtraHTTPHeaders({ 'x-real-ip': origin(baseURL)['x-real-ip'] });
    const address = email();
    await page.goto('/kayit');
    await page.getByLabel('E-posta').fill(address);
    await page.getByLabel('Parola').fill(password);
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Hesap oluştur' }).click();
    await page.getByRole('link', { name: 'Daha sonra doğrulayın' }).click();
    await expect(page.getByRole('heading', { name: 'E-posta adresiniz doğrulanmadı' })).toBeVisible();
    await ihlalYok(page);
    await page.getByRole('link', { name: 'Adresi doğrulayın veya düzeltin' }).click();
    await expect(page.getByText(`Hesabınızdaki adres: ${address}`)).toBeVisible();
    await ihlalYok(page);
    await page.goto('/kazu');
    await expect(page.getByRole('button', { name: 'Yazmaya başla' })).toBeVisible();
  });
});

test.describe('account UI flow', () => {
  test('/kayit offers an e-mail and password form that creates the account', async ({ page }) => {
    await page.goto('/kayit');
    const address = email();
    await page.getByLabel(/e-posta/i).fill(address);
    await page
      .getByLabel(/parola/i)
      .first()
      .fill(password);
    // Registration requires the terms and privacy notice consent box (P7).
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /kayıt|hesap oluştur|devam/i }).click();
    await expect.poll(async () => (await page.request.get('/api/v1/me')).status()).toBe(200);
  });

  test('/giris offers an e-mail and password form', async ({ page }) => {
    await page.goto('/giris');
    await expect(page.getByLabel(/e-posta/i)).toBeVisible();
    await expect(page.getByLabel(/parola/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /giriş/i })).toBeVisible();
  });
});
