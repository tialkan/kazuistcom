# shellcheck shell=bash
# Shared helpers for infra/backup/*.sh. Sourced, not executed.
#
# Configuration comes from the environment, optionally loaded from KAZUIST_BACKUP_ENV (default
# /etc/kazuist/backup.env, root owned, mode 600). Names are listed in infra/backup/backup.env.example; values never
# enter the repository, the command line or the logs. restic runs from its pinned official image, so the server
# needs only Docker (which Coolify installs).

set -Eeuo pipefail
umask 077

KAZUIST_BACKUP_ENV="${KAZUIST_BACKUP_ENV:-/etc/kazuist/backup.env}"
if [ -f "$KAZUIST_BACKUP_ENV" ]; then
  set -a
  # shellcheck disable=SC1090
  . "$KAZUIST_BACKUP_ENV"
  set +a
fi

# restic 0.19.1 (BSD-2-Clause), official image, amd64 and arm64 index digest read from Docker Hub on 2026-11-15.
RESTIC_IMAGE="${KAZUIST_RESTIC_IMAGE:-restic/restic:0.19.1@sha256:136600b6ff6843d61d355f7f71f460a166429f35de6fd11b568fece3c9a4d510}"
# Snapshots are grouped under one host name, so a rebuilt server continues the same retention chain.
RESTIC_HOST="${KAZUIST_RESTIC_HOST:-kazuist}"
RESTIC_CACHE_DIR="${KAZUIST_RESTIC_CACHE_DIR:-/var/cache/kazuist-restic}"
# Optional SSH config, key and known_hosts for an SFTP repository.
RESTIC_SSH_DIR="${KAZUIST_RESTIC_SSH_DIR:-/etc/kazuist/ssh}"
PG_LABEL="${KAZUIST_PG_LABEL:-kazuist.service=postgres}"
PG_USER="${KAZUIST_PG_USER:-kazuist}"
PG_DB="${KAZUIST_PG_DB:-kazuist}"
RAW_DIR="${KAZUIST_RAW_STORE_DIR:-/srv/kazuist/raw-store}"
# 1 when worker-py runs (infra/docker-compose.prod.yml); 0 for the launch stack.
RAW_STORE="${KAZUIST_BACKUP_RAW_STORE:-1}"
WORK_DIR="${KAZUIST_BACKUP_WORK_DIR:-/var/lib/kazuist-backup}"
SQL_DIR="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/sql"

# Retention promise (content/hukuki/tr/gizlilik.md): deleted data leaves every backup within 30 days. A snapshot lives
# KEEP_DAYS; SLACK_DAYS covers the wait for the next run (6 hours) and the daily prune (at most a day later); the
# provider's own copies (storage snapshots, bucket versioning, trash) add PROVIDER_DAYS. check_retention refuses a
# configuration whose sum is over 30.
PROMISE_DAYS=30
SLACK_DAYS=2
KEEP_DAYS="${KAZUIST_BACKUP_KEEP_DAYS:-21}"
PROVIDER_DAYS="${KAZUIST_BACKUP_PROVIDER_DAYS:-}"

log() {
  # One JSON line per event; messages are fixed strings and counts, never data or secrets.
  printf '{"at":"%s","job":"%s","msg":"%s"%s}\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "${JOB:-backup}" "$1" "${2:+,$2}" >&2
}

die() {
  log "failed" "\"reason\":\"$1\""
  exit 1
}

require_env() {
  local name
  for name in "$@"; do
    [ -n "${!name:-}" ] || die "missing ${name}"
  done
}

check_config() {
  require_env RESTIC_REPOSITORY RESTIC_PASSWORD_FILE
  [ -r "$RESTIC_PASSWORD_FILE" ] || die "RESTIC_PASSWORD_FILE not readable"
  command -v docker >/dev/null || die "docker missing"
}

check_retention() {
  case "$KEEP_DAYS" in '' | *[!0-9]*) die "KAZUIST_BACKUP_KEEP_DAYS is not a number" ;; esac
  # No default: someone has to look up how long the provider keeps deleted files.
  case "$PROVIDER_DAYS" in '' | *[!0-9]*) die "KAZUIST_BACKUP_PROVIDER_DAYS missing or not a number" ;; esac
  [ $((KEEP_DAYS + SLACK_DAYS + PROVIDER_DAYS)) -le "$PROMISE_DAYS" ] ||
    die "retention over ${PROMISE_DAYS} days: keep ${KEEP_DAYS} + slack ${SLACK_DAYS} + provider ${PROVIDER_DAYS}"
}

