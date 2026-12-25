import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { vector } from '@electric-sql/pglite-pgvector';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrationsFolder } from '../src/migrate.ts';

/** Migration 0011 (ADR-0046) on a database of the previous release that already holds audit rows. */
let pg: PGlite;
let folder: string;
/** Marked deleted, not purged yet; its rows are the target. */
let gone: string;
/** Active account; its rows never change. */
let live: string;
/** Marked deleted too: naming one account must not open the rows of another. */
let other: string;
let before: Row[];

interface Row {
  id: string;
  actor_id: string | null;
  actor_hash: string | null;
  action: string;
  subject_type: string;
  subject_id: string | null;
  reason: string | null;
  diff: Record<string, unknown> | null;
  created_at: Date;
}
const MARK = '[silindi]';
const EMAIL = 'ali.veli+tez@example.invalid';
const ORDER = '3f0c2f5e-8a51-4c0e-9d0b-1f2a3b4c5d6e';
const rows = async <T>(q: string, v: unknown[] = []) => (await pg.query<T>(q, v)).rows;
const audit = () => rows<Row>('select * from audit_log order by action');
const byAction = async (action: string) =>
  (await rows<Row>('select * from audit_log where action = $1', [action]))[0] as Row;
const unkeyed = async (id: string) =>
  (await rows<{ h: string }>(`select encode(sha256(convert_to($1, 'UTF8')), 'hex') h`, [id]))[0]?.h ?? '';
