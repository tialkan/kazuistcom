import { readFileSync } from 'node:fs';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  currentTextVersions,
  listOwnPasskeys,
  marketingTextVersion,
  pendingTexts,
  securityStatus,
} from '../account-view.ts';
import { schema } from '../db.ts';
import { resolvePrincipal } from '../guard.ts';
import { authHandler, consentsPost, meGet } from '../handlers.ts';
import { safeNext } from '../page-session.ts';
import { api, authReq, BASE, createHarness, freshIp, signUp, type Harness } from './harness.ts';

/** P7: read models and flows behind the /hesap pages, /giris, /kayit and /parola-sifirla. */
let h: Harness;
const body = async (r: Response) => JSON.parse(await r.text());

beforeAll(async () => {
  h = await createHarness();
}, 60_000);
afterAll(async () => {
  await h.pg.close();
});

describe('safeNext: the ?sonra= return path is never an open redirect', () => {
  it.each([
    ['/hesap/kvkk', '/hesap/kvkk'],
    ['/kaydettiklerim?sayfa=2', '/kaydettiklerim?sayfa=2'],
    [undefined, '/hesap'],
    ['', '/hesap'],
    ['https://evil.example/', '/hesap'],
    ['//evil.example/', '/hesap'],
    ['/\\evil.example', '/hesap'],
    ['javascript:alert(1)', '/hesap'],
    ['/a b', '/hesap'],
    [`/${'a'.repeat(250)}`, '/hesap'],
    [['/hesap/hedef', '/x'], '/hesap/hedef'],
  ])('%s -> %s', (raw, want) => {
    expect(safeNext(raw as string | string[] | undefined)).toBe(want);
  });
});

describe('reminders on /hesap (ADR-0044)', () => {
  const current = { kosullar: '2026-10-23.1', aydinlatma: '2026-11-01.1' };
  const account = async (email: string) => {
    const { token } = await signUp(email);
    const id = (await body(await meGet(api('/v1/me', token)))).id as string;
    return {
      pending: (v = current) => pendingTexts(h.ctx, id, v),
      write: async (kind: string, version: string, granted = true) => {
        const r = await consentsPost(
          api('/v1/me/consents', token, {
            method: 'POST',
            body: JSON.stringify({ kind, version, granted }),
          }),
        );
        return r.status;
      },
    };
  };

  it('reads current versions from content/hukuki front matter', () => {
    for (const v of [...Object.values(currentTextVersions()), marketingTextVersion()])
      expect(v).toMatch(/^\d{4}-\d{2}-\d{2}\.\d+$/);
  });

  it('an account opened without a box meets both texts for the first time', async () => {
    const a = await account('riza-ilk@example.invalid');
    expect(await a.pending()).toEqual({
      terms: { version: current.kosullar, changed: false },
      notice: { version: current.aydinlatma, changed: false },
    });
  });

  it('the rows of the sign up form close both', async () => {
    const a = await account('riza-form@example.invalid');
    expect(await a.write('yas_beyani', current.kosullar)).toBe(201);
    expect((await a.pending()).terms).not.toBeNull();
    expect(await a.write('kullanim_kosullari', current.kosullar)).toBe(201);
    expect(await a.write('aydinlatma_sunuldu', current.aydinlatma)).toBe(201);
    expect(await a.pending()).toEqual({ terms: null, notice: null });
  });

  it('terms: a new version and a withdrawal ask again; a missing age statement alone does not', async () => {
    const a = await account('riza-kosul@example.invalid');
    await a.write('kullanim_kosullari', '2026-01-01.1');
    expect((await a.pending()).terms).toEqual({ version: current.kosullar, changed: true });
    // No yas_beyani row, as in accounts opened before v1.8.
    await a.write('kullanim_kosullari', current.kosullar);
    expect((await a.pending()).terms).toBeNull();
    await a.write('kullanim_kosullari', current.kosullar, false);
    expect((await a.pending()).terms).toEqual({ version: current.kosullar, changed: false });
  });

  it.each([
    ['aydinlatma', true],
    ['aydinlatma', false],
    ['aydinlatma_sunuldu', true],
    ['aydinlatma_okundu', true],
  ])('notice: a %s row (granted %s) of the current version is enough', async (kind, granted) => {
    const a = await account(`riza-${kind.replace('_', '-')}-${granted}@example.invalid`);
    await a.write(kind, '2026-01-01.1', granted);
    expect((await a.pending()).notice).toEqual({ version: current.aydinlatma, changed: true });
    expect(await a.write(kind, current.aydinlatma, granted)).toBe(201);
    expect((await a.pending()).notice).toBeNull();
    // A later row of another version does not bring it back.
    await a.write(kind, '2026-01-01.1', granted);
    expect((await a.pending()).notice).toBeNull();
  });

  it('a new notice version never asks for the terms, and the other way round', async () => {
    const a = await account('riza-ayri@example.invalid');
    await a.write('kullanim_kosullari', current.kosullar);
    await a.write('aydinlatma_sunuldu', current.aydinlatma);
    const next = '2027-01-01.1';
    expect((await a.pending({ ...current, aydinlatma: next })).terms).toBeNull();
    expect((await a.pending({ ...current, kosullar: next })).notice).toBeNull();
  });
});

