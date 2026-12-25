#!/usr/bin/env bash
# Disk, inode and backup age heartbeat (docs/runbook/izleme.md). Runs every 5 minutes from a systemd timer.
#
# OK when the root file system is below KAZUIST_DISK_LIMIT_PCT (default 80) for both space and inodes and the last
# successful backup (infra/backup/backup.sh writes last-success) is younger than KAZUIST_BACKUP_MAX_AGE_HOURS
# (default 8: the timer runs every 6 hours), the deletion list was confirmed within 2 hours (every 15 minutes) and the
# oldest snapshot is at most one day past the retention limit (docs/runbook/yedek.md, "Saklama"). Sends KAZUIST_DISK_PING_OK_URL or KAZUIST_DISK_PING_FAIL_URL; the
# external monitor alerts on a fail ping and on missing pings, so a dead server is noticed too. Prints one JSON line.

JOB=disk-check
# shellcheck source=infra/backup/lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

limit="${KAZUIST_DISK_LIMIT_PCT:-80}"
max_age_h="${KAZUIST_BACKUP_MAX_AGE_HOURS:-8}"
read -r space inodes < <(df --output=pcent,ipcent / | tail -1 | tr -d '%')

now=$(date +%s)
# hours_since <file>: hours since the time in the file, -1 when it is missing.
hours_since() {
  if [ -f "$1" ]; then echo $(((now - $(date -u -d "$(cat "$1")" +%s)) / 3600)); else echo -1; fi
}
backup_age_h=$(hours_since "$WORK_DIR/last-success")
deletions_age_h=$(hours_since "$WORK_DIR/last-deletions")
oldest_days=-1
if [ -f "$WORK_DIR/oldest-snapshot" ]; then oldest_days=$(((now - $(cat "$WORK_DIR/oldest-snapshot")) / 86400)); fi

problems=""
[ "$space" -lt "$limit" ] || problems="${problems}disk "
[ "$inodes" -lt "$limit" ] || problems="${problems}inode "
if [ "$backup_age_h" -lt 0 ] || [ "$backup_age_h" -ge "$max_age_h" ]; then problems="${problems}backup-age "; fi
if [ "$deletions_age_h" -lt 0 ] || [ "$deletions_age_h" -ge 2 ]; then problems="${problems}deletion-list "; fi
# A deleted account is active: the database is older than the list, or support reopened it (docs/runbook/yedek.md).
if [ "$(cat "$WORK_DIR/deletions-active" 2>/dev/null || echo 0)" != "0" ]; then problems="${problems}deleted-account-active "; fi
if [ "$oldest_days" -lt 0 ] || [ "$oldest_days" -gt $((KEEP_DAYS + 1)) ]; then problems="${problems}retention "; fi

fields="\"disk_pct\":${space},\"inode_pct\":${inodes},\"backup_age_hours\":${backup_age_h}"
fields="${fields},\"deletions_age_hours\":${deletions_age_h},\"oldest_snapshot_days\":${oldest_days}"
if [ -z "$problems" ]; then
  log "ok" "$fields"
  ping_url "${KAZUIST_DISK_PING_OK_URL:-}"
else
  log "alert" "${fields},\"problems\":\"${problems% }\""
  ping_url "${KAZUIST_DISK_PING_FAIL_URL:-}"
  exit 1
fi
