import {
  AdminFeatureFlagInput,
  AdminLedgerAdjustmentInput,
  AdminPriceTableInput,
  AdminProfessionInput,
  AdminQueueDecisionInput,
  AdminWeightsInput,
  ApnsTokenInput,
  ConsentInput,
  EduVerificationConfirm,
  EduVerificationStart,
  KvkkGuestRequestInput,
  KvkkGuestVerifyInput,
  KvkkRequestInput,
  MePatch,
  MeDeleteInput,
  NotificationPreferencesInput,
  ReviewQueueName,
  StepUpConfirmInput,
  TakedownRequestInput,
  TargetProfessionInput,
  WebPushSubscriptionInput,
} from '@kazuist/contracts';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { z } from 'zod';
import { hesapAcik } from '@/app/(kabuk)/_kabuk/yayin.ts';
import {
  deleteMe,
  exportFile,
  getMe,
  listConsents,
  patchMe,
  recordConsent,
  setTargetProfession,
} from './account.ts';
import { decideQueueItem, listFlags, listQueue, searchUsers, setFlag } from './admin.ts';
import { codeMailFields } from './auth.ts';
import { getAuthContext, type AuthContext } from './context.ts';
import { confirmEduVerification, startEduVerification } from './edu.ts';
import { checkIp, internalError, originAllowed, resolvePrincipal, withAuth, withPublic } from './guard.ts';
import { readText, withReadBody } from '../body.ts';
import { apiError, json, rateLimited, readJson } from './http.ts';
import { kampanyaIzniAcik } from './kampanya.ts';
import { createGuestKvkkRequest, createKvkkRequest, verifyGuestKvkkRequest } from './kvkk.ts';
import {
  getNotificationPreferences,
  registerApnsToken,
  registerWebPush,
  setNotificationPreferences,
  turnsCampaignOn,
} from './notifications.ts';
import { MailUnavailableError, trackMail } from './mailer.ts';
import { listProfessions } from './professions.ts';
import { rules } from './rate-limit.ts';
import type { Role } from './roles.ts';
import { confirmSecondStep, hasPasskeySession, hasTotpEnabled } from './step-up.ts';
import { createTakedownRequest } from './takedown.ts';

/**
 * Route handlers for /api/v1/{me,kvkk-requests,professions,notifications,push,takedown-requests,admin}/** and
 * /api/auth/**.
 */

const noContent = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });

/** Plan 14.6 (wt.149d): a form that sends a code answers 503 when no mail can go out, never a silent success. */
const mailUnavailable = () => apiError('unavailable', tr.hata.epostaYok);

/** The answer when no code may be mailed to this address now, else null. Better Auth's own paths: auth.ts. */
async function overMailBudget(ctx: AuthContext, req: Request, to: string): Promise<Response | null> {
  const r = await ctx.mailBudget.take(req.headers, to);
  if (r === 'ok') return null;
  if (r === 'site_full') return mailUnavailable();
  return apiError('rate_limited', tr.hata.kodCokFazla, { 'Retry-After': String(r.retryAfterSec) });
}

export const meGet = withAuth({ rate: rules.meUser }, async (_req, p, ctx) => {
  const me = await getMe(ctx, p.userId);
  return me ? json(me) : apiError('unauthorized');
});

export const mePatch = withAuth({ rate: rules.meUser }, async (req, p, ctx) => {
  const body = MePatch.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  return json(await patchMe(ctx, p, body.data));
});

export const meDelete = withAuth({ rate: rules.meUser }, async (req, p, ctx) => {
  const raw = await readText(req);
  let value: unknown = {};
  if (raw.trim()) {
    try {
      value = JSON.parse(raw);
    } catch {
      return apiError('bad_request');
    }
  }
  const input = MeDeleteInput.safeParse(value);
  if (!input.success) return apiError('bad_request');
  const jobId = await deleteMe(ctx, p, input.data.requestRefund);
  return json({ jobId }, 202);
});

