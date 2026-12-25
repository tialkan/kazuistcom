-- Runs right after a restore, before any application starts (infra/backup/restore.sh). Accounts on the list that the
-- backup brought back as active are marked deleted again, their sessions end, and account.purge is queued for its
-- original time; worker-node then removes the data with the same code as a normal deletion. A deletion requested
-- before the backup needs nothing: its job came back with the database. Prints counts only.
BEGIN;
CREATE TEMP TABLE reapplied (step text, n bigint) ON COMMIT DROP;
WITH x AS (
  UPDATE users u SET deleted_at = d.requested_at, updated_at = now()
  FROM deletion_list d WHERE u.id = d.user_id AND u.deleted_at IS NULL
  RETURNING 1
) INSERT INTO reapplied SELECT 'marked', count(*) FROM x;
WITH x AS (
  DELETE FROM sessions s USING users u WHERE u.id = s.user_id AND u.deleted_at IS NOT NULL
  RETURNING 1
) INSERT INTO reapplied SELECT 'sessions', count(*) FROM x;
WITH x AS (
  INSERT INTO jobs (type, payload, dedupe_key, run_after)
  SELECT 'account.purge', jsonb_build_object('userId', u.id), 'account.purge:' || u.id, coalesce(d.purge_at, now())
  FROM users u LEFT JOIN deletion_list d ON d.user_id = u.id
  WHERE u.deleted_at IS NOT NULL AND u.email <> 'silindi-' || u.id || '@kazuist.invalid'
  ON CONFLICT DO NOTHING
  RETURNING 1
) INSERT INTO reapplied SELECT 'queued', count(*) FROM x;
SELECT string_agg(format('"%s":%s', step, n), ',' ORDER BY step) FROM reapplied;
COMMIT;
