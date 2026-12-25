#!/usr/bin/env bash
# Puts a backup into the production database (docs/runbook/yedek.md, "Felaket kurtarma"; geri-alma.md). Destructive: the
# current database is dropped. Only with Tarık's approval.
#
#   KAZUIST_RESTORE_CONFIRM=kazuist restore.sh [postgres-snapshot-id]     default: the latest postgres snapshot
#
# 1. Stops web, worker-node and worker-py; nobody can sign in and no job runs until step 5 is done.
# 2. Takes the newest deletion list from the repository and adds what the current database knows, when it still has data
#    (rollback).
# 3. Downloads the snapshot (restic --verify) and checks its SHA256SUMS. Nothing has been changed up to here.
# 4. Drops and recreates the database, pg_restore in a single transaction, ANALYZE (a dump carries no statistics).
# 5. Marks the accounts deleted since that backup as deleted again and queues their purge.
#
# The applications stay stopped: start them in Coolify (Restart or Redeploy). When a step after 3 fails, the marker
# "restore-pending" blocks the backup jobs until the script has run through; run it again.
# KAZUIST_RESTORE_WITHOUT_LIST=1 goes on when neither the database nor the repository has a deletion list.

JOB=restore
# shellcheck source=infra/backup/lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

[ "$(id -u)" = "0" ] || die "run as root"
check_config
[ "${KAZUIST_RESTORE_CONFIRM:-}" = "$PG_DB" ] || die "set KAZUIST_RESTORE_CONFIRM to the database name"
snapshot="${1:-latest}"
tmp="$(mktemp -d "${KAZUIST_RESTORE_TMP:-/var/tmp}/kazuist-restore.XXXXXX")"
trap 'rc=$?; rm -rf "$tmp"; exit "$rc"' EXIT
trap 'log "error" "\"line\":${LINENO}"' ERR
t0=$(date +%s)
take_lock 1200
pg="$(find_container "$PG_LABEL")"
pending="$WORK_DIR/restore-pending"
list="$WORK_DIR/deletions.tsv"

for s in web worker-node worker-py; do
  ids="$(docker ps -q --filter "label=kazuist.service=$s")"
  if [ -n "$ids" ]; then
    # shellcheck disable=SC2086
    docker stop $ids >/dev/null
  fi
done
log "applications stopped"

has_users="$(docker exec "$pg" psql -X -U "$PG_USER" -d postgres -tAq -c "SELECT count(*) FROM pg_database WHERE datname = '$PG_DB'")"
if [ "$has_users" = "1" ]; then
  has_users="$(docker exec "$pg" psql -X -U "$PG_USER" -d "$PG_DB" -tAq -c "SELECT to_regclass('public.users') IS NOT NULL")"
fi
fetch_deletions || [ "${KAZUIST_RESTORE_WITHOUT_LIST:-0}" = "1" ] || die "no deletion list; deleted accounts would come back"
[ -f "$list" ] || : >"$list"
if [ "$has_users" = "t" ] && [ ! -e "$pending" ]; then export_deletions "$pg"; fi
log "deletion list ready" "\"accounts\":$(wc -l <"$list" | tr -d ' ')"

RESTIC_MOUNTS=(-v "$tmp:/restore")
restic_run restore "$snapshot" --host "$RESTIC_HOST" --tag postgres --target /restore --verify >/dev/null
dump_dir="$tmp/backup/postgres"
(cd "$dump_dir" && sha256sum -c --quiet SHA256SUMS) || die "dump checksum mismatch"
t_fetch=$(date +%s)
log "dump downloaded and verified"

: >"$pending"
docker exec "$pg" psql -X -q -U "$PG_USER" -d postgres -v ON_ERROR_STOP=1 \
  -c "DROP DATABASE IF EXISTS \"$PG_DB\" WITH (FORCE)" -c "CREATE DATABASE \"$PG_DB\" OWNER \"$PG_USER\""
docker exec -i "$pg" pg_restore -U "$PG_USER" -d "$PG_DB" --no-owner --exit-on-error --single-transaction \
  <"$dump_dir/kazuist.dump"
docker exec "$pg" psql -X -q -U "$PG_USER" -d "$PG_DB" -v ON_ERROR_STOP=1 -c ANALYZE
log "database restored" "\"fetch_seconds\":$((t_fetch - t0)),\"restore_seconds\":$(($(date +%s) - t_fetch))"

counts="$(deletion_sql "$pg" "$PG_DB" "$list" reapply)"
[ "$(listed_active "$pg" "$PG_DB")" = "0" ] || die "a deleted account is still active"
echo 0 >"$WORK_DIR/deletions-active"
rm -f "$pending"
log "deletions applied again" "$counts"
log "done" "\"total_seconds\":$(($(date +%s) - t0))"