export const meExport = withAuth({ rate: rules.exportUser }, async (req, p, ctx) => {
  const format = new URL(req.url).searchParams.get('format') ?? 'json';
  if (format !== 'json' && format !== 'csv') return apiError('bad_request');
  const parts = await exportFile(ctx, p.userId, format);
  // Everything is read by now, so a database error is still a 500 and never a cut file. Sent pieces are released.
  const body = new ReadableStream<Uint8Array>({
    pull(c) {
      const part = parts.shift();
      if (part) c.enqueue(part);
      else c.close();
    },
  });
  const day = ctx.now().toISOString().slice(0, 10);
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': format === 'csv' ? 'text/csv; charset=utf-8' : 'application/json',
      'Content-Disposition': `attachment; filename="kazuist-verilerim-${day}.${format}"`,
      'Cache-Control': 'no-store',
    },
  });
});

export const consentsGet = withAuth({ rate: rules.meUser }, async (_req, p, ctx) =>
  json(await listConsents(ctx, p.userId)),
);

export const consentsPost = withAuth({ rate: rules.meUser }, async (req, p, ctx) => {
  const body = ConsentInput.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  if (body.data.kind === 'acik_riza_pazarlama' && body.data.granted && !kampanyaIzniAcik())
    return apiError('bad_request', tr.hata.kampanyaKapali);
  return json(await recordConsent(ctx, p, body.data, { userAgent: req.headers.get('user-agent') }), 201);
});

export const targetProfessionPut = withAuth({ rate: rules.meUser }, async (req, p, ctx) => {
  const body = TargetProfessionInput.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  const me = await setTargetProfession(ctx, p, body.data.professionId, body.data.avatar);
  return me === 'unknown_profession' ? apiError('bad_request') : json(me);
});

/** Contract v1.1: 204, the code is sent synchronously. */
export const eduStart = withAuth({ rate: rules.eduUser }, async (req, p, ctx) => {
  const body = EduVerificationStart.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  if (!ctx.mailer.configured) return mailUnavailable();
  const over = await overMailBudget(ctx, req, body.data.email);
  if (over) return over;
  let r: Awaited<ReturnType<typeof startEduVerification>>;
  try {
    r = await startEduVerification(
      ctx.db,
      ctx.mailer,
      ctx.config.secret,
      p.userId,
      body.data.email,
      ctx.now(),
    );
  } catch (err) {
    if (err instanceof MailUnavailableError) return mailUnavailable();
    throw err;
  }
  if (r === 'not_edu') return apiError('bad_request', tr.hata.eduDegil);
  // Contract v1.1 lists 400 only: a mailbox verified on another account is a bad request with its own text.
  if (r === 'taken') return apiError('bad_request', tr.hata.eduKullanimda);
  return noContent();
});

export const eduConfirm = withAuth({ rate: rules.meUser }, async (req, p, ctx) => {
  const body = EduVerificationConfirm.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  const r = await confirmEduVerification(ctx.db, ctx.config.secret, p.userId, body.data.code, ctx.now());
  if (r === 'taken') return apiError('bad_request', tr.hata.eduKullanimda);
  return r === 'verified' ? json(await getMe(ctx, p.userId)) : apiError('bad_request', tr.hata.kodHatali);
});

/** Notification preferences of the caller only; the user id comes from the session, never the body. */
export const notificationPrefsGet = withAuth({ rate: rules.meUser }, async (_req, p, ctx) =>
  json(await getNotificationPreferences(ctx, p.userId)),
);

export const notificationPrefsPut = withAuth({ rate: rules.meUser }, async (req, p, ctx) => {
  const body = NotificationPreferencesInput.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  if (!kampanyaIzniAcik() && (await turnsCampaignOn(ctx, p.userId, body.data)))
    return apiError('bad_request', tr.hata.kampanyaKapali);
  return json(await setNotificationPreferences(ctx, p, body.data));
});

/** 201 {id}. Only https endpoints of the browsers' push services with RFC 8291 keys are stored. */
export const webPushPost = withAuth({ rate: rules.pushUser }, async (req, p, ctx) => {
  const body = WebPushSubscriptionInput.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  const id = await registerWebPush(ctx, p, body.data);
  return id === 'invalid' ? apiError('bad_request') : json({ id }, 201);
});

