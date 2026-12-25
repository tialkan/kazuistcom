-- Deletion list (docs/runbook/yedek.md, "Silinen hesaplar"): the accounts whose deletion was requested, kept outside the
-- database so that a restore cannot bring them back. One tab separated row per account: id, time of the request,
-- time of the purge (planned or done). No name, no e-mail. infra/backup/lib.sh sends this file, the rows and one of
-- deletions-export.sql or deletions-reapply.sql through one psql session.
SET timezone = 'UTC';
CREATE TEMP TABLE deletion_list (
  user_id uuid PRIMARY KEY,
  requested_at timestamptz NOT NULL,
  purge_at timestamptz NOT NULL
);
COPY deletion_list FROM stdin;