const add = (r: Partial<Omit<Row, 'id' | 'created_at'>> & { action: string }) =>
  pg.query(
    `insert into audit_log (actor_id, actor_hash, action, subject_type, subject_id, reason, diff)
     values ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [
      r.actor_id ?? null,
      r.actor_hash ?? null,
      r.action,
      r.subject_type ?? 'user',
      r.subject_id ?? null,
      r.reason ?? null,
      r.diff ? JSON.stringify(r.diff) : null,
    ],
  );
/** One statement with kazuist.forget_user set for its transaction, always rolled back. */
const asForgetting = async (uid: string, sql: string, v: unknown[] = []) => {
  await pg.query('begin');
  try {
    await pg.query(`select set_config('kazuist.forget_user', $1, true)`, [uid]);
    return (await pg.query(sql, v)).affectedRows;
  } finally {
    await pg.query('rollback');
  }
};
const blocked = /append only/;

beforeAll(async () => {
  folder = mkdtempSync(join(tmpdir(), 'kazuist-0011-'));
  cpSync(migrationsFolder, folder, { recursive: true });
  const path = join(folder, 'meta', '_journal.json');
  const journal = JSON.parse(readFileSync(path, 'utf8')) as { entries: { tag: string }[] };
  journal.entries = journal.entries.filter((e) => e.tag < '0011');
  writeFileSync(path, JSON.stringify(journal));
  pg = await PGlite.create({ extensions: { vector, pg_trgm } });
  await migrate(drizzle(pg), { migrationsFolder: folder });
  const user = async (email: string, deleted: boolean) =>
    (
      await rows<{ id: string }>(
        `insert into users (email, deleted_at) values ($1, ${deleted ? 'now()' : 'null'}) returning id`,
        [email],
      )
    )[0]?.id as string;
  gone = await user(EMAIL, true);
  live = await user('canli@example.invalid', false);
  other = await user('baska@example.invalid', true);

  // One row per way an account id reaches the table (ADR-0046, "Tarama").
  await add({
    action: '01.self',
    actor_id: gone,
    actor_hash: 'keyed',
    subject_id: gone,
    diff: { fields: ['name'] },
  });
  await add({
    action: '02.prefs',
    actor_id: gone,
    actor_hash: 'keyed',
    subject_type: 'notification_prefs',
    subject_id: gone,
    diff: { email: { kampanya: true } },
  });
  await add({ action: '03.no_actor', subject_id: gone });
  await add({
    action: '04.alert',
    subject_type: 'billing',
    reason: 'fatura_bekliyor',
    diff: { userId: gone, orderId: ORDER, totalKurus: 9900 },
  });
  await add({
    action: '05.trigger',
    actor_id: gone,
    actor_hash: await unkeyed(gone),
    subject_type: 'refund_request_item',
    subject_id: ORDER,
    diff: { state: 'basarili', resolvedBy: gone, resolutionReason: `Banka:\n${EMAIL} yazdı` },
  });
  await add({
    action: '06.note',
    actor_id: live,
    actor_hash: 'keyed-live',
    subject_type: 'takedown_request',
    subject_id: ORDER,
    reason: `Ali.Veli+Tez@Example.invalid, no ${gone.toUpperCase()}. Uzun: xali.veli+tez@example.invalid, ${EMAIL}.tr`,
  });
  await add({
    action: '07.live',
    actor_id: live,
    actor_hash: 'keyed-live',
    subject_id: live,
    diff: { userId: live },
  });
  await add({ action: '08.other', actor_id: other, actor_hash: 'keyed-other', subject_id: other });
  await add({ action: '09.flag', actor_id: live, subject_type: 'feature_flag', subject_id: 'kampus' });

  before = await audit();
  await migrate(drizzle(pg), { migrationsFolder });
  await migrate(drizzle(pg), { migrationsFolder });
}, 60_000);

afterAll(async () => {
  await pg.close();
  rmSync(folder, { recursive: true, force: true });
});

describe('migration 0011: the audit log forgets a purged account', () => {
  it('changes no existing row by itself', async () => {
    expect(await audit()).toEqual(before);
  });

  it('still blocks every update and delete outside the purge', async () => {
    for (const set of [
      `subject_id = null`,
      `subject_id = '${MARK}'`,
      `reason = 'x'`,
      `diff = '{}'`,
      `diff = null`,
      `actor_hash = null`,
      `action = 'x'`,
      `subject_type = 'x'`,
      `created_at = now()`,
      `id = gen_random_uuid()`,
      `actor_id = null, subject_id = null`,
      `actor_id = null, actor_hash = null`,
      `actor_id = '${live}'`,
    ])
      await expect(pg.query(`update audit_log set ${set} where action = '01.self'`), set).rejects.toThrow(
        blocked,
      );
    await expect(pg.query(`delete from audit_log where action = '01.self'`)).rejects.toThrow(blocked);
    await expect(pg.query('truncate audit_log')).rejects.toThrow(blocked);
    expect(await audit()).toEqual(before);
  });

  it('blocks everything but the exact result even while an account is being forgotten', async () => {
    const forgotten = (action: string, extra = '') =>
      `update audit_log a set actor_id = n.actor_id, actor_hash = n.actor_hash, subject_id = n.subject_id,
         reason = n.reason, diff = n.diff ${extra}
       from audit_log b, lateral audit_log_without_user(b, '${gone}', '${EMAIL}') n
       where a.id = b.id and a.action = '${action}'`;
    // The exact result passes (rolled back).
    expect(await asForgetting(gone, forgotten('01.self'))).toBe(1);
    // The same with anything else in the row changed does not.
    for (const extra of [
      `, action = 'x'`,
      `, subject_type = 'x'`,
      `, created_at = now()`,
      `, id = gen_random_uuid()`,
    ])
      await expect(asForgetting(gone, forgotten('01.self', extra)), extra).rejects.toThrow(blocked);
    for (const [action, set] of [
      ['01.self', `subject_id = null, actor_id = null`],
      ['01.self', `subject_id = '${live}', actor_id = null`],
      ['01.self', `subject_id = '${MARK}'`],
      ['01.self', `subject_id = '${MARK}', actor_id = null, actor_hash = null`],
      ['01.self', `subject_id = '${MARK}', actor_id = null, diff = null`],
      ['01.self', `subject_id = '${MARK}', actor_id = null, reason = 'x'`],
      ['04.alert', `diff = '{"userId": "${MARK}"}'`],
      ['04.alert', `diff = diff - 'userId'`],
      ['04.alert', `diff = jsonb_set(jsonb_set(diff, '{userId}', '"${MARK}"'), '{totalKurus}', '1')`],
      ['06.note', `reason = '${MARK}'`],
      // Rows of an active account, of another deleted account and without any account.
      ['07.live', `actor_id = null, subject_id = '${MARK}'`],
      ['08.other', `actor_id = null, subject_id = '${MARK}'`],
      ['09.flag', `subject_id = '${MARK}'`],
    ] as const)
      await expect(
        asForgetting(gone, `update audit_log set ${set} where action = '${action}'`),
        set,
      ).rejects.toThrow(blocked);
    await expect(asForgetting(gone, 'delete from audit_log')).rejects.toThrow(blocked);
    expect(await audit()).toEqual(before);
  });

  it('refuses an account that is not marked deleted, by the function and by the trigger', async () => {
    await expect(pg.query('select audit_log_forget_user($1)', [live])).rejects.toThrow(/not marked deleted/);
    await expect(pg.query('select audit_log_forget_user($1)', [ORDER])).rejects.toThrow(/not marked deleted/);
    await expect(
      asForgetting(
        live,
        `update audit_log set actor_id = null, subject_id = '${MARK}' where action = '07.live'`,
      ),
    ).rejects.toThrow(blocked);
    // An id that is no account, for example an order, cannot be taken out either.
    await expect(
      asForgetting(ORDER, `update audit_log set subject_id = '${MARK}' where action = '06.note'`),
    ).rejects.toThrow(blocked);
    expect(await audit()).toEqual(before);
  });

  it('does not let a users.email that is no address open other words of the trail', async () => {
    for (const mail of ['basarili', 'kampus', '@', 'x@', '@example.invalid', '', 'a b@c', '.*', '.*@.*']) {
      await pg.query('begin');
      try {
        await pg.query('update users set email = $1 where id = $2', [mail, other]);
        // Only the row of the account itself, by its id.
        expect((await rows<{ n: number }>('select audit_log_forget_user($1) n', [other]))[0]?.n, mail).toBe(
          1,
        );
        const rest = (await audit()).filter((r) => r.action !== '08.other');
        expect(rest, mail).toEqual(before.filter((r) => r.action !== '08.other'));
      } finally {
        await pg.query('rollback');
      }
    }
    expect(await audit()).toEqual(before);
  });

  it('takes the account out of every column and leaves the rest of the row and the other rows', async () => {
    const r = await rows<{ n: number }>('select audit_log_forget_user($1) n', [gone]);
    expect(r[0]?.n).toBe(6);
    const text = (await rows<{ t: string }>('select to_jsonb(a)::text t from audit_log a'))
      .map((x) => x.t)
      .join('\n');
    expect(text.toLowerCase()).not.toContain(gone);

    const old = (action: string) => before.find((x) => x.action === action) as Row;
    expect(await byAction('01.self')).toEqual({ ...old('01.self'), actor_id: null, subject_id: MARK });
    expect(await byAction('02.prefs')).toEqual({ ...old('02.prefs'), actor_id: null, subject_id: MARK });
    expect(await byAction('03.no_actor')).toEqual({ ...old('03.no_actor'), subject_id: MARK });
    expect(await byAction('04.alert')).toEqual({
      ...old('04.alert'),
      diff: { userId: MARK, orderId: ORDER, totalKurus: 9900 },
    });
    expect(await byAction('05.trigger')).toEqual({
      ...old('05.trigger'),
      actor_id: null,
      actor_hash: null,
      diff: { state: 'basarili', resolvedBy: MARK, resolutionReason: `Banka:\n${MARK} yazdı` },
    });
    // Longer addresses that only contain the e-mail belong to somebody else.
    expect(await byAction('06.note')).toEqual({
      ...old('06.note'),
      reason: `${MARK}, no ${MARK}. Uzun: xali.veli+tez@example.invalid, ${EMAIL}.tr`,
    });
    for (const action of ['07.live', '08.other', '09.flag'])
      expect(await byAction(action)).toEqual(old(action));

    // Nothing left to do, and the permission ended with the call.
    expect((await rows<{ n: number }>('select audit_log_forget_user($1) n', [gone]))[0]?.n).toBe(0);
    expect(
      (await rows<{ v: string }>(`select coalesce(current_setting('kazuist.forget_user', true), '') v`))[0]
        ?.v,
    ).toBe('');
  });

  it('keeps the foreign key action and the rule of consents', async () => {
    await pg.query(
      `insert into consents (user_id, user_hash, kind, version, granted) values ($1, 'h', 'aydinlatma', 'v1', true)`,
      [other],
    );
    await expect(
      asForgetting(other, `update consents set user_id = null, version = 'x' where user_hash = 'h'`),
    ).rejects.toThrow(blocked);
    await pg.query('delete from users where id = $1', [other]);
    expect(await byAction('08.other')).toMatchObject({
      actor_id: null,
      actor_hash: 'keyed-other',
      subject_id: other,
    });
    expect(await rows('select user_id, version from consents')).toEqual([{ user_id: null, version: 'v1' }]);
  });
});
