#!/usr/bin/env bash
# Off-server encrypted backup of the Kazuist production server (docs/runbook/yedek.md).
#
#   backup.sh          PostgreSQL dump + deletion list (+ raw store with KAZUIST_BACKUP_RAW_STORE=1, + Coolify
#                      configuration when present) to the restic repository, then retention: the last 4 runs, 7 daily,
#                      3 weekly, nothing older than KAZUIST_BACKUP_KEEP_DAYS (21); a prune once a day and a 5% data
#                      check on Sundays.
#   backup.sh init     creates the restic repository once (the password file must exist first).
#   backup.sh deletions
#                      refreshes the deletion list (docs/runbook/yedek.md, "Silinen hesaplar") and uploads it when it
#                      changed. Runs every 15 minutes, so a deletion request is not lost with the server.
#   backup.sh reopened <account id>
#                      takes an account off the deletion list after support has reopened it.
#   backup.sh expire   retention and prune only. Runs daily on its own timer, so that old backups go even while the
#                      backup itself is failing; the last database backup always stays.
#   backup.sh snapshots
#                      lists snapshots.
#
# restic encrypts on the client (AES-256 in counter mode with Poly1305-AES, restic design document); the repository
# host never sees plain data. The dump is checked with pg_restore --list before it is uploaded and deleted from the
# server afterwards. Exit code 0 only when every step succeeded; the heartbeat goes to KAZUIST_BACKUP_PING_OK_URL on
# success and KAZUIST_BACKUP_PING_FAIL_URL on failure.

JOB=backup
# shellcheck source=infra/backup/lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

dump_dir=""
finish() {
  local rc=$?
  [ -z "$dump_dir" ] || rm -rf "$dump_dir"
  if [ "$rc" -ne 0 ] && [ "${MODE:-run}" != "snapshots" ] && [ "${MODE:-run}" != "init" ]; then
    ping_url "${KAZUIST_BACKUP_PING_FAIL_URL:-}"
  fi
  exit "$rc"
}
trap finish EXIT
trap 'log "error" "\"line\":${LINENO}"' ERR

MODE="${1:-run}"
check_config

case "$MODE" in
  init)
    restic_run init
    exit 0
    ;;
  snapshots)
    restic_run snapshots --host "$RESTIC_HOST"
    exit 0
    ;;
  deletions)
    check_retention
    # A running backup or prune can take a while; the list waits for it instead of failing.
    take_lock 1200
    pg="$(find_container "$PG_LABEL")"
    export_deletions "$pg"
    if [ "$(sha256sum <"$WORK_DIR/deletions.tsv" | cut -d' ' -f1)" != "$(cat "$WORK_DIR/deletions-uploaded" 2>/dev/null)" ]; then
      fetch_deletions || true
      export_deletions "$pg"
      upload_deletions
    fi
    date -u +%Y-%m-%dT%H:%M:%SZ >"$WORK_DIR/last-deletions"
    exit 0
    ;;
  reopened)
    [[ "${2:-}" =~ ^[0-9a-f-]{36}$ ]] || die "account id missing"
    take_lock 1200
    fetch_deletions || die "no deletion list"
    awk -F '\t' -v id="$2" '$1 != id' "$WORK_DIR/deletions.tsv" >"$WORK_DIR/deletions.tsv.new"
    mv "$WORK_DIR/deletions.tsv.new" "$WORK_DIR/deletions.tsv"
    upload_deletions
    exit 0
    ;;
  expire)
    check_retention
    take_lock 1200
    [ ! -e "$WORK_DIR/restore-pending" ] || die "a restore is not finished (restore.sh)"
    expire_snapshots
    prune_repository
    check_oldest
    exit 0
    ;;
  run) ;;
  *) die "unknown command" ;;
esac

check_retention
take_lock 1200
[ ! -e "$WORK_DIR/restore-pending" ] || die "a restore is not finished (restore.sh)"

started=$(date +%s)
log "start"
restic_run cat config >/dev/null || die "restic repository not reachable or not initialised (backup.sh init)"
# Removes only stale locks (older than 30 minutes): a run that was killed must not block the next prune for ever.
restic_run unlock >/dev/null

