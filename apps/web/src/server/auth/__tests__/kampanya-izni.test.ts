import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { BildirimTercihleri } from '@/app/(hesap)/_bilesen/BildirimTercihleri';
import { HesapFormu } from '@/app/(hesap)/_bilesen/HesapFormu';
import { schema } from '../db.ts';
import { consentsPost, meGet, notificationPrefsGet, notificationPrefsPut } from '../handlers.ts';
import { kampanyaIzniAcik } from '../kampanya.ts';
import { api, createHarness, signUp, type Harness } from './harness.ts';

/** Campaign consent, closed (launch) and open: giving is refused while closed, withdrawing always works. */
let h: Harness;
const body = async (r: Response) => JSON.parse(await r.text());
const ac = () => vi.stubEnv('KAZUIST_KAMPANYA_IZNI', '1');

beforeAll(async () => {
  h = await createHarness();
}, 60_000);
afterEach(() => vi.unstubAllEnvs());
afterAll(async () => {
  await h.pg.close();
});

it('is closed unless the variable is exactly 1, in every environment', () => {
  for (const v of [undefined, '', '0', 'true', ' 1'])
    for (const NODE_ENV of ['production', 'development', 'test'])
      expect(kampanyaIzniAcik({ NODE_ENV, KAZUIST_KAMPANYA_IZNI: v })).toBe(false);
  expect(kampanyaIzniAcik({ KAZUIST_KAMPANYA_IZNI: '1' })).toBe(true);
});

describe('server', () => {
  const account = async (email: string) => {
    const { token } = await signUp(email);
    const id = (await body(await meGet(api('/v1/me', token)))).id as string;
    return {
      id,
      consent: (granted: boolean, kind = 'acik_riza_pazarlama') =>
        consentsPost(
          api('/v1/me/consents', token, {
            method: 'POST',
            body: JSON.stringify({ kind, version: '2026-12-25.1', granted }),
          }),
        ),
      prefs: (value: unknown) =>
        notificationPrefsPut(
          api('/v1/notifications/preferences', token, { method: 'PUT', body: JSON.stringify(value) }),
        ),
      stored: async () => body(await notificationPrefsGet(api('/v1/notifications/preferences', token))),
    };
  };

  it('closed: a new consent and the preference are refused and nothing is stored', async () => {
    const a = await account('kampanya-kapali@example.invalid');
    const r = await a.consent(true);
    expect(r.status).toBe(400);
    expect((await body(r)).message).toBe(tr.hata.kampanyaKapali);
    for (const kanal of ['email', 'webPush', 'apns'])
      expect((await a.prefs({ [kanal]: { kampanya: true } })).status).toBe(400);
    // The whole body is refused, also the part that would have been fine.
    expect((await a.prefs({ email: { kalemcik: false }, apns: { kampanya: true } })).status).toBe(400);
    expect(await a.stored()).toEqual({ email: {}, webPush: {}, apns: {} });
    expect((await h.db.select().from(schema.consents)).filter((c) => c.userId === a.id)).toEqual([]);
    // Other consents and other preferences are not touched by the switch.
    expect((await a.consent(true, 'kullanim_kosullari')).status).toBe(201);
    expect((await a.prefs({ email: { kalemcik: false, kampanya: false } })).status).toBe(200);
  });

  it('closed: an earlier consent does not block other changes and can be withdrawn, once and for all', async () => {
    const a = await account('kampanya-eski@example.invalid');
    ac();
    expect((await a.consent(true)).status).toBe(201);
    expect((await a.prefs({ email: { kampanya: true } })).status).toBe(200);
    vi.unstubAllEnvs();

    // The preference form sends the stored map back as a whole.
    expect((await a.prefs({ email: { kampanya: true, kalemcik: false } })).status).toBe(200);
    // It does not spread to another channel.
    expect((await a.prefs({ webPush: { kampanya: true } })).status).toBe(400);
    expect((await a.consent(true)).status).toBe(400);

    expect((await a.consent(false)).status).toBe(201);
    expect((await a.prefs({ email: { kalemcik: false, kampanya: false } })).status).toBe(200);
    expect((await a.stored()).email).toEqual({ kalemcik: false, kampanya: false });
    expect((await a.prefs({ email: { kampanya: true } })).status).toBe(400);
  });

  it('open: consent and preference can be given and withdrawn', async () => {
    ac();
    const a = await account('kampanya-acik@example.invalid');
    for (const v of [true, false]) {
      expect((await a.consent(v)).status).toBe(201);
      expect((await a.prefs({ email: { kampanya: v } })).status).toBe(200);
      expect((await a.stored()).email).toEqual({ kampanya: v });
    }
  });
});

describe('pages', () => {
  const izin = tr.sayfa.bildirimler.ticari;
  const kayit = (acikRiza: string | null) =>
    renderToStaticMarkup(
      createElement(HesapFormu, {
        kind: 'kayit',
        sonra: '/hesap',
        surumler: { kosullar: 'v1', aydinlatma: 'v1', acikRiza },
        ust: null,
      }),
    );
  const bildirimler = (izinAcik: boolean, granted: boolean) =>
    renderToStaticMarkup(
      createElement(BildirimTercihleri, {
        tercihler: { email: granted ? { kampanya: true } : {}, webPush: {}, apns: {} },
        ticari: { version: 'v1', granted },
        izinAcik,
      }),
    );

  it('/kayit has the campaign box only while consent is open, and it is never ticked', () => {
    expect(kayit(null)).not.toContain('acik_riza_pazarlama');
    expect(kayit(null)).not.toMatch(/İYS|İleti Yönetim/);
    expect(kayit('v1')).toContain('name="acik_riza_pazarlama"');
    expect(kayit('v1')).not.toContain('checked');
  });

  it('/hesap/bildirimler: closed shows nothing, or only the way to withdraw; never the İYS sentence', () => {
    expect(bildirimler(false, false)).not.toContain(izin.baslik);
    const eski = bildirimler(false, true);
    expect(eski).toContain(izin.geriAl);
    expect(eski).not.toContain('acik_riza_pazarlama');
    for (const m of [bildirimler(false, false), eski]) expect(m).not.toMatch(/İYS|İleti Yönetim/);
    expect(bildirimler(true, false)).toContain('name="acik_riza_pazarlama"');
  });
});