# restic <args...>: runs restic in a throwaway container. Extra docker flags (mounts) go in RESTIC_MOUNTS (array).
# Secrets are passed by name (-e NAME) so their values never appear in the process list.
restic_run() {
  local -a args=(run --rm -i --network "${KAZUIST_RESTIC_NETWORK:-bridge}")
  args+=(--memory "${KAZUIST_RESTIC_MEM:-1g}" --memory-swap "${KAZUIST_RESTIC_MEM:-1g}")
  args+=(-e RESTIC_REPOSITORY -e RESTIC_PASSWORD_FILE=/run/kazuist/restic-password -e RESTIC_COMPRESSION=auto)
  args+=(-e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -e AWS_DEFAULT_REGION)
  args+=(-v "$RESTIC_PASSWORD_FILE:/run/kazuist/restic-password:ro")
  mkdir -p "$RESTIC_CACHE_DIR"
  args+=(-v "$RESTIC_CACHE_DIR:/root/.cache/restic")
  if [ -d "$RESTIC_SSH_DIR" ]; then
    args+=(-v "$RESTIC_SSH_DIR:/root/.ssh:ro")
  fi
  # A local repository path (tests, or a mounted disk) is mounted at the same path.
  case "$RESTIC_REPOSITORY" in
    /*) mkdir -p "$RESTIC_REPOSITORY" && args+=(-v "$RESTIC_REPOSITORY:$RESTIC_REPOSITORY") ;;
  esac
  if [ "${RESTIC_MOUNTS+set}" = set ]; then
    args+=("${RESTIC_MOUNTS[@]}")
  fi
  docker "${args[@]}" "$RESTIC_IMAGE" "$@"
}

# Prints the id of the single running container with the given label; fails on zero or several.
find_container() {
  local label="$1" ids n
  ids="$(docker ps -q --filter "label=${label}" --filter status=running)"
  n="$(printf '%s' "$ids" | grep -c . || true)"
  [ "$n" = "1" ] || die "expected one running container with label ${label}, found ${n}"
  printf '%s' "$ids"
}

ping_url() {
  # Heartbeat to the external monitor (docs/runbook/izleme.md). Failure to ping never hides the job result.
  local url="${1:-}"
  [ -n "$url" ] || return 0
  curl -fsS -m 10 --retry 3 -o /dev/null "$url" || log "ping failed"
}

# take_lock [seconds]: one job at a time over backup, deletion list and restore; waits up to the given seconds.
take_lock() {
  mkdir -p "$WORK_DIR"
  exec 9>"$WORK_DIR/.lock"
  flock -w "${1:-0}" 9 || die "another backup or restore is running"
}

# old_snapshots <now-epoch> <days>: reads `restic snapshots --json` and prints one line per snapshot to remove ("rm
# <id>") and the oldest time that stays ("oldest <epoch>"). The newest database snapshot always stays: when backups
# have been failing for weeks, the last copy is not thrown away by a timer.
old_snapshots() {
  python3 -c '
import datetime, json, re, sys
now, days = int(sys.argv[1]), int(sys.argv[2])
def epoch(s):
    t = re.sub(r"\.\d+", "", s["time"]).replace("Z", "+00:00")
    return int(datetime.datetime.fromisoformat(t).timestamp())
snaps = sorted(json.load(sys.stdin) or [], key=epoch)
last_db = [s["id"] for s in snaps if "postgres" in (s.get("tags") or [])][-1:]
stay = []
for s in snaps:
    if epoch(s) <= now - days * 86400 and s["id"] not in last_db:
        print("rm", s["id"])
    else:
        stay.append(epoch(s))
if stay:
    print("oldest", stay[0])
' "$1" "$2"
}

# Applies the retention rules and writes the age of the oldest snapshot for disk-check.sh. restic counts --keep-*
# within a tag and relative to its newest snapshot, so on its own it would keep the last copy of a tag that is no
# longer backed up for ever; the second step removes everything past KEEP_DAYS by the clock.
# KAZUIST_BACKUP_NOW (epoch seconds) is for infra/backup/retention-test.sh.
expire_snapshots() {
  local now plan oldest
  local -a ids=()
  now="${KAZUIST_BACKUP_NOW:-$(date +%s)}"
  RESTIC_MOUNTS=()
  restic_run forget --host "$RESTIC_HOST" --group-by host,tags --tag postgres --tag raw-store --tag coolify \
    --keep-last 4 --keep-daily 7 --keep-weekly 3 >/dev/null
  restic_run forget --host "$RESTIC_HOST" --group-by host,tags --tag deletions --keep-last 2 >/dev/null
  plan="$(restic_run snapshots --host "$RESTIC_HOST" --json | old_snapshots "$now" "$KEEP_DAYS")"
  while read -r what value; do
    case "$what" in rm) ids+=("$value") ;; oldest) oldest="$value" ;; esac
  done <<<"$plan"
  if [ "${#ids[@]}" -gt 0 ]; then restic_run forget "${ids[@]}" >/dev/null; fi
  [ -n "${oldest:-}" ] || die "no snapshot left"
  mkdir -p "$WORK_DIR"
  printf '%s\n' "$oldest" >"$WORK_DIR/oldest-snapshot"
  log "retention ok" "\"expired\":${#ids[@]},\"oldest_days\":$(((now - oldest) / 86400))"
}

# oldest_age_days: age of the oldest snapshot after the last expire_snapshots, 0 when unknown.
oldest_age_days() {
  local oldest
  oldest="$(cat "$WORK_DIR/oldest-snapshot" 2>/dev/null || echo 0)"
  if [ "$oldest" = "0" ]; then echo 0; else echo $(((${KAZUIST_BACKUP_NOW:-$(date +%s)} - oldest) / 86400)); fi
}

# Separate from expire_snapshots and after prune_repository, so that the expired data is gone before the job fails.
check_oldest() {
  [ "$(oldest_age_days)" -le "$((KEEP_DAYS + 1))" ] ||
    die "the only database backup is older than ${KEEP_DAYS} days: fix the backup"
}

# How long a purged account stays on the deletion list: as long as a backup can bring it back. That is longer than usual
# when backups have been failing and an old last copy is still kept.
list_keep_days() {
  local age
  age="$(oldest_age_days)"
  echo $(((age > KEEP_DAYS ? age : KEEP_DAYS) + SLACK_DAYS))
}

# forget only drops the reference; the data goes with prune. --max-unused 0 because the default leaves up to 5% unused
# data, which is exactly the deleted data.
prune_repository() {
  RESTIC_MOUNTS=()
  restic_run prune --max-unused 0 >/dev/null
  date +%s >"$WORK_DIR/last-prune"
  log "prune ok"
}

# deletion_sql <container> <database> <list> <export|reapply>: one psql session, rows through COPY.
deletion_sql() {
  { cat "$SQL_DIR/deletions-load.sql" "$3" && printf '\\.\n' && cat "$SQL_DIR/deletions-$4.sql"; } |
    docker exec -i "$1" psql -X -q -At -F "$(printf '\t')" -U "$PG_USER" -d "$2" -v ON_ERROR_STOP=1 \
      -v keep_days="$(list_keep_days)" -f -
}

# Adds the newest list of the repository to the local one (per account the later request wins). A new server has no
# local list, and a server that was rolled back to a machine snapshot has an old one; neither may replace the newer list.
# Returns 1 when there is no list anywhere (first run); an unreachable repository stops the script.
fetch_deletions() {
  local list="$WORK_DIR/deletions.tsv" found
  mkdir -p "$WORK_DIR"
  RESTIC_MOUNTS=()
  found="$(restic_run snapshots --host "$RESTIC_HOST" --tag deletions --json)" || die "deletion list not readable"
  case "$found" in *'"id"'*) ;; *) [ -f "$list" ] && return 0 || return 1 ;; esac
  restic_run dump --host "$RESTIC_HOST" --tag deletions latest /backup/deletions/deletions.tsv >"$list.repo" ||
    die "deletion list not readable"
  [ ! -f "$list" ] || cat "$list" >>"$list.repo"
  LC_ALL=C sort -t "$(printf '\t')" -k1,1 -k2,2r -k3,3r "$list.repo" | awk -F '\t' '!seen[$1]++' >"$list.new"
  mv "$list.new" "$list"
  rm -f "$list.repo"
}

# listed_active <container> <database>: how many accounts on the list are active in that database.
listed_active() {
  cut -f1 "$WORK_DIR/deletions.tsv" |
    docker exec -i "$1" psql -X -U "$PG_USER" -d "$2" -v ON_ERROR_STOP=1 -tAq \
      -c "CREATE TEMP TABLE l (id uuid)" -c "COPY l FROM stdin" \
      -c "SELECT count(*) FROM users u JOIN l ON l.id = u.id WHERE u.deleted_at IS NULL"
}

# export_deletions <container>: refreshes the local list from the live database. An account that is on the list and
# active stays on the list and raises an alert (disk-check.sh): either the database is older than the list, then
# restore.sh, or support reopened the account by hand, then backup.sh reopened <id>. An account its owner opened again
# on /giris leaves the list by itself.
export_deletions() {
  local list="$WORK_DIR/deletions.tsv" active
  # Between a restore and its reapply step the database shows deleted accounts as active.
  [ ! -e "$WORK_DIR/restore-pending" ] || die "a restore is not finished (restore.sh)"
  [ -f "$list" ] || : >"$list"
  deletion_sql "$1" "$PG_DB" "$list" export >"$list.new"
  mv "$list.new" "$list"
  active="$(listed_active "$1" "$PG_DB")"
  printf '%s\n' "$active" >"$WORK_DIR/deletions-active"
  [ "$active" = "0" ] || log "accounts on the deletion list are active" "\"accounts\":${active}"
}

upload_deletions() {
  local dir="$WORK_DIR/deletions-upload"
  rm -rf "$dir" && mkdir -p "$dir"
  cp "$WORK_DIR/deletions.tsv" "$dir/deletions.tsv"
  RESTIC_MOUNTS=(-v "$dir:/backup/deletions:ro")
  restic_run backup --host "$RESTIC_HOST" --tag deletions --no-scan /backup/deletions >/dev/null
  rm -rf "$dir"
  sha256sum <"$WORK_DIR/deletions.tsv" | cut -d' ' -f1 >"$WORK_DIR/deletions-uploaded"
  log "deletion list uploaded" "\"accounts\":$(wc -l <"$WORK_DIR/deletions.tsv" | tr -d ' ')"
}
