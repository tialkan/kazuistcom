import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { vector } from '@electric-sql/pglite-pgvector';
import { migrationsFolder } from '@kazuist/db';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { SqlClient } from '../../queue.ts';
import { staffAddress, staffNoticeTick } from '../staff-notices.ts';
import type { EmailMessage } from '../types.ts';

/** Mail to the staff address about applications with a legal deadline (review of 25 December 2026, B1). */
let pg: PGlite;
let now: Date;
let sent: EmailMessage[];
let failing: boolean;
let logs: [string, unknown][];
let tick: () => Promise<number>;
const MIN = 60_000;
const DAY = 86_400_000;
const later = (ms: number) => (now = new Date(now.getTime() + ms));
const make = (to: string | undefined = 'kurum@example.invalid', mail = true) =>
  staffNoticeTick({
    db: pg as unknown as SqlClient,
    to,
    email: mail
      ? {
          async send(m) {
            if (failing) throw new Error('provider down');
            sent.push(m);
            return { messageId: 'x' };
          },
        }
      : undefined,
    now: () => now,
    log: (msg, extra) => logs.push([msg, extra]),
  });

beforeAll(async () => {
  pg = await PGlite.create({ extensions: { vector, pg_trgm } });
  await migrate(drizzle(pg), { migrationsFolder });
}, 120_000);
afterAll(() => pg.close());
beforeEach(async () => {
  await pg.exec('truncate review_queue, kvkk_requests, takedown_requests cascade');
  now = new Date('2026-12-26T09:00:00Z');
  sent = [];
  logs = [];
  failing = false;
  tick = make();
});

async function kvkk(status = 'alindi'): Promise<string> {
  const id = randomUUID();
  await pg.query(
    `insert into kvkk_requests (id, requester_hash, requester_name, contact_email, relation, kind, detail, reply_channel,
       status, received_at, due_at)
     values ($1, 'h', 'Gizli Kisi', 'gizli@example.invalid', 'kullanici', 'silme', 'Gizli talep metni', 'eposta',
       $2, $3, $3::timestamptz + interval '30 days')`,
    [id, status, now],
  );
  if (status !== 'dogrulama_bekliyor') await queue('kvkk-requests', 'kvkk_request', id);
  return id;
}
const queue = (q: string, type: string, id: string) =>
  pg.query('insert into review_queue (queue, subject_type, subject_id) values ($1, $2, $3)', [q, type, id]);
async function takedown(kind = 'kisisel_veri'): Promise<string> {
  const id = randomUUID();
  await pg.query(
    `insert into takedown_requests (id, kind, target_type, target_id, reason, contact_email, hide_due_at, due_at)
     values ($1, $2::takedown_kind, 'kampus_post', $3, 'Gizli gerekce', 'gizli@example.invalid', $4::timestamptz + interval '72 hours',
       case when $2::takedown_kind = 'kisisel_veri' then $4::timestamptz + interval '30 days' end)`,
    [id, kind, randomUUID(), now],
  );
  await queue('takedowns', 'takedown_request', id);
  return id;
}

