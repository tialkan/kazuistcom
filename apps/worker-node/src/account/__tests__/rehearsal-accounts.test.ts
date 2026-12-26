import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { vector } from '@electric-sql/pglite-pgvector';
import { migrationsFolder } from '@kazuist/db';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createConsumer } from '../../queue.ts';
import { createPurgeHandler, purgeAccount } from '../purge.ts';
import { rehearsalAccounts } from '../rehearsal-accounts.ts';
import { isRehearsalAddress } from '../rehearsal-address.ts';

let db: PGlite;
beforeAll(async () => {
  db = await PGlite.create({ extensions: { vector, pg_trgm } });
  await migrate(drizzle(db), { migrationsFolder });
}, 120_000);
afterAll(() => db.close());

const rows = async <T>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows;
const add = async (email: string) => {
  const [u] = await rows<{ id: string }>('insert into users (email) values ($1) returning id', [email]);
  const id = u?.id as string;
  await db.query(
    `insert into sessions (user_id, token, expires_at) values ($1::uuid, $1::text, now() + interval '1 day')`,
    [id],
  );
  return id;
};
const open = async () =>
  (await rows<{ email: string }>('select email from users where deleted_at is null order by email')).map(
    (r) => r.email,
  );
const jobs = () =>
  rows<{ user: string; due: boolean; status: string }>(
    `select payload ->> 'userId' as user, run_after <= now() as due, status::text from jobs where type = 'account.purge'`,
  );
const work = () =>
  createConsumer(db, 'test', { 'account.purge': createPurgeHandler({ db, secret: 's' }) }).runOnce(
    'account.purge',
    20,
  );

const outsiders = [
  'ayse@kulular.example',
  'listede-yok@example.invalid',
  'prova-listede-yok@kulular.example',
];
beforeEach(async () => {
  for (const t of ['jobs', 'user_roles', 'subscriptions', 'users']) await db.query(`delete from ${t}`);
  for (const e of outsiders) await add(e);
});

