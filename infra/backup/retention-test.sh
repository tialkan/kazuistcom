#!/usr/bin/env bash
# Proves the retention promise (docs/runbook/yedek.md, "Saklama") with the functions the backup uses, on a throwaway
# local restic repository. No database, no network. CI runs it on every pull request.
#
#   retention-test.sh
#
# 1. Fills 45 days of snapshots with restic --time (daily, four on the last day) and one abandoned tag, then expires.
# 2. Lets the clock run 20 more days without a new backup of the abandoned tag; after every day no snapshot is older
#    than KEEP_DAYS and at least 7 daily copies are left.
# 3. A 6 MB random file that is only in an expired snapshot is really gone from the repository after prune.
# 4. With only one old database snapshot left, the script keeps it, removes the rest and fails loudly; the deletion list
#    then keeps its rows as long as that copy exists.
# 5. A provider that keeps deleted files too long, or an unknown period, is refused.

JOB=retention-test
# shellcheck source=infra/backup/lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

command -v python3 >/dev/null || die "python3 missing"
tmp="$(mktemp -d "${KAZUIST_RETENTION_TMP:-/var/tmp}/kazuist-retention.XXXXXX")"
trap 'rc=$?; rm -rf "$tmp"; exit "$rc"' EXIT
trap 'log "error" "\"line\":${LINENO}"' ERR
WORK_DIR="$tmp/work"
RESTIC_CACHE_DIR="$tmp/cache"
RESTIC_SSH_DIR="$tmp/no-ssh"
export RESTIC_REPOSITORY="$tmp/repo" RESTIC_PASSWORD_FILE="$tmp/password"
head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n' >"$RESTIC_PASSWORD_FILE"
mkdir -p "$WORK_DIR" "$tmp/data"
KEEP_DAYS=21
PROVIDER_DAYS=7
check_retention

at() { python3 -c 'import datetime,sys; print(datetime.datetime.fromtimestamp(int(sys.argv[1]), datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S"))' "$1"; }
# snap <epoch> <tag>: one snapshot with its own small content, dated in the past. The container clock is UTC.
snap() {
  printf '%s %s\n' "$1" "$2" >"$tmp/data/file"
  RESTIC_MOUNTS=(-v "$tmp/data:/backup/$2:ro" -e TZ=UTC)
  restic_run backup --host "$RESTIC_HOST" --tag "$2" --time "$(at "$1")" --no-scan "/backup/$2" >/dev/null
}
# ages <now>: age in days of every snapshot, oldest first.
ages() {
  RESTIC_MOUNTS=()
  restic_run snapshots --host "$RESTIC_HOST" --json | python3 -c '
import datetime, json, re, sys
now = int(sys.argv[1])
t = [datetime.datetime.fromisoformat(re.sub(r"\.\d+", "", s["time"]).replace("Z", "+00:00")).timestamp() for s in json.load(sys.stdin) or []]
print(" ".join("%.2f" % ((now - x) / 86400) for x in sorted(t)))' "$1"
}
oldest_ok() { python3 -c 'import sys; a = [float(x) for x in sys.argv[2:]]; sys.exit(0 if a and a[0] <= float(sys.argv[1]) else 1)' "$KEEP_DAYS" "$@"; }

restic_run init >/dev/null
day=86400
now=$(date +%s)

# 1. History: 45 days, the first one holds the secret, one tag stops 5 days ago.
head -c 6000000 /dev/urandom >"$tmp/data/deleted-person"
snap $((now - 45 * day)) postgres
rm "$tmp/data/deleted-person"
size_before=$(du -sk "$RESTIC_REPOSITORY" | cut -f1)
d=44
while [ "$d" -ge 1 ]; do
  snap $((now - d * day)) postgres
  d=$((d - 1))
done
for h in 18 12 6 0; do snap $((now - h * 3600)) postgres; done
snap $((now - 5 * day)) raw-store
log "history written" "\"ages\":\"$(ages "$now")\""

KAZUIST_BACKUP_NOW=$now expire_snapshots
left="$(ages "$now")"
log "after expire" "\"ages\":\"$left\""
# shellcheck disable=SC2086
oldest_ok $left || die "a snapshot is older than ${KEEP_DAYS} days"

# 3. The content of the expired snapshot leaves the repository only with prune.
size_forgotten=$(du -sk "$RESTIC_REPOSITORY" | cut -f1)
[ "$size_forgotten" -ge "$size_before" ] || die "test is void: data left before prune"
prune_repository
size_after=$(du -sk "$RESTIC_REPOSITORY" | cut -f1)
[ "$size_after" -lt 2000 ] || die "expired data is still in the repository"
RESTIC_MOUNTS=()
restic_run check --read-data >/dev/null
log "expired data gone" "\"kb_before\":${size_forgotten},\"kb_after\":${size_after}"

# 2. The clock runs on; the abandoned tag has to go as well.
d=1
while [ "$d" -le 20 ]; do
  t=$((now + d * day))
  snap "$t" postgres
  KAZUIST_BACKUP_NOW=$t expire_snapshots 2>/dev/null
  left="$(ages "$t")"
  # shellcheck disable=SC2086
  oldest_ok $left || die "day ${d}: a snapshot is older than ${KEEP_DAYS} days"
  [ "$(wc -w <<<"$left")" -ge 7 ] || die "day ${d}: fewer than 7 copies"
  d=$((d + 1))
done
if restic_run snapshots --host "$RESTIC_HOST" --tag raw-store --json | grep -q '"id"'; then
  die "the abandoned tag is still there"
fi
log "20 more days ok" "\"ages\":\"$left\""

# 4. Backups stop: the last copy stays and the job fails.
t=$((now + 60 * day))
[ "$(KAZUIST_BACKUP_NOW=$((now + 20 * day)) list_keep_days)" = "$((KEEP_DAYS + SLACK_DAYS))" ] || die "list period with working backups"
KAZUIST_BACKUP_NOW=$t expire_snapshots
prune_repository
if (KAZUIST_BACKUP_NOW=$t check_oldest) 2>/dev/null; then die "an outdated last copy was accepted"; fi
[ "$(KAZUIST_BACKUP_NOW=$t list_keep_days)" = "$((40 + SLACK_DAYS))" ] || die "the deletion list forgets before the last copy"
[ "$(ages "$t" | wc -w | tr -d ' ')" = "1" ] || die "the last database copy was not kept alone"

# 5. The provider's own copies count.
for bad in 8 '' yok; do
  if (PROVIDER_DAYS=$bad && check_retention) 2>/dev/null; then die "provider period '${bad}' was accepted"; fi
done
log "done"