export const apnsTokenPost = withAuth({ rate: rules.pushUser }, async (req, p, ctx) => {
  const body = ApnsTokenInput.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  return json({ id: await registerApnsToken(ctx, p, body.data) }, 201);
});

export const kvkkPost = withAuth({ rate: rules.kvkkUser }, async (req, p, ctx) => {
  const body = KvkkRequestInput.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  const r = await createKvkkRequest(ctx, p, body.data);
  return r === 'address_required' ? apiError('bad_request') : json(r, 201);
});

export const kvkkGuestPost = withPublic(rules.kvkkGuestIp, async (req, ctx) => {
  const body = KvkkGuestRequestInput.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  if (!ctx.mailer.configured) return mailUnavailable();
  const over = await overMailBudget(ctx, req, body.data.contactEmail);
  if (over) return over;
  const r = await createGuestKvkkRequest(ctx, body.data);
  if (r === 'invalid_identity') return apiError('bad_request');
  if (r === 'unavailable') return apiError('unavailable');
  if (r === 'mail_unavailable') return mailUnavailable();
  return json(r, 202);
});

export const kvkkGuestVerify = withPublic(rules.kvkkVerifyIp, async (req, ctx) => {
  const body = KvkkGuestVerifyInput.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  const perId = await ctx.limiter.check(rules.kvkkVerifyId, body.data.id);
  if (!perId.ok) return rateLimited(perId.retryAfterSec);
  const r = await verifyGuestKvkkRequest(ctx, body.data.id, body.data.code);
  if (r === 'not_found') return apiError('not_found');
  if (r === 'invalid') return apiError('bad_request', tr.hata.kodHatali);
  return json(r);
});

export const takedownPost = withPublic(rules.takedownIp, async (req, ctx) => {
  const body = TakedownRequestInput.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  const r = await createTakedownRequest(ctx, body.data);
  return r === 'unknown_target' ? apiError('bad_request') : json({ id: r }, 201);
});

export const professionsGet = withPublic(rules.publicIp, async () =>
  json(listProfessions(), 200, { 'Cache-Control': 'public, max-age=300' }),
);

/**
 * Admin second step: TOTP (Better Auth two-factor) on a session opened with a passkey. Enrolment is the
 * Better Auth /api/auth/two-factor/enable and /verify-totp flow. 204 on success.
 */
export const stepUpConfirm = withAuth(
  { roles: ['editor', 'yonetici'], rate: rules.stepUpUser },
  async (req, p, ctx) => {
    const body = StepUpConfirmInput.safeParse(await readJson(req));
    if (!body.success) return apiError('bad_request');
    if (
      !(await hasPasskeySession(ctx.db, p.sessionId, p.userId)) ||
      !(await hasTotpEnabled(ctx.db, p.userId))
    ) {
      return apiError('forbidden', tr.hata.ikinciAdim);
    }
    const ok = await confirmSecondStep(ctx, req.headers, p.sessionId, p.userId, body.data.code);
    return ok ? noContent() : apiError('bad_request', tr.hata.kodHatali);
  },
);

/* Admin endpoints (/api/v1/admin/**): every one requires a staff role, a passkey session and the TOTP step. */

const staff: Role[] = ['editor', 'yonetici'];
const cursorOf = (req: Request) => new URL(req.url).searchParams.get('cursor');

export const adminQueueGet = withAuth(
  { admin: staff, rate: rules.adminUser },
  async (req, _p, ctx, params) => {
    const q = ReviewQueueName.safeParse(params.queue);
    if (!q.success) return apiError('bad_request');
    return json(await listQueue(ctx, q.data, cursorOf(req)));
  },
);