describe('rehearsal accounts', () => {
  it('tells a rehearsal address from a real one', () => {
    for (const e of ['a@example.invalid', 'prova-1@kulular.com', 'prova-ekip+3@kulular.com'])
      expect(isRehearsalAddress(e), e).toBe(true);
    for (const e of [
      'ayse@kulular.com',
      'a@example.invalid.com',
      'a@b@example.invalid',
      'aprova-1@kulular.com',
      'prova@kulular.com',
      'x@prova-1.com',
      'prova-1',
    ])
      expect(isRehearsalAddress(e), e).toBe(false);
  });

  it('only lists by default, by line number and without an address', async () => {
    await add('prova-1@kulular.example');
    const r = await rehearsalAccounts(db, ' Prova-1@Kulular.example \r\n\nhic-yok@example.invalid\n');
    expect(r).toEqual({
      lines: [
        { line: 1, state: 'open' },
        { line: 3, state: 'absent' },
      ],
      count: 1,
      outcome: 'listed',
    });
    expect(await open()).toContain('prova-1@kulular.example');
    expect(await jobs()).toEqual([]);
  });

  it('purges the listed accounts at once and no other', async () => {
    const a = await add('prova-1@kulular.example');
    const b = await add('b@example.invalid');
    // Closed on the page earlier: its purge would wait two weeks.
    await db.query('update users set deleted_at = now() where id = $1', [b]);
    await db.query(
      `insert into jobs (type, payload, dedupe_key, run_after)
       values ('account.purge', jsonb_build_object('userId', $1::text), 'account.purge:' || $1::text, now() + interval '14 days')`,
      [b],
    );
    const list = 'prova-1@kulular.example\nb@example.invalid\nb@example.invalid';
    expect((await rehearsalAccounts(db, list, 2)).outcome).toBe('queued');
    expect((await jobs()).sort((x, y) => (x.user < y.user ? -1 : 1))).toEqual(
      [a, b].sort().map((user) => ({ user, due: true, status: 'queued' })),
    );
    expect(await rows('select 1 from sessions where user_id = any($1)', [[a, b]])).toEqual([]);
    expect(await work()).toBe(2);
    expect(
      (await rows<{ email: string }>('select email from users order by email')).map((r) => r.email),
    ).toEqual([...outsiders].sort());
    expect(await rows('select 1 from sessions')).toHaveLength(outsiders.length);
    // The audit trail went through the purge: the request is there, the account is not.
    const audit = await rows<{ action: string; subject_id: string | null }>(
      'select action, subject_id from audit_log',
    );
    expect(audit.filter((x) => x.action === 'user.deletion_requested').map((x) => x.subject_id)).toEqual([
      '[silindi]',
      '[silindi]',
    ]);
    expect(audit.filter((x) => x.action === 'user.purged')).toHaveLength(2);
    expect((await rehearsalAccounts(db, list, 0)).lines.map((l) => l.state)).toEqual(['absent', 'absent']);
  });

  it.each([
    ['a real address', 'ayse@kulular.example', 'not_rehearsal'],
    ['an administrator', 'prova-yonetici@kulular.example', 'administrator'],
    ['a subscriber', 'prova-abone@kulular.example', 'subscription'],
  ])('refuses the whole list for %s', async (_what, email, state) => {
    await add('prova-1@kulular.example');
    if (state === 'administrator') {
      const id = await add(email);
      await db.query(`insert into user_roles (user_id, role_id) values ($1, 'yonetici')`, [id]);
    }
    if (state === 'subscription') {
      const id = await add(email);
      await db.query(
        `with t as (insert into price_tables (version, effective_from, operations) values ('deneme', now(), '{}') returning id),
           p as (insert into products (code, kind, price_table_id, price_kurus) select 'deneme', 'abonelik', id, 1 from t
                 returning id)
         insert into subscriptions (user_id, product_id, channel, provider_ref, status)
         select $1, id, 'web', 'deneme', 'aktif' from p`,
        [id],
      );
    }
    const before = await open();
    for (const n of [1, 2]) {
      const r = await rehearsalAccounts(db, `prova-1@kulular.example\n${email}`, n);
      expect(r.outcome).toBe('refused_line');
      expect(r.lines[1]).toEqual({ line: 2, state });
    }
    expect(await open()).toEqual(before);
    expect(await jobs()).toEqual([]);
  });

  it('refuses a count other than the one that was listed', async () => {
    await add('prova-1@kulular.example');
    expect((await rehearsalAccounts(db, 'prova-1@kulular.example', 2)).outcome).toBe('refused_count');
    expect(await open()).toContain('prova-1@kulular.example');
    expect(await jobs()).toEqual([]);
  });
});

describe('account.purge and the codes of other people', () => {
  it('deletes the codes of the account and leaves an address that only contains it', async () => {
    const id = await add('a@kulular.example');
    const other = await add('ba@kulular.example');
    const mine = [
      'sign-in-otp-a@kulular.example',
      'email-verification-otp-A@kulular.example',
      'forget-password-otp-a@kulular.example',
      `change-email-otp-${id}:yeni@kulular.example`,
      `change-email-otp-${other}:a@kulular.example`,
    ];
    const theirs = [
      'sign-in-otp-ba@kulular.example',
      'email-verification-otp-ba@kulular.example',
      'forget-password-otp-a@kulular.example.com',
      'sign-in-otp-x-otp-a@kulular.example',
      `change-email-otp-${other}:ba@kulular.example`,
    ];
    for (const i of [...mine, ...theirs])
      await db.query(`insert into verifications (identifier, value, expires_at) values ($1, 'x', now())`, [
        i,
      ]);
    await db.query(`insert into verifications (identifier, value, expires_at) values ('2fa-1', $1, now())`, [
      id,
    ]);
    await db.query('update users set deleted_at = now() where id = $1', [id]);
    await purgeAccount({ db, secret: 's' }, { userId: id });
    const left = await rows<{ identifier: string }>('select identifier from verifications');
    expect(left.map((r) => r.identifier).sort()).toEqual([...theirs].sort());
  });
});
