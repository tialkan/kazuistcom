import { and, desc, eq, gt, inArray } from 'drizzle-orm';
import { writeAudit } from './audit.ts';
import type { AuthContext } from './context.ts';
import type { Db } from './db.ts';
import { schema } from './db.ts';

/**
 * Admin step up (plan 5.6/2, ADR-0023): the session must have been opened with a passkey
 * (sessions.auth_method) and a TOTP code (Better Auth two-factor, two_factors table) must have been
 * verified for this session within SECOND_STEP_TTL_MS. Only that per session freshness marker lives in
 * verifications; the TOTP secret and its check belong to Better Auth.
 */
export const SECOND_STEP_TTL_MS = 60 * 60 * 1000;
const secondStepDoneId = (sessionId: string) => `kz:admin-2fa:${sessionId}`;

export async function hasPasskeySession(db: Db, sessionId: string, userId: string) {
  const [s] = await db
    .select({ userId: schema.sessions.userId, authMethod: schema.sessions.authMethod })
    .from(schema.sessions)
    .where(eq(schema.sessions.id, sessionId));
  return !!s && s.userId === userId && s.authMethod === 'passkey';
}

export async function hasTotpEnabled(db: Db, userId: string) {
  const [u] = await db
    .select({ on: schema.users.twoFactorEnabled })
    .from(schema.users)
    .where(eq(schema.users.id, userId));
  return u?.on === true;
}

export async function hasSecondStep(db: Db, sessionId: string, userId: string, now: Date) {
  const [row] = await db
    .select()
    .from(schema.verifications)
    .where(
      and(
        eq(schema.verifications.identifier, secondStepDoneId(sessionId)),
        gt(schema.verifications.expiresAt, now),
      ),
    )
    .orderBy(desc(schema.verifications.createdAt))
    .limit(1);
  return !!row && row.value === userId;
}

/**
 * Check the TOTP code with Better Auth (decrypts the stored secret, applies its attempt rules) and mark
 * this session as stepped up. Returns false on a wrong code.
 */
export async function confirmSecondStep(
  ctx: AuthContext,
  headers: Headers,
  sessionId: string,
  userId: string,
  code: string,
): Promise<boolean> {
  try {
    await ctx.auth.api.verifyTOTP({ body: { code }, headers });
  } catch {
    return false;
  }
  const now = ctx.now();
  await ctx.db.insert(schema.verifications).values({
    identifier: secondStepDoneId(sessionId),
    value: userId,
    expiresAt: new Date(now.getTime() + SECOND_STEP_TTL_MS),
  });
  await writeAudit(ctx.db, ctx.config.secret, {
    actorId: userId,
    action: 'admin.step_up',
    subjectType: 'session',
    subjectId: sessionId,
  });
  return true;
}

const passkeyAddPaths = ['/passkey/generate-register-options', '/passkey/verify-registration'];
/** Better Auth endpoints that replace, remove or copy one of the two factors the admin panel relies on. */
const factorPaths = new Set([
  ...passkeyAddPaths,
  '/passkey/delete-passkey',
  '/two-factor/enable',
  '/two-factor/disable',
  '/two-factor/generate-backup-codes',
]);
export const isFactorPath = (path: string | undefined) => !!path && factorPaths.has(path);

/**
 * May this session change the factors of its account? For editor and yonetici it must show the factors that are
 * already enrolled, otherwise a session opened with an e-mail code could replace both and plan 5.6/2 would be worth no
 * more than the mailbox. A passkey enrolled: a passkey session. TOTP on: a fresh second step. The first passkey of an
 * account that only has TOTP is the exception, because the second step itself needs a passkey session; TOTP still
 * guards the panel then. An account with neither factor can enrol: enrol first, give the role after.
 */
export async function mayChangeFactors(
  db: Db,
  path: string,
  sessionId: string,
  userId: string,
  now: Date,
): Promise<boolean> {
  const staff = await db
    .select({ roleId: schema.userRoles.roleId })
    .from(schema.userRoles)
    .where(and(eq(schema.userRoles.userId, userId), inArray(schema.userRoles.roleId, ['editor', 'yonetici'])))
    .limit(1);
  if (!staff.length) return true;
  const passkeys = await db
    .select({ id: schema.passkeys.id })
    .from(schema.passkeys)
    .where(eq(schema.passkeys.userId, userId))
    .limit(1);
  const enrolled = passkeys.length > 0;
  if (enrolled && !(await hasPasskeySession(db, sessionId, userId))) return false;
  if (!enrolled && passkeyAddPaths.includes(path)) return true;
  return !(await hasTotpEnabled(db, userId)) || hasSecondStep(db, sessionId, userId, now);
}