describe('sentences of the consent screens', () => {
  it('nothing about the privacy notice speaks of approval, acceptance or consent', () => {
    const notice = [tr.form.aydinlatma, tr.form.rizaAydinlatma, ...Object.values(tr.sayfa.aydinlatma)];
    expect(notice.filter((s) => /onay|kabul|r[ıi]za/i.test(s))).toEqual([]);
  });

  it('the box holds the terms and the age, not the notice', () => {
    expect(tr.form.riza).toBe('{kosullar} kabul ediyorum, 18 yaşını doldurdum.');
  });

  it('the campaign box is word for word the text of acik-riza.md', () => {
    const metin = readFileSync(
      new URL('../../../../../../content/hukuki/tr/acik-riza.md', import.meta.url),
      'utf8',
    );
    expect(metin.replace(/\s+/g, ' ')).toContain(tr.sayfa.bildirimler.ticari.onay);
  });
});

describe('security page read model', () => {
  const principalOf = async (token: string) => {
    const p = await resolvePrincipal(
      new Request(`${BASE}/`, { headers: { authorization: `Bearer ${token}` } }),
      h.ctx,
    );
    if (!p) throw new Error('no principal');
    return p;
  };

  it('a password account needs the password for TOTP and is not staff', async () => {
    const { token } = await signUp('guvenlik@example.invalid');
    const s = await securityStatus(h.ctx, await principalOf(token));
    expect(s).toEqual({
      hasPassword: true,
      totpEnabled: false,
      staff: false,
      passkeySession: false,
      secondStep: false,
    });
  });

  it('staff signed in with a password sees that the passkey session is missing', async () => {
    const { token } = await signUp('editor-guvenlik@example.invalid');
    const p = await principalOf(token);
    await h.db.insert(schema.userRoles).values({ userId: p.userId, roleId: 'editor' });
    const s = await securityStatus(h.ctx, await principalOf(token));
    expect(s.staff).toBe(true);
    expect(s.passkeySession).toBe(false);
    expect(s.secondStep).toBe(false);
  });

  it('lists only the caller passkeys and never the public key', async () => {
    const a = await principalOf((await signUp('pk-a@example.invalid')).token);
    const b = await principalOf((await signUp('pk-b@example.invalid')).token);
    await h.db.insert(schema.passkeys).values([
      { userId: a.userId, name: 'Dizüstü', publicKey: 'pk-a', credentialId: 'cred-a' },
      { userId: b.userId, name: 'Telefon', publicKey: 'pk-b', credentialId: 'cred-b' },
    ]);
    const list = await listOwnPasskeys(h.ctx, a.userId);
    expect(list).toHaveLength(1);
    expect(list[0]?.name).toBe('Dizüstü');
    expect(Object.keys(list[0] ?? {}).sort()).toEqual(['createdAt', 'id', 'name']);
  });
});

describe('password reset by e-mail code (/parola-sifirla)', () => {
  it('resets the password and ends every other session', async () => {
    const email = 'sifirla@example.invalid';
    // Built at run time so no password-like literal is committed (gitleaks generic-api-key).
    const yeniParola = ['yeni', 'parola', 'deneme', String(Date.now())].join('-');
    const { token } = await signUp(email);
    expect((await meGet(api('/v1/me', token))).status).toBe(200);
    const ask = await authHandler(authReq('/email-otp/request-password-reset', { email }));
    expect(ask.status).toBe(200);
    const code = h.mailer.last(email, 'forget-password')?.code ?? '';
    expect(code).toMatch(/^\d{6}$/);
    const reset = await authHandler(
      authReq('/email-otp/reset-password', { email, otp: code, password: yeniParola }),
    );
    expect(reset.status).toBe(200);
    expect((await meGet(api('/v1/me', token))).status).toBe(401);
    const old = await authHandler(authReq('/sign-in/email', { email, password: 'parola-cok-gizli-1' }));
    expect(old.status).toBe(401);
    const fresh = await authHandler(authReq('/sign-in/email', { email, password: yeniParola }));
    expect(fresh.status).toBe(200);
  });

  it('answers the same for an unknown address', async () => {
    const r = await authHandler(
      authReq('/email-otp/request-password-reset', { email: 'yok@example.invalid' }),
    );
    expect(r.status).toBe(200);
    expect(h.mailer.last('yok@example.invalid')).toBeUndefined();
  });

  it('reset code requests share the strict per IP code limit', async () => {
    const ip = freshIp();
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const r = await authHandler(
        authReq('/email-otp/request-password-reset', { email: `limit${i}@example.invalid` }, ip),
      );
      statuses.push(r.status);
    }
    expect(statuses.slice(0, 5).every((s) => s === 200)).toBe(true);
    expect(statuses[5]).toBe(429);
  });
});