# 1. PostgreSQL: logical dump in custom format, uncompressed so that restic can deduplicate between runs (restic
#    compresses itself). pg_dump runs inside the postgres container over the local socket.
pg="$(find_container "$PG_LABEL")"
dump_dir="$WORK_DIR/postgres"
rm -rf "$dump_dir"
mkdir -p "$dump_dir"
docker exec -u postgres "$pg" pg_dump -U "$PG_USER" -d "$PG_DB" --format=custom --compress=0 >"$dump_dir/kazuist.dump"
docker exec -u postgres "$pg" pg_dumpall -U "$PG_USER" --globals-only --no-role-passwords >"$dump_dir/globals.sql"
docker exec -i "$pg" pg_restore --list <"$dump_dir/kazuist.dump" >"$dump_dir/toc.txt"
tables=$(grep -c ' TABLE DATA ' "$dump_dir/toc.txt" || true)
[ "$tables" -gt 0 ] || die "dump has no table data"
docker exec "$pg" postgres --version >"$dump_dir/server-version.txt"
(cd "$dump_dir" && sha256sum kazuist.dump globals.sql >SHA256SUMS)
dump_bytes=$(stat -c %s "$dump_dir/kazuist.dump")
log "dump ok" "\"tables\":${tables},\"bytes\":${dump_bytes}"

RESTIC_MOUNTS=(-v "$dump_dir:/backup/postgres:ro")
restic_run backup --host "$RESTIC_HOST" --tag postgres --no-scan /backup/postgres
log "postgres uploaded"

# 2. Deletion list, after the dump: it is never older than the database it will be applied to.
fetch_deletions || true
export_deletions "$pg"
upload_deletions
date -u +%Y-%m-%dT%H:%M:%SZ >"$WORK_DIR/last-deletions"

# 3. Raw store (worker-py ingestion archive). Off in the launch stack, which has no worker-py; files that would be left
#    out silently stop the run. An empty folder is valid before the first ingestion.
raw_files=0
[ ! -d "$RAW_DIR" ] || raw_files=$(find "$RAW_DIR" -type f | wc -l | tr -d ' ')
if [ "$RAW_STORE" = "1" ]; then
  [ -d "$RAW_DIR" ] || die "raw store folder missing"
  RESTIC_MOUNTS=(-v "$RAW_DIR:/backup/raw-store:ro")
  restic_run backup --host "$RESTIC_HOST" --tag raw-store --no-scan /backup/raw-store
  log "raw store uploaded" "\"files\":${raw_files}"
elif [ "$raw_files" -gt 0 ]; then
  die "raw store has files but KAZUIST_BACKUP_RAW_STORE is not 1"
fi

# 4. Coolify configuration: its .env holds APP_KEY, without which Coolify's own database backups cannot be
#    decrypted. Optional so that the script also runs where Coolify is absent (CI).
if [ -f /data/coolify/source/.env ] && [ "${KAZUIST_BACKUP_COOLIFY:-1}" = "1" ]; then
  RESTIC_MOUNTS=(-v /data/coolify/source/.env:/backup/coolify/source.env:ro)
  if [ -d /data/coolify/backups ]; then
    RESTIC_MOUNTS+=(-v /data/coolify/backups:/backup/coolify/backups:ro)
  fi
  restic_run backup --host "$RESTIC_HOST" --tag coolify --no-scan /backup/coolify
  log "coolify configuration uploaded"
fi

# 5. Retention. Prune once a day (20 hours, so that the 6 hour timer never slips to the second day), a partial data read
#    on Sundays with it.
expire_snapshots
last_prune=$(cat "$WORK_DIR/last-prune" 2>/dev/null || echo 0)
if [ $((started - last_prune)) -ge 72000 ] || [ "${KAZUIST_BACKUP_FORCE_PRUNE:-0}" = "1" ]; then
  prune_repository
  if [ "$(date +%u)" = "7" ] || [ "${KAZUIST_BACKUP_FORCE_PRUNE:-0}" = "1" ]; then
    restic_run check --read-data-subset=5% >/dev/null
    log "data check ok"
  fi
fi

date -u +%Y-%m-%dT%H:%M:%SZ >"$WORK_DIR/last-success"
log "done" "\"seconds\":$(($(date +%s) - started))"
ping_url "${KAZUIST_BACKUP_PING_OK_URL:-}"
