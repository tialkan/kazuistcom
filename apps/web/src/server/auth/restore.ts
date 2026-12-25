import { and, eq, sql } from 'drizzle-orm';
import { writeAudit } from './audit.ts';
import { schema, type Db } from './db.ts';

/**
 * A closed account until its purge. DELETE /v1/me only marks the row (account.ts deleteMe); the data goes with
 * account.purge after the waiting period. Whoever proves the address with a sign in code may open the account again in
 * that time (auth.ts, hooks.before). It never happens by itself: signing in without the explicit choice changes nothing.
 */
export interface ClosedAccount {
  id: string;
  /** The purge may start from here on. */
  purgeAt: Date;
}

export const purgeDate = (deletedAt: Date, graceDays: number) =>
  new Date(deletedAt.getTime() + graceDays * 86_400_000);

/** 9 Ocak 2027, in Turkish time. */
export const dayTr = (d: Date) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'Europe/Istanbul' }).format(d);

export async function closedAccount(db: Db, email: string, graceDays: number): Promise<ClosedAccount | null> {
  const [u] = await db
    .select({ id: schema.users.id, deletedAt: schema.users.deletedAt })
    .from(schema.users)
    .where(eq(schema.users.email, email.toLowerCase()));
  return u?.deletedAt ? { id: u.id, purgeAt: purgeDate(u.deletedAt, graceDays) } : null;
}

/**
 * Opens the account and takes its purge out of the queue, in one transaction. The purge locks the same row first and
 * skips an account that is not deleted, so a job a worker has already claimed does no harm. The audit row is also what
 * takes the account off the deletion list of the backups (infra/backup/sql/deletions-export.sql).
 * Subscriptions ended by the deletion stay ended.
 */
export async function restoreAccount(
  db: Db,
  secret: string,
  account: { id: string; email: string },
  graceDays: number,
  now: Date,
): Promise<void> {
  const userId = account.id;
  await db.transaction(async (tx) => {
    const [u] = await tx
      .select({ deletedAt: schema.users.deletedAt, email: schema.users.email })
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .for('update');
    // Another address is the tombstone of an account that was purged in the meantime.
    if (!u?.deletedAt || u.email !== account.email.toLowerCase() || purgeDate(u.deletedAt, graceDays) <= now)
      return;
    await tx
      .update(schema.users)
      .set({ deletedAt: null, deletionRequestRefund: sql`default`, updatedAt: now })
      .where(eq(schema.users.id, userId));
    await tx
      .delete(schema.jobs)
      .where(
        and(
          eq(schema.jobs.type, 'account.purge'),
          eq(schema.jobs.dedupeKey, `account.purge:${userId}`),
          eq(schema.jobs.status, 'queued'),
        ),
      );
    await writeAudit(tx as unknown as Db, secret, {
      actorId: userId,
      action: 'user.deletion_cancelled',
      subjectType: 'user',
      subjectId: userId,
    });
  });
}
