import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { deleteMe } from '../account.ts';
import { decideQueueItem } from '../admin.ts';
import { schema } from '../db.ts';
import { confirmEduVerification, EDU_MAX_ATTEMPTS } from '../edu.ts';
import type { Principal } from '../guard.ts';
import { authHandler, eduStart, kvkkGuestPost, kvkkGuestVerify, meGet } from '../handlers.ts';
import { createKvkkRequest } from '../kvkk.ts';
import { createTakedownRequest } from '../takedown.ts';
import { api, authReq, createHarness, signUp, type Harness } from './harness.ts';

/** Two requests at once, and a step that fails half way: each case left inconsistent rows before it was fixed. */

let h: Harness;
const body = async (r: Response) => JSON.parse(await r.text());
const post = (data: unknown) => ({ method: 'POST', body: JSON.stringify(data) });

beforeAll(async () => {
  h = await createHarness();
}, 60_000);
afterAll(async () => {
  await h.pg.close();
});

async function user(email: string): Promise<{ token: string; p: Principal }> {
  const { token } = await signUp(email);
  const id = (await body(await meGet(api('/v1/me', token)))).id as string;
  return { token, p: { userId: id, sessionId: '', email, emailVerified: false, roles: [] } };
}

describe('edu.tr code attempts', () => {
  it('parallel wrong codes all count, so the attempt limit cannot be passed by sending them at once', async () => {
    const { token, p } = await user('deneme-yarisi@example.invalid');
    const email = 'yarisma@ogr.deneme.edu.tr';
    expect((await eduStart(api('/v1/me/edu-verification', token, post({ email })))).status).toBe(204);
    const code = h.mailer.last(email, 'edu')?.code ?? '';
    const wrong = code === '000000' ? '111111' : '000000';
    const confirm = (c: string) =>
      confirmEduVerification(h.db, h.ctx.config.secret, p.userId, c, h.clock.now);
    await Promise.all(Array.from({ length: EDU_MAX_ATTEMPTS + 3 }, () => confirm(wrong)));
    expect(await confirm(code)).toBe('invalid');
    const [row] = await h.db
      .select()
      .from(schema.eduVerifications)
      .where(eq(schema.eduVerifications.userId, p.userId));
    expect(row).toMatchObject({ attempts: EDU_MAX_ATTEMPTS, verifiedAt: null });
  });
});

describe('account deletion', () => {
  const purgeJobs = async (userId: string) =>
    (
      await h.pg.query<{ id: string; run_after: Date }>(
        `select id, run_after from jobs where type = 'account.purge' and dedupe_key = $1`,
        [`account.purge:${userId}`],
      )
    ).rows;

  it('two deletions at once return the same purge job', async () => {
    const { p } = await user('cift-silme@example.invalid');
    const [a, b] = await Promise.all([deleteMe(h.ctx, p), deleteMe(h.ctx, p)]);
    expect(a).toBe(b);
    expect(await purgeJobs(p.userId)).toHaveLength(1);
  });

  it('a queued purge from an earlier deletion is moved to the new grace period', async () => {
    const { p } = await user('eski-is@example.invalid');
    await h.pg.query(
      `insert into jobs (type, payload, dedupe_key, run_after) values ('account.purge', $1::jsonb, $2, now())`,
      [JSON.stringify({ userId: p.userId }), `account.purge:${p.userId}`],
    );
    const id = await deleteMe(h.ctx, p);
    const jobs = await purgeJobs(p.userId);
    expect(jobs.map((j) => j.id)).toEqual([id]);
    expect(jobs[0]?.run_after.getTime()).toBe(h.clock.now.getTime() + 14 * 86_400_000);
  });

  it('the account stays usable when the purge job cannot be queued', async () => {
    const { token, p } = await user('yarim-silme@example.invalid');
    await h.pg.exec(
      `create function test_refuse_purge() returns trigger language plpgsql as
         $$ begin if new.type = 'account.purge' then raise exception 'refused'; end if; return new; end $$;
       create trigger test_refuse_purge before insert on jobs for each row execute function test_refuse_purge();`,
    );
    try {
      await expect(deleteMe(h.ctx, p)).rejects.toThrow();
    } finally {
      await h.pg.exec('drop trigger test_refuse_purge on jobs; drop function test_refuse_purge();');
    }
    expect((await meGet(api('/v1/me', token))).status).toBe(200);
  });
});