export const adminQueueDecide = withAuth(
  { admin: staff, rate: rules.adminUser },
  async (req, p, ctx, params) => {
    const q = ReviewQueueName.safeParse(params.queue);
    const id = z.uuid().safeParse(params.itemId).data;
    const body = AdminQueueDecisionInput.safeParse(await readJson(req));
    if (!q.success || !id || !body.success) return apiError('bad_request');
    const r = await decideQueueItem(ctx, p.userId, q.data, id, body.data);
    if (r === 'unsupported') return apiError('bad_request');
    // Release after ek_maskeleme before the anonymiser has published the new masks; the item stays open.
    if (r === 'not_ready') return apiError('conflict', tr.hata.maskelemeBekliyor);
    return r === 'not_found' ? apiError('not_found') : json({ ok: true });
  },
);

export const adminFlagsGet = withAuth({ admin: true, rate: rules.adminUser }, async (_req, _p, ctx) =>
  json(await listFlags(ctx)),
);

export const adminFlagsPut = withAuth({ admin: true, rate: rules.adminUser }, async (req, p, ctx) => {
  const body = AdminFeatureFlagInput.safeParse(await readJson(req));
  if (!body.success) return apiError('bad_request');
  await setFlag(ctx, p.userId, body.data);
  return json({ ok: true });
});

export const adminUsersGet = withAuth({ admin: true, rate: rules.adminUser }, async (req, p, ctx) => {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim();
  if (q.length < 3 || q.length > 200) return apiError('bad_request');
  return json(await searchUsers(ctx, p.userId, q, cursorOf(req)));
});

export const adminProfessionsGet = withAuth({ admin: true, rate: rules.adminUser }, async () =>
  json(listProfessions()),
);

/**
 * Authorised and validated, but the store belongs to another module (odeme: prices, ledger; casuist:
 * weights; reports: odeme and casuist; professions table: ADR-0023 Ertelenen). 503 until wired.
 */
const notWired = <T extends z.ZodType>(schema: T | null) =>
  withAuth({ admin: true, rate: rules.adminUser }, async (req) => {
    if (schema && !schema.safeParse(await readJson(req)).success) return apiError('bad_request');
    return apiError('unavailable');
  });

export const adminPricesGet = notWired(null);
export const adminPricesPost = notWired(AdminPriceTableInput);
export const adminProfessionsPost = notWired(AdminProfessionInput);
export const adminWeightsGet = notWired(null);
export const adminWeightsPut = notWired(AdminWeightsInput);
export const adminLedgerPost = notWired(AdminLedgerAdjustmentInput);
export const adminReportsGet = notWired(null);

/**
 * Better Auth handler behind the shared limiter. A code path answers 503 when no mail provider is configured
 * or when the provider failed during this request (Better Auth itself would answer 200). Neither answer says whether
 * the address has an account: the first check comes before the lookup, and when Better Auth sent nothing the provider
 * is probed, so both cases fail together and take about the same time.
 */
export async function authHandler(incoming: Request): Promise<Response> {
  if (!hesapAcik()) return apiError('not_found');
  let req = incoming;
  try {
    const ctx = await getAuthContext();
    const path = new URL(req.url).pathname.replace(/^\/api\/auth/, '');
    const d = await checkIp(ctx, req, rules.authIp);
    if (!d.ok) return rateLimited(d.retryAfterSec);
    const sendsMail = req.method === 'POST' && path in codeMailFields;
    if (sendsMail || (req.method === 'POST' && path === '/sign-up/email')) {
      const c = await checkIp(ctx, req, sendsMail ? rules.codeIp : rules.signUpIp);
      if (!c.ok) return rateLimited(c.retryAfterSec);
    }
    // Better Auth reads the body without a limit, so it only sees one that was read here.
    req = await withReadBody(req);
    if (!sendsMail) return await ctx.auth.handler(req);
    if (!ctx.mailer.configured) return mailUnavailable();
    const { value, tried, failed } = await trackMail(() => ctx.auth.handler(req));
    if (failed) return mailUnavailable();
    if (!tried && value.ok) await ctx.mailer.probe();
    return value;
  } catch (err) {
    if (err instanceof MailUnavailableError) return mailUnavailable();
    return internalError(req, err);
  }
}

export { originAllowed, resolvePrincipal };
