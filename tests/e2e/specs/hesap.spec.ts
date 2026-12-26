import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { kod, mailpit } from './_eposta.ts';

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

const kosulKutusu = (page: Page) =>
  page.getByRole('checkbox', { name: 'Kullanım koşullarını kabul ediyorum, 18 yaşını doldurdum.' });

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
    await page.getByRole('textbox', { name: 'E-posta' }).fill(wrong);
    await page.getByLabel('Parola').fill('qwertyuiop');
    await kosulKutusu(page).check();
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
    await page.getByRole('textbox', { name: 'E-posta' }).fill(address);
    await page.getByLabel('Parola').fill(password);
    await kosulKutusu(page).check();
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

test.describe('closing the account', () => {
  test('the page says until when it can be undone; a sign in code offers the account back', async ({
    page,
    baseURL,
    context,
  }) => {
    const headers = origin(baseURL);
    await context.setExtraHTTPHeaders({ 'x-real-ip': headers['x-real-ip'] });
    const address = email();
    const up = await page.request.post('/api/auth/sign-up/email', {
      headers,
      data: { email: address, password, name: 'Kalite Deneme' },
    });
    expect(up.status(), await up.text()).toBe(200);
    await page.goto('/hesap/verilerim');
    await expect(page.getByText('verileriniz 14 gün sonra silinir')).toBeVisible();
    // The export leaves the KVKK applications out, and the page says so (gizlilik 4).
    await expect(page.getByText('KVKK başvurularınız ve yalnız tarayıcınızda duran')).toBeVisible();
    const file = (await (await page.request.get('/api/v1/me/export?format=json')).json()) as object;
    expect(Object.keys(file).filter((k) => /kvkk/i.test(k))).toEqual([]);
    await ihlalYok(page);
    await page.getByRole('checkbox', { name: 'Hesabımın kapatılacağını' }).check();
    await page.getByRole('button', { name: 'Hesabımı sil' }).click();
    await expect(page.getByText('o güne kadar giriş sayfasında')).toBeVisible();
    await ihlalYok(page);

    const kodla = async () => {
      await page.goto('/giris');
      await page.getByRole('textbox', { name: 'E-posta' }).fill(address);
      await page.getByLabel('Parola').fill(password);
      await page.getByRole('button', { name: 'Giriş yap', exact: true }).click();
      await expect(page.getByText('Bu hesap kapatılmış.')).toBeVisible();
      await page.getByRole('button', { name: 'Parola yerine tek kullanımlık kod isteyin' }).click();
      await expect(page.getByText('Kodu gönderdik.')).toBeVisible();
      await page.getByLabel('Tek kullanımlık kod').fill(await kod(page, address));
      await page.getByRole('button', { name: 'Kodu doğrulayın' }).click();
      await expect(page.getByRole('heading', { name: 'Hesabınız kapatılmış' })).toBeVisible();
    };
    await kodla();
    await ihlalYok(page);
    // Saying no changes nothing.
    await page.getByRole('button', { name: 'Kapalı kalsın' }).click();
    await expect(page.getByText('Hesabınız kapalı kaldı.')).toBeVisible();
    expect((await page.request.get('/api/v1/me')).status()).toBe(401);

    await kodla();
    await page.getByRole('button', { name: 'Hesabı geri açın' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Hesabım' })).toBeVisible();
    expect((await (await page.request.get('/api/v1/me')).json()).email).toBe(address);
  });
});

test.describe('account UI flow', () => {
  test('/kayit offers an e-mail and password form that creates the account', async ({
    page,
    baseURL,
    context,
  }) => {
    // Without a client IP every run shares one sign up per 10 minutes.
    await context.setExtraHTTPHeaders({ 'x-real-ip': origin(baseURL)['x-real-ip'] });
    await page.goto('/kayit');
    const address = email();
    await page.getByRole('textbox', { name: /e-posta/i }).fill(address);
    await page
      .getByLabel(/parola/i)
      .first()
      .fill(password);
    // Registration requires the box for the terms and the age (ADR-0044).
    await kosulKutusu(page).check();
    await page.getByRole('button', { name: /kayıt|hesap oluştur|devam/i }).click();
    await expect.poll(async () => (await page.request.get('/api/v1/me')).status()).toBe(200);
  });

  test('/giris offers an e-mail and password form', async ({ page }) => {
    await page.goto('/giris');
    await expect(page.getByRole('textbox', { name: /e-posta/i })).toBeVisible();
    await expect(page.getByLabel(/parola/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /giriş/i })).toBeVisible();
  });
});

interface Riza {
  kind: string;
  granted: boolean;
}
const rizalar = async (page: Page): Promise<string[]> =>
  ((await (await page.request.get('/api/v1/me/consents')).json()) as Riza[])
    .map((c) => `${c.kind}:${c.granted}`)
    .sort();

/** Sign up through the API: no box, so no consent row. */
async function hesapAc(page: Page, baseURL: string | undefined): Promise<string> {
  const address = email();
  const r = await page.request.post('/api/auth/sign-up/email', {
    headers: origin(baseURL),
    data: { email: address, password, name: 'Kalite Deneme', rememberMe: false },
  });
  expect(r.status(), await r.text()).toBe(200);
  return address;
}

test.describe('terms, privacy notice and campaign consent are separate (ADR-0044)', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await context.setExtraHTTPHeaders({ 'x-real-ip': origin(baseURL)['x-real-ip'] });
  });

  test('/kayit: no box is ticked for the reader and the notice asks for nothing', async ({ page }) => {
    await page.goto('/kayit');
    const boxes = page.getByRole('checkbox');
    // Campaign consent is closed at launch (server/auth/kampanya.ts), so the terms box is the only one.
    await expect(boxes).toHaveCount(1);
    await expect(kosulKutusu(page)).not.toBeChecked();
    await expect(page.getByText(/İYS|İleti Yönetim Sistemi/)).toHaveCount(0);
    const notice = page.locator('#kayit-aydinlatma');
    await expect(notice).toHaveText(
      'Kişisel verilerinizi nasıl işlediğimizi aydınlatma metninden okuyabilirsiniz.',
    );
    await expect(notice.getByRole('link')).toHaveAttribute('href', '/hukuki/aydinlatma');
    await expect(notice).not.toContainText(/onay|kabul|r[ıi]za/i);
    await ihlalYok(page);

    // Without the terms box the browser keeps the form; no account is opened.
    await page.getByRole('textbox', { name: 'E-posta' }).fill(email());
    await page.getByLabel('Parola').fill(password);
    await page.getByRole('button', { name: 'Hesap oluştur' }).click();
    expect(await kosulKutusu(page).evaluate((e: HTMLInputElement) => e.validity.valueMissing)).toBe(true);
    expect((await page.request.get('/api/v1/me')).status()).toBe(401);
  });

  test('/kayit writes one row per statement and never asks for campaign e-mail', async ({
    page,
    baseURL,
  }) => {
    await page.goto('/kayit');
    await page.getByRole('textbox', { name: 'E-posta' }).fill(email());
    await page.getByLabel('Parola').fill(password);
    await kosulKutusu(page).check();
    await page.getByRole('button', { name: 'Hesap oluştur' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('E-posta adresinizi doğrulayın');
    const satirlar = ['aydinlatma_sunuldu:true', 'kullanim_kosullari:true', 'yas_beyani:true'];
    expect(await rizalar(page)).toEqual(satirlar);
    await page.goto('/hesap');
    await expect(page.getByRole('heading', { name: 'Hesabım' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Kullanım koşullarını kabul edin' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Aydınlatma metnimiz' })).toHaveCount(0);

    await page.goto('/hesap/bildirimler');
    await expect(page.getByRole('button', { name: 'Tercihleri kaydedin' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Kampanya ve duyurular' })).toHaveCount(0);
    await ihlalYok(page);
    // The server refuses it too.
    const riza = await page.request.post('/api/v1/me/consents', {
      headers: { origin: origin(baseURL).origin },
      data: { kind: 'acik_riza_pazarlama', version: '2026-12-25.1', granted: true },
    });
    expect(riza.status()).toBe(400);
    const tercih = await page.request.put('/api/v1/notifications/preferences', {
      headers: { origin: origin(baseURL).origin },
      data: { email: { kampanya: true } },
    });
    expect(tercih.status()).toBe(400);
    expect(await rizalar(page)).toEqual(satirlar);
  });

  test('/hesap: an account opened without the box accepts the terms once; the notice is apart', async ({
    page,
    baseURL,
  }) => {
    await hesapAc(page, baseURL);
    await page.goto('/hesap');
    const notice = page.getByRole('region', { name: 'Aydınlatma metnimiz' });
    await expect(notice).not.toContainText(/onay|kabul|r[ıi]za/i);
    await expect(kosulKutusu(page)).not.toBeChecked();
    await ihlalYok(page);
    await notice.getByRole('button', { name: 'Okudum ve anladım' }).click();
    await expect(notice).toHaveCount(0);
    expect(await rizalar(page)).toEqual(['aydinlatma_okundu:true']);

    const terms = page.getByRole('region', { name: 'Kullanım koşullarını kabul edin' });
    await kosulKutusu(page).check();
    await terms.getByRole('button', { name: 'Kabul ediyorum' }).click();
    await expect(terms).toHaveCount(0);
    expect(await rizalar(page)).toEqual([
      'aydinlatma_okundu:true',
      'kullanim_kosullari:true',
      'yas_beyani:true',
    ]);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Hesabım' })).toBeVisible();
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Okudum ve anladım' })).toHaveCount(0);
  });
});

test.describe('"Beni hatırla" (ADR-0044)', () => {
  const hatirla = (page: Page) =>
    page.getByRole('checkbox', { name: 'Beni hatırla (30 gün, çerez kullanır)' });

  test.beforeEach(async ({ context, baseURL }) => {
    await context.setExtraHTTPHeaders({ 'x-real-ip': origin(baseURL)['x-real-ip'] });
  });

  /** Playwright reports expires -1 for a cookie that ends with the browser. */
  async function omur(page: Page): Promise<Record<string, number>> {
    // A page and an API call after sign in must not turn the cookie into a lasting one.
    await page.goto('/hesap');
    await expect(page.getByRole('heading', { name: 'Hesabım' })).toBeVisible();
    expect((await page.request.get('/api/v1/me')).status()).toBe(200);
    expect((await page.request.get('/api/auth/get-session')).status()).toBe(200);
    return Object.fromEntries(
      (await page.context().cookies())
        .filter((c) => /(session_token|dont_remember)$/.test(c.name))
        .map((c) => [c.name.replace(/^.*\./, ''), c.expires]),
    );
  }
  const tarayiciyla = { session_token: -1, dont_remember: -1 };
  async function otuzGun(page: Page) {
    const o = await omur(page);
    expect(Object.keys(o)).toEqual(['session_token']);
    expect((o.session_token ?? 0) - Date.now() / 1000).toBeGreaterThan(29 * 24 * 60 * 60);
  }

  test('sign up opens a session that ends with the browser', async ({ page }) => {
    await page.goto('/kayit');
    await page.getByRole('textbox', { name: 'E-posta' }).fill(email());
    await page.getByLabel('Parola').fill(password);
    await kosulKutusu(page).check();
    await page.getByRole('button', { name: 'Hesap oluştur' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('E-posta adresinizi doğrulayın');
    expect(await omur(page)).toEqual(tarayiciyla);
  });

  test('password: the box is empty, and only ticking it keeps the reader signed in', async ({
    page,
    baseURL,
    context,
  }) => {
    const address = await hesapAc(page, baseURL);
    const giris = async (kutu: boolean) => {
      await context.clearCookies();
      await page.goto('/giris');
      await expect(hatirla(page)).not.toBeChecked();
      await page.getByRole('textbox', { name: 'E-posta' }).fill(address);
      await page.getByLabel('Parola').fill(password);
      if (kutu) await hatirla(page).check();
      await page.getByRole('button', { name: 'Giriş yap', exact: true }).click();
      await page.waitForURL(/\/hesap$/);
    };
    await giris(false);
    expect(await omur(page)).toEqual(tarayiciyla);
    await giris(true);
    await otuzGun(page);
  });

  test('passkey: the same box decides', async ({ page, baseURL, context }) => {
    const cdp = await context.newCDPSession(page);
    await cdp.send('WebAuthn.enable');
    await cdp.send('WebAuthn.addVirtualAuthenticator', {
      options: {
        protocol: 'ctap2',
        transport: 'internal',
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    });
    await hesapAc(page, baseURL);
    await page.goto('/hesap/guvenlik');
    await page.getByRole('button', { name: 'Passkey ekleyin' }).click();
    await expect(page.getByText('Passkey eklendi.')).toBeVisible();
    for (const kutu of [false, true]) {
      await context.clearCookies();
      await page.goto('/giris');
      if (kutu) await hatirla(page).check();
      await page.getByRole('button', { name: 'Passkey ile devam edin' }).click();
      await page.waitForURL(/\/hesap$/);
      if (kutu) await otuzGun(page);
      else expect(await omur(page)).toEqual(tarayiciyla);
    }
  });

  test('e-mail code: the notice stands next to it and the box decides', async ({
    page,
    baseURL,
    context,
  }) => {
    await page.goto('/giris');
    const notice = page.getByRole('region', { name: 'Diğer yollar' }).locator('#giris-aydinlatma');
    await expect(notice.getByRole('link')).toHaveAttribute('href', '/hukuki/aydinlatma');
    await expect(notice).not.toContainText(/onay|kabul|r[ıi]za/i);
    await ihlalYok(page);

    const reachable = await page.request.get(`${mailpit}/api/v1/messages?limit=1`).then(
      (r) => r.ok(),
      () => false,
    );
    test.skip(!process.env.CI && !reachable, 'Mailpit is not running');
    for (const kutu of [false, true]) {
      const address = await hesapAc(page, baseURL);
      await context.clearCookies();
      await page.goto('/giris');
      await page.getByRole('textbox', { name: 'E-posta' }).fill(address);
      await page.getByRole('button', { name: 'Parola yerine tek kullanımlık kod isteyin' }).click();
      await page.getByLabel('Tek kullanımlık kod').fill(await kod(page, address));
      if (kutu) await hatirla(page).check();
      await page.getByRole('button', { name: 'Kodu doğrulayın' }).click();
      await page.waitForURL(/\/hesap$/);
      if (kutu) await otuzGun(page);
      else expect(await omur(page)).toEqual(tarayiciyla);
    }
  });
});
