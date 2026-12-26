import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { endless } from '../../__tests__/endless.ts';
import { answersPost, preparePost, verifyPost } from '@/app/ara/_sunucu/ozet';
import { libraryPost } from '@/app/kaydettiklerim/_sunucu/kutuphane';
import {
  ayarlarPut,
  ilerlemePost,
  kisaltmalarPost,
  projelerPost,
  projePatch,
} from '@/app/yazma/_sunucu/uclar';
import { couponRedeemPost, refundRequestPost } from '../../billing/handlers.ts';
import {
  apnsTokenPost,
  authHandler,
  consentsPost,
  eduStart,
  kvkkGuestPost,
  kvkkGuestVerify,
  kvkkPost,
  meDelete,
  mePatch,
  notificationPrefsPut,
  takedownPost,
  targetProfessionPut,
  webPushPost,
} from '../handlers.ts';
import { BASE, createHarness, freshIp, signUp, type Harness } from './harness.ts';

/** The body limit as an endpoint answers it: 413, and the rest of the body is never pulled. */
let h: Harness;
beforeAll(async () => {
  h = await createHarness();
}, 120_000);
afterAll(async () => {
  await h.pg.close();
});

const headers = (type = 'application/json') => ({
  'content-type': type,
  origin: BASE,
  'x-forwarded-for': freshIp(),
});

describe('body limit', () => {
  it.each([
    ['takedown request', takedownPost, '/api/v1/takedown-requests'],
    ['KVKK application', kvkkGuestPost, '/api/v1/kvkk-requests/guest'],
    ['KVKK code', kvkkGuestVerify, '/api/v1/kvkk-requests/guest/verify'],
    ['password sign in', authHandler, '/api/auth/sign-in/email'],
    ['sign up', authHandler, '/api/auth/sign-up/email'],
    ['code mail', authHandler, '/api/auth/email-otp/send-verification-otp'],
    ['a path nobody knows', authHandler, '/api/auth/yok'],
  ])('%s', async (_name, handler, path) => {
    const { req, state } = endless(headers(), path);
    const res = await handler(req);
    expect(res.status).toBe(413);
    expect(((await res.json()) as { code: string }).code).toBe('payload_too_large');
    expect(state.sent).toBeLessThan(200 * 1024);
  });

  it('a form encoded sign in is counted too', async () => {
    const { req, state } = endless(headers('application/x-www-form-urlencoded'), '/api/auth/sign-in/email');
    expect((await authHandler(req)).status).toBe(413);
    expect(state.sent).toBeLessThan(200 * 1024);
  });

  it('signed in endpoints', async () => {
    const { token } = await signUp('sinir-govde@example.invalid');
    const params = Promise.resolve({ id: '0199b1c0-0000-7000-8000-000000000001' });
    const handlers = {
      mePatch,
      meDelete,
      consentsPost,
      targetProfessionPut,
      eduStart,
      notificationPrefsPut,
      webPushPost,
      apnsTokenPost,
      kvkkPost,
      libraryPost,
      answersPost,
      preparePost,
      verifyPost,
      refundRequestPost,
      couponRedeemPost,
      projelerPost: projelerPost(),
      projePatch: projePatch(),
      ilerlemePost: ilerlemePost(),
      ayarlarPut: ayarlarPut(),
      kisaltmalarPost: kisaltmalarPost(),
    };
    for (const [name, handler] of Object.entries(handlers)) {
      const { req, state } = endless(
        { ...headers(), authorization: `Bearer ${token}`, 'idempotency-key': 'sinir-deneme-0001' },
        '/api/v1/deneme',
      );
      expect((await handler(req, { params })).status, name).toBe(413);
      expect(state.sent, name).toBeLessThan(1.1 * 1024 * 1024);
    }
  });
});
