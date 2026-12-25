import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { safeErrorFields, type ServiceLog } from '@kazuist/log';
import type { SqlClient } from '../queue.ts';
import type { EmailTransport } from './types.ts';

/**
 * Mail to the staff address about KVKK applications and takedown requests: when one arrives and once more before its
 * time runs out. Nothing of the application goes into the mail, only its kind, number and last day; reading and
 * answering: docs/runbook/basvurular.md. The open items are those of the staff queue (review_queue), so an application
 * without an account appears after its sender has confirmed the address, and a concluded one is not reported again.
 *
 * What was reported is written to review_queue.payload.notice after the provider took the mail: a crash in between
 * repeats a mail and never drops one.
 */
export interface StaffNoticeDeps {
  db: SqlClient;
  /** STAFF_NOTICE_EMAIL. */
  to: string | undefined;
  email: EmailTransport | undefined;
  now?: () => Date;
  log?: ServiceLog;
}

/** One plain address, or undefined (same rule as apps/web/src/server/env.ts staffNoticeEmail). */
export function staffAddress(v: string | undefined): string | undefined {
  const s = v?.trim();
  return s && /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(s) ? s : undefined;
}

const CHECK_MS = 60_000;
/** A burst of applications becomes one mail. */
const BETWEEN_MAILS_MS = 10 * 60_000;
const AFTER_ERROR_MS = 5 * 60_000;
const DAY_MS = 86_400_000;
const MAX_LINES = 50;

/** Ten days before the last day of 30 and a day before the end of the 72 hours. */
const PENDING_SQL = `
with open as (
  select q.id, q.created_at, q.subject_type, q.subject_id, coalesce(q.payload -> 'notice', '{}'::jsonb) as notice,
         coalesce(k.due_at, t.due_at) as due_at,
         case when t.status = 'bekliyor' then t.hide_due_at end as hide_due_at
  from review_queue q
  left join kvkk_requests k on q.subject_type = 'kvkk_request' and k.id = q.subject_id
  left join takedown_requests t on q.subject_type = 'takedown_request' and t.id = q.subject_id
  where q.decision is null and q.queue in ('kvkk-requests', 'takedowns') and (k.id is not null or t.id is not null)
), due as (
  select *, notice -> 'new' is null as is_new,
         notice -> 'due' is null and due_at - interval '10 days' <= $1 as due_soon,
         notice -> 'hide' is null and hide_due_at - interval '24 hours' <= $1 as hide_soon
  from open
)
select id, subject_type, subject_id, due_at, hide_due_at, is_new, due_soon, hide_soon,
       count(*) over ()::int as waiting
from due where is_new or due_soon or hide_soon
order by least(due_at, hide_due_at), created_at
limit ${MAX_LINES}`;

interface PendingRow {
  id: string;
  subject_type: 'kvkk_request' | 'takedown_request';
  subject_id: string;
  due_at: Date | null;
  hide_due_at: Date | null;
  is_new: boolean;
  due_soon: boolean | null;
  hide_soon: boolean | null;
  waiting: number;
}

const s = tr.eposta.basvuru;
const inTurkey = (d: Date, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('tr-TR', { ...o, timeZone: 'Europe/Istanbul' }).format(d);
const day = (d: Date) => inTurkey(d, { dateStyle: 'long' });
const time = (d: Date) => inTurkey(d, { hour: '2-digit', minute: '2-digit' });

function line(r: PendingRow): string {
  const kvkk = r.subject_type === 'kvkk_request';
  const parts = [`${kvkk ? s.kvkk : s.kaldirma}, ${s.kayit.replace('{no}', r.subject_id)}`];
  if (r.hide_due_at) parts.push(s.gizleme.replace('{an}', `${day(r.hide_due_at)} ${time(r.hide_due_at)}`));
  if (r.due_at) parts.push((kvkk ? s.cevap : s.sonuc).replace('{gun}', day(r.due_at)));
  return `${r.is_new ? s.yeni : s.doluyor}: ${parts.join(', ')}`;
}

/** Runner tick: looks once a minute, returns how many items the mail named. Never throws. */
export function staffNoticeTick(deps: StaffNoticeDeps): () => Promise<number> {
  const now = deps.now ?? (() => new Date());
  const log = deps.log ?? (() => {});
  const to = staffAddress(deps.to);
  const { email } = deps;
  let next = 0;
  return async () => {
    const at = now();
    if (at.getTime() < next) return 0;
    next = at.getTime() + CHECK_MS;
    try {
      const { rows } = await deps.db.query<PendingRow>(PENDING_SQL, [at]);
      if (!to || !email) {
        log('staff notices off: STAFF_NOTICE_EMAIL or MAIL_SMTP_URL is missing or malformed', {
          waiting: rows[0]?.waiting ?? 0,
        });
        next = at.getTime() + DAY_MS;
        return 0;
      }
      if (!rows.length) return 0;
      await email.send({
        to,
        subject: s.konu.replace('{sayi}', String(rows.length)),
        text: `${rows.map(line).join('\n')}\n\n${s.son}`,
      });
      await deps.db.query(
        `update review_queue q
         set payload = q.payload || jsonb_build_object('notice', coalesce(q.payload -> 'notice', '{}'::jsonb) || m.marks)
         from jsonb_to_recordset($1::jsonb) as m(id uuid, marks jsonb) where q.id = m.id`,
        [
          JSON.stringify(
            rows.map((r) => ({
              id: r.id,
              marks: Object.fromEntries(
                (['new', 'due', 'hide'] as const)
                  .filter((k) => (k === 'new' ? r.is_new : k === 'due' ? r.due_soon : r.hide_soon))
                  .map((k) => [k, at.toISOString()]),
              ),
            })),
          ),
        ],
      );
      next = at.getTime() + BETWEEN_MAILS_MS;
      return rows.length;
    } catch (err) {
      // The provider's error can carry the address: the class only.
      log('staff notice failed', safeErrorFields(err));
      next = at.getTime() + AFTER_ERROR_MS;
      return 0;
    }
  };
}
