import type { AccountPurgePayload } from '@kazuist/contracts';
import { enqueueJob } from '@kazuist/db/jobs';
import type { SqlClient } from '../queue.ts';

/**
 * Closes the made up accounts of the closed rehearsal (docs/runbook/ilk-kurulum.md 7). Works from a list of addresses,
 * one per line, and touches nothing outside it. Without `expected` it only reads. With it, it closes every listed
 * account and lets the worker purge it now instead of after the grace period; account.purge stays the only code that
 * deletes, so consents and the audit log keep their rules.
 *
 * All or nothing: one line that may not be deleted, or a count other than the one the operator read in the listing,
 * and no account is touched. The report names lines of the list, never addresses.
 */
export type LineState =
  /** Deletable: open, or closed and waiting for its purge. */
  | 'open'
  | 'closed'
  /** Never existed or already purged. */
  | 'absent'
  /** Refused. */
  | 'not_rehearsal'
  | 'administrator'
  | 'subscription';

export interface RehearsalReport {
  lines: { line: number; state: LineState }[];
  /** Accounts that a deletion would close: the number to pass as `expected`. */
  count: number;
  outcome: 'listed' | 'queued' | 'refused_line' | 'refused_count';
}

/** A made up address: the reserved domain, or a local part that starts with `prova-` on any real domain. */
export const isRehearsalAddress = (email: string): boolean =>
  /^[^\s@]+@example\.invalid$/.test(email) || /^prova-[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

interface Row {
  id: string;
  closed: boolean;
  administrator: boolean;
  subscription: boolean;
}

/** `db` must be one connection (pg.Client, PGlite), not a pool: everything runs in one transaction. */
export async function rehearsalAccounts(
  db: SqlClient,
  list: string,
  expected?: number,
): Promise<RehearsalReport> {
  const wanted = new Map<string, number>();
  for (const [i, raw] of list.split(/\r?\n/).entries()) {
    const email = raw.trim().toLowerCase();
    if (email && !wanted.has(email)) wanted.set(email, i + 1);
  }

  await db.query('begin');
  try {
    const lines: RehearsalReport['lines'] = [];
    const found: Row[] = [];
    for (const [email, line] of wanted) {
      if (!isRehearsalAddress(email)) {
        lines.push({ line, state: 'not_rehearsal' });
        continue;
      }
      const { rows } = await db.query<Row>(
        `select u.id, u.deleted_at is not null as closed,
           exists (select 1 from user_roles r where r.user_id = u.id and r.role_id = 'yonetici') as administrator,
           exists (select 1 from subscriptions s where s.user_id = u.id) as subscription
         from users u where u.email = $1 for update of u`,
        [email],
      );
      const u = rows[0];
      if (!u) lines.push({ line, state: 'absent' });
      else if (u.administrator) lines.push({ line, state: 'administrator' });
      // Ending one needs the payment provider, which only DELETE /v1/me calls.
      else if (u.subscription) lines.push({ line, state: 'subscription' });
      else {
        lines.push({ line, state: u.closed ? 'closed' : 'open' });
        found.push(u);
      }
    }

    const report = { lines, count: found.length };
    const refused = lines.some((l) => ['not_rehearsal', 'administrator', 'subscription'].includes(l.state));
    const outcome =
      expected === undefined
        ? 'listed'
        : refused
          ? 'refused_line'
          : expected !== found.length
            ? 'refused_count'
            : 'queued';
    if (outcome === 'queued') for (const u of found) await close(db, u.id);
    await db.query('commit');
    return { ...report, outcome };
  } catch (err) {
    await db.query('rollback');
    throw err;
  }
}

/** What deleteMe does on the web side (apps/web/src/server/auth/account.ts), with the purge due at once. */
async function close(db: SqlClient, id: string): Promise<void> {
  await db.query(
    `update users set deleted_at = now(), deletion_request_refund = false, updated_at = now()
     where id = $1 and deleted_at is null`,
    [id],
  );
  await db.query('delete from sessions where user_id = $1', [id]);
  const payload: AccountPurgePayload = { userId: id };
  const dedupeKey = `account.purge:${id}`;
  await db.query(
    `update jobs set run_after = now(), updated_at = now()
     where type = 'account.purge' and dedupe_key = $1 and status = 'queued'`,
    [dedupeKey],
  );
  await enqueueJob(db, 'account.purge', payload, { dedupeKey });
  await db.query(
    `insert into audit_log (action, subject_type, subject_id, reason)
     values ('user.deletion_requested', 'user', $1, 'prova hesabı, sunucudan komutla')`,
    [id],
  );
}
