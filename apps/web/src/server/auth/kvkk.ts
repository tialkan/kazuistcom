import { kvkkDueAt, type KvkkGuestRequestInput, type KvkkRequestInput } from '@kazuist/contracts';
import { and, desc, eq, gt } from 'drizzle-orm';
import type { z } from 'zod';
import { writeAudit } from './audit.ts';
import type { AuthContext } from './context.ts';
import { schema, type Db } from './db.ts';
import type { Principal } from './guard.ts';
import { codeHash, safeEqualHex, sixDigitCode, subjectHash } from './hash.ts';
import { MailUnavailableError } from './mailer.ts';
import { encryptPii, isValidTckn } from './pii.ts';

/** KVKK m.11 applications (plan 10.10, ADR-0023) in kvkk_requests, queued for the admin panel. */
export interface KvkkReceipt {
  id: string;
  status: (typeof schema.kvkkRequests.$inferSelect)['status'];
  receivedAt: string;
  dueAt: string;
}

const GUEST_CODE_TTL_MS = 30 * 60 * 1000;
export const GUEST_MAX_ATTEMPTS = 5;
const guestCodeId = (id: string) => `kz:kvkk-guest:${id}`;

const receipt = (r: typeof schema.kvkkRequests.$inferSelect): KvkkReceipt => ({
  id: r.id,
  status: r.status,
  receivedAt: r.receivedAt.toISOString(),
  dueAt: r.dueAt.toISOString(),
});

async function enqueueReview(db: Pick<Db, 'insert'>, id: string) {
  await db
    .insert(schema.reviewQueueItems)
    .values({ queue: 'kvkk-requests', subjectType: 'kvkk_request', subjectId: id });
}

export type KvkkCreateError = 'address_required';

export async function createKvkkRequest(
  ctx: AuthContext,
  p: Principal,
  input: z.infer<typeof KvkkRequestInput>,
): Promise<KvkkReceipt | KvkkCreateError> {
  if (input.replyChannel === 'posta' && !input.address) return 'address_required';
  const now = ctx.now();
  // One transaction: a recorded application is always in the staff queue, its legal deadline is running.
  const row = await ctx.db.transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.kvkkRequests)
      .values({
        userId: p.userId,
        requesterHash: subjectHash(ctx.config.secret, p.userId),
        contactEmail: p.email,
        address: input.address ?? null,
        relation: 'kullanici',
        kind: input.kind,
        detail: input.detail,
        replyChannel: input.replyChannel,
        status: 'alindi',
        receivedAt: now,
        dueAt: kvkkDueAt(now),
        verifiedAt: now,
      })
      .returning();
    if (!created) throw new Error('kvkk insert failed');
    await enqueueReview(tx, created.id);
    return created;
  });
  await writeAudit(ctx.db, ctx.config.secret, {
    actorId: p.userId,
    action: 'kvkk.request',
    subjectType: 'kvkk_request',
    subjectId: row.id,
    diff: { kind: input.kind },
  });
  return receipt(row);
}

export type GuestError = 'invalid_identity' | 'unavailable' | 'mail_unavailable';

/**
 * Application without an account. Recorded at arrival (receivedAt counts from now, Teblig m.5), then
 * confirmed with a code sent to contactEmail. The identity number is encrypted; nothing personal is logged.
 */
export async function createGuestKvkkRequest(
  ctx: AuthContext,
  input: z.infer<typeof KvkkGuestRequestInput>,
): Promise<KvkkReceipt | GuestError> {
  if (input.nationality === 'TR' && !isValidTckn(input.identityNumber)) return 'invalid_identity';
  if (!ctx.config.piiKey) return 'unavailable';
  const now = ctx.now();
  const email = input.contactEmail.trim().toLowerCase();
  const [row] = await ctx.db
    .insert(schema.kvkkRequests)
    .values({
      userId: null,
      requesterHash: subjectHash(ctx.config.secret, `email:${email}`),
      requesterName: input.requesterName,
      nationality: input.nationality,
      identityEnc: encryptPii(ctx.config.piiKey, input.identityNumber),
      address: input.address,
      contactEmail: email,
      phone: input.phone ?? null,
      relation: input.relation,
      kind: input.kind,
      detail: input.detail,
      replyChannel: input.replyChannel,
      status: 'dogrulama_bekliyor',
      receivedAt: now,
      dueAt: kvkkDueAt(now),
    })
    .returning();
  if (!row) throw new Error('kvkk insert failed');
  const code = sixDigitCode();
  await ctx.db.insert(schema.verifications).values({
    identifier: guestCodeId(row.id),
    value: codeHash(ctx.config.secret, guestCodeId(row.id), code),
    expiresAt: new Date(now.getTime() + GUEST_CODE_TTL_MS),
  });
  try {
    await ctx.mailer.sendCode(email, 'kvkk-guest', code);
  } catch (err) {
    // The application stays recorded as dogrulama_bekliyor; the caller gets 503 and may send it again.
    if (err instanceof MailUnavailableError) return 'mail_unavailable';
    throw err;
  }
  await writeAudit(ctx.db, ctx.config.secret, {
    actorId: null,
    action: 'kvkk.guest_request',
    subjectType: 'kvkk_request',
    subjectId: row.id,
    diff: { kind: input.kind },
  });
  return receipt(row);
}

export async function verifyGuestKvkkRequest(
  ctx: AuthContext,
  id: string,
  code: string,
): Promise<KvkkReceipt | 'not_found' | 'invalid'> {
  const now = ctx.now();
  // The request row is locked, so a second confirmation at the same time waits and then gets the receipt.
  const r = await ctx.db.transaction(async (tx) => {
    const [req] = await tx
      .select()
      .from(schema.kvkkRequests)
      .where(eq(schema.kvkkRequests.id, id))
      .for('update');
    if (!req || req.userId) return 'not_found' as const;
    if (req.status !== 'dogrulama_bekliyor') return { request: req, confirmed: false };
    const [row] = await tx
      .select()
      .from(schema.verifications)
      .where(
        and(eq(schema.verifications.identifier, guestCodeId(id)), gt(schema.verifications.expiresAt, now)),
      )
      .orderBy(desc(schema.verifications.createdAt))
      .limit(1);
    if (!row || !safeEqualHex(row.value, codeHash(ctx.config.secret, guestCodeId(id), code)))
      return 'invalid' as const;
    await tx.delete(schema.verifications).where(eq(schema.verifications.id, row.id));
    const [upd] = await tx
      .update(schema.kvkkRequests)
      .set({ status: 'alindi', verifiedAt: now, updatedAt: now })
      .where(eq(schema.kvkkRequests.id, id))
      .returning();
    if (!upd) return 'not_found' as const;
    await enqueueReview(tx, id);
    return { request: upd, confirmed: true };
  });
  if (r === 'not_found' || r === 'invalid') return r;
  if (!r.confirmed) return receipt(r.request);
  await writeAudit(ctx.db, ctx.config.secret, {
    actorId: null,
    action: 'kvkk.guest_verified',
    subjectType: 'kvkk_request',
    subjectId: id,
  });
  return receipt(r.request);
}
