-- Prints the next deletion list: what the live database knows, plus earlier rows it no longer knows (the purge deletes
-- the users row and the finished job is pruned after 14 days) or shows as active (lib.sh, export_deletions). Left out:
-- purges older than :keep_days, which no backup can bring back any more; accounts whose owner opened them again after
-- the request (apps/web/src/server/auth/restore.ts writes the audit row).
WITH live AS (
  -- Requested and not purged yet; or purged with a row kept for legal retention (tombstone e-mail, account/purge.ts).
  SELECT u.id AS user_id, u.deleted_at AS requested_at, coalesce(j.run_after, u.updated_at) AS purge_at,
         u.email <> 'silindi-' || u.id || '@kazuist.invalid' AS waiting
  FROM users u
  LEFT JOIN jobs j ON j.type = 'account.purge' AND j.dedupe_key = 'account.purge:' || u.id
                  AND j.status IN ('queued', 'running')
  WHERE u.deleted_at IS NOT NULL
  UNION ALL
  -- Purged: only the finished job is left.
  SELECT (j.payload ->> 'userId')::uuid, min(j.created_at), max(j.updated_at), false
  FROM jobs j
  WHERE j.type = 'account.purge' AND j.status = 'done'
    AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = (j.payload ->> 'userId')::uuid)
  GROUP BY 1
), merged AS (
  SELECT * FROM live
  UNION ALL
  SELECT d.user_id, d.requested_at, d.purge_at, false
  FROM deletion_list d
  WHERE NOT EXISTS (SELECT 1 FROM live l WHERE l.user_id = d.user_id)
    AND NOT EXISTS (
      SELECT 1 FROM audit_log a
      WHERE a.subject_type = 'user' AND a.subject_id = d.user_id::text
        AND a.action = 'user.deletion_cancelled' AND a.created_at > d.requested_at
    )
)
SELECT user_id, requested_at, purge_at
FROM merged
WHERE waiting OR purge_at > now() - make_interval(days => :keep_days)
ORDER BY user_id;