describe('queue decisions made at the same time', () => {
  let actor: string;
  let n = 0;
  beforeAll(async () => {
    actor = (await user('yaris-editor@example.invalid')).p.userId;
  });

  async function record(): Promise<string> {
    n += 1;
    const { rows } = await h.pg.query<{ id: string }>(
      `insert into records (type, title, authority_class, license_basis, source_url, source_key, fetched_at, text)
       values ('karar', 'Ornek', 'emsal', 'FSEK m.31', 'https://example.invalid/k/y', $1, now(), 'metin')
       returning id`,
      [`test:yaris:${n}`],
    );
    return rows[0]?.id as string;
  }
  /** A takedown request on the record and its open review item. */
  async function request(rec: string): Promise<{ id: string; item: string }> {
    const id = await createTakedownRequest(h.ctx, {
      kind: 'kisisel_veri',
      targetType: 'record',
      targetId: rec,
      reason: 'Adim geciyor',
      contactEmail: 'k@example.invalid',
    });
    const [item] = await h.db
      .select({ id: schema.reviewQueueItems.id })
      .from(schema.reviewQueueItems)
      .where(eq(schema.reviewQueueItems.subjectId, id));
    return { id, item: item?.id as string };
  }
  const decide = (item: string, decision: 'onay' | 'ret') =>
    decideQueueItem(h.ctx, actor, 'takedowns', item, { decision });
  const hidden = async (rec: string) =>
    (await h.pg.query<{ hidden_at: Date | null }>('select hidden_at from records where id = $1', [rec]))
      .rows[0]?.hidden_at != null;

  it('one of two opposite takedown decisions wins and the record matches it', async () => {
    const rec = await record();
    const t = await request(rec);
    expect(await decide(t.item, 'onay')).toBe('ok');
    const results = await Promise.all([decide(t.item, 'ret'), decide(t.item, 'onay')]);
    expect([...results].sort()).toEqual(['not_found', 'ok']);
    const [row] = await h.db
      .select()
      .from(schema.takedownRequests)
      .where(eq(schema.takedownRequests.id, t.id));
    expect(await hidden(rec)).toBe(row?.decision === 'kalici_kaldirma');
  });

  it('a doubled hiding decision hides once and never concludes the request', async () => {
    const rec = await record();
    const t = await request(rec);
    const results = await Promise.all([decide(t.item, 'onay'), decide(t.item, 'onay')]);
    expect([...results].sort()).toEqual(['not_found', 'ok']);
    const [row] = await h.db
      .select()
      .from(schema.takedownRequests)
      .where(eq(schema.takedownRequests.id, t.id));
    expect(row?.status).toBe('gecici_gizlendi');
  });

  it('rejecting the last two requests on a record at once shows it again', async () => {
    const rec = await record();
    const a = await request(rec);
    const b = await request(rec);
    await decide(a.item, 'onay');
    await decide(b.item, 'onay');
    expect(await Promise.all([decide(a.item, 'ret'), decide(b.item, 'ret')])).toEqual(['ok', 'ok']);
    expect(await hidden(rec)).toBe(false);
  });

  it('one of two opposite KVKK decisions wins', async () => {
    const { p } = await user('kvkk-yaris@example.invalid');
    const [req] = await h.db
      .insert(schema.kvkkRequests)
      .values({
        userId: p.userId,
        requesterHash: 'h',
        contactEmail: p.email,
        kind: 'silme',
        detail: 'x',
      })
      .returning();
    const [item] = await h.db
      .insert(schema.reviewQueueItems)
      .values({ queue: 'kvkk-requests', subjectType: 'kvkk_request', subjectId: req?.id })
      .returning();
    const go = (decision: 'onay' | 'ret') =>
      decideQueueItem(h.ctx, actor, 'kvkk-requests', item?.id as string, { decision });
    const results = await Promise.all([go('onay'), go('ret')]);
    expect([...results].sort()).toEqual(['not_found', 'ok']);
  });
});