describe('staff notices', () => {
  it('names the kind, the number and the last day of a new application once, and nothing else about it', async () => {
    const a = await kvkk();
    const b = await takedown();
    expect(await tick()).toBe(2);
    expect(sent).toHaveLength(1);
    const m = sent[0] as EmailMessage;
    expect(m.to).toBe('kurum@example.invalid');
    expect(m.text).toContain(`KVKK başvurusu, kayıt ${a}, cevap için son gün 25 Ocak 2027`);
    expect(m.text).toContain(`Kaldırma talebi, kayıt ${b}, gizleme kararı için son an 29 Aralık 2026 12:00`);
    expect(m.text).toContain('sonuç için son gün 25 Ocak 2027');
    expect(m.subject + m.text).not.toMatch(/gizli|silme|@/i);
    for (let i = 0; i < 5; i++) {
      later(20 * MIN);
      expect(await tick()).toBe(0);
    }
    expect(sent).toHaveLength(1);
  });

  it('reminds once more ten days before the last day, unless it was concluded', async () => {
    const open = await kvkk();
    const done = await kvkk();
    await tick();
    later(19 * DAY);
    expect(await tick()).toBe(0);
    await pg.query("update review_queue set decision = 'onay' where subject_id = $1", [done]);
    later(DAY);
    expect(await tick()).toBe(1);
    expect(sent[1]?.text).toContain(`Süre doluyor: KVKK başvurusu, kayıt ${open}`);
    expect(sent[1]?.text).not.toContain(done);
    later(5 * DAY);
    expect(await tick()).toBe(0);
  });

  it('reminds of the 72 hour hiding decision a day before it ends, only while it is undecided', async () => {
    const waiting = await takedown('telif');
    const hidden = await takedown('telif');
    await tick();
    expect(sent[0]?.text).not.toContain('sonuç için');
    await pg.query("update takedown_requests set status = 'gecici_gizlendi' where id = $1", [hidden]);
    later(2 * DAY + MIN);
    expect(await tick()).toBe(1);
    expect(sent[1]?.text).toContain(waiting);
    expect(sent[1]?.text).not.toContain(hidden);
  });

  it('says it once when a request turns up after its reminder date', async () => {
    const id = await kvkk();
    later(25 * DAY);
    expect(await tick()).toBe(1);
    expect(sent[0]?.text.split(id)).toHaveLength(2);
    later(20 * MIN);
    expect(await tick()).toBe(0);
  });

  it('puts a burst into one mail every ten minutes, at most fifty lines each', async () => {
    for (let i = 0; i < 60; i++) await kvkk();
    expect(await tick()).toBe(50);
    later(MIN);
    expect(await tick()).toBe(0);
    later(10 * MIN);
    expect(await tick()).toBe(10);
    expect(sent).toHaveLength(2);
  });

  it('keeps an application that could not be mailed and tries again; the worker goes on', async () => {
    await kvkk();
    failing = true;
    expect(await tick()).toBe(0);
    failing = false;
    later(MIN);
    expect(await tick()).toBe(0); // a provider that is down is not asked every minute
    later(5 * MIN);
    expect(await tick()).toBe(1);
    expect(JSON.stringify(logs)).not.toContain('provider down');
    expect(logs).toHaveLength(1);
  });

  it('does not report an application whose sender has not confirmed the address', async () => {
    await kvkk('dogrulama_bekliyor');
    expect(await tick()).toBe(0);
  });

  it('warns in the log when there is no address or no provider, once a day, and keeps the applications', async () => {
    await kvkk();
    for (const t of [make('degil'), make('a@example.invalid', false)]) {
      logs = [];
      for (let i = 0; i < 3; i++) {
        expect(await t()).toBe(0);
        later(20 * MIN);
      }
      expect(logs).toEqual([[expect.stringContaining('STAFF_NOTICE_EMAIL'), { waiting: 1 }]]);
    }
    expect(await tick()).toBe(1);
  });

  it('keeps other fields of the queue payload', async () => {
    const id = await kvkk();
    await pg.query(`update review_queue set payload = '{"a":1}' where subject_id = $1`, [id]);
    await tick();
    const { rows } = await pg.query<{ payload: Record<string, unknown> }>(
      'select payload from review_queue where subject_id = $1',
      [id],
    );
    expect(rows[0]?.payload).toEqual({ a: 1, notice: { new: now.toISOString() } });
  });
});

it('takes one plain address only', () => {
  expect(staffAddress(' kvkk@example.invalid ')).toBe('kvkk@example.invalid');
  for (const v of [undefined, '', 'yok', 'a@b', 'a@b.invalid, c@d.invalid', 'Ad <a@b.invalid>'])
    expect(staffAddress(v)).toBeUndefined();
});