describe('an application that cannot reach the staff queue is not recorded', () => {
  it('takedown request and KVKK application of a user', async () => {
    const { rows } = await h.pg.query<{ id: string }>(
      `insert into records (type, title, authority_class, license_basis, source_url, source_key, fetched_at, text)
       values ('karar', 'Ornek', 'emsal', 'FSEK m.31', 'https://example.invalid/k/y', 'test:kuyruk', now(), 'metin')
       returning id`,
    );
    const { p } = await user('kuyruksuz@example.invalid');
    await h.pg.exec(
      `create function test_refuse_queue() returns trigger language plpgsql as
         $$ begin raise exception 'refused'; end $$;
       create trigger test_refuse_queue before insert on review_queue
         for each row execute function test_refuse_queue();`,
    );
    try {
      await expect(
        createTakedownRequest(h.ctx, {
          kind: 'telif',
          targetType: 'record',
          targetId: rows[0]?.id as string,
          reason: 'x',
          contactEmail: 'k@example.invalid',
        }),
      ).rejects.toThrow();
      await expect(
        createKvkkRequest(h.ctx, p, { kind: 'silme', detail: 'x', replyChannel: 'eposta' }),
      ).rejects.toThrow();
    } finally {
      await h.pg.exec('drop trigger test_refuse_queue on review_queue; drop function test_refuse_queue();');
    }
    expect(
      await h.db
        .select()
        .from(schema.takedownRequests)
        .where(eq(schema.takedownRequests.targetId, rows[0]?.id as string)),
    ).toHaveLength(0);
    expect(
      await h.db.select().from(schema.kvkkRequests).where(eq(schema.kvkkRequests.userId, p.userId)),
    ).toHaveLength(0);
  });
});

describe('KVKK application without an account', () => {
  it('confirming twice at once queues one review item', async () => {
    const email = 'cift-onay@example.invalid';
    const res = await kvkkGuestPost(
      api(
        '/v1/kvkk-requests/guest',
        null,
        post({
          kind: 'silme',
          detail: 'Karar metninde adim geciyor.',
          requesterName: 'Deneme Kisi',
          nationality: 'TR',
          identityNumber: '10000000146',
          address: 'Ornek Mahallesi 1. Sokak No 1 Ankara',
          contactEmail: email,
          relation: 'diger',
          replyChannel: 'eposta',
          declaration: true,
        }),
      ),
    );
    const { id } = await body(res);
    const code = h.mailer.last(email, 'kvkk-guest')?.code ?? '';
    const verify = () => kvkkGuestVerify(api('/v1/kvkk-requests/guest/verify', null, post({ id, code })));
    const both = await Promise.all([verify(), verify()]);
    expect(both.map((r) => r.status)).toEqual([200, 200]);
    const items = await h.db
      .select()
      .from(schema.reviewQueueItems)
      .where(eq(schema.reviewQueueItems.subjectId, id));
    expect(items).toHaveLength(1);
  });
});

describe('TOTP secret', () => {
  it('is not readable again from a session opened with an e-mail code', async () => {
    const email = 'totp-okuma@example.invalid';
    await signUp(email);
    const signIn = async () => {
      await authHandler(authReq('/email-otp/send-verification-otp', { email, type: 'sign-in' }));
      const otp = h.mailer.last(email, 'sign-in')?.code;
      const r = await authHandler(authReq('/sign-in/email-otp', { email, otp }));
      return r.headers.get('set-auth-token') ?? '';
    };
    const call = (path: string, token: string) => authHandler(api(`/auth${path}`, token, post({})));
    // The first code sign in proves the address and drops the password, so the account is passwordless.
    expect((await call('/two-factor/enable', await signIn())).status).toBe(200);
    const res = await call('/two-factor/get-totp-uri', await signIn());
    expect(res.status).toBe(404);
    expect(await res.text()).not.toContain('secret=');
  });
});
