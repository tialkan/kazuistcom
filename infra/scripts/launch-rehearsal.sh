#!/usr/bin/env bash
# Rehearsal of the launch stack (infra/docker-compose.launch.yml) on any Linux machine with Docker; CI runs it on every
# pull request. Not a substitute for the 24 hour measurement on the server (docs/runbook/ilk-kurulum.md).
#
#   KAZUIST_IMAGE_PREFIX=kazuist KAZUIST_IMAGE_TAG=ci KAZUIST_PULL_POLICY=never infra/scripts/launch-rehearsal.sh
#
# 1. Starts the stack without worker-py from empty volumes; every service turns healthy, /api/health answers 200.
# 2. Memory limits are set, nothing is published on the host, the open pages answer, the closed ones are 404.
# 3. Prints docker stats idle and after page requests; no container was killed for memory.
# 4. Backup, restore test and disaster recovery with the real scripts: three accounts are deleted around the backup,
#    the "server" is lost (volumes and local state gone), restore.sh brings the database back, and worker-node removes
#    the deleted accounts again. The account that asked for nothing stays.
#
# Everything belongs to the Compose project "kazuist-launch" and one temporary folder; both are removed at the end.
# The other stack must be down: the maintenance container has a fixed name and the backup expects one database.

set -Eeuo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
tmp="$(mktemp -d)"
sudo=(); [ "$(id -u)" = "0" ] || sudo=(sudo)
P=(docker compose -p kazuist-launch -f "$tmp/compose.yml" --env-file "$tmp/launch.env")
say() { printf '\n== %s\n' "$*"; }
fail() { echo "FAILED: $*" >&2; exit 1; }
cleanup() {
  local rc=$?
  [ "$rc" = 0 ] || { "${P[@]}" ps -a; "${P[@]}" logs --tail 60; } || true
  "${P[@]}" down -v >/dev/null 2>&1 || true
  "${sudo[@]}" rm -rf "$tmp"
  exit "$rc"
}
trap cleanup EXIT

# exclude_from_hc is a Coolify key that docker compose does not know.
sed '/exclude_from_hc/d' "$root/infra/docker-compose.launch.yml" >"$tmp/compose.yml"
hex() { openssl rand -hex 32; }
cat >"$tmp/launch.env" <<ENV
KAZUIST_IMAGE_PREFIX=${KAZUIST_IMAGE_PREFIX:-kazuist}
KAZUIST_IMAGE_TAG=${KAZUIST_IMAGE_TAG:-ci}
KAZUIST_PULL_POLICY=${KAZUIST_PULL_POLICY:-never}
KAZUIST_ENV=staging
KAZUIST_HESAP=1
APP_URL=http://localhost:3000
POSTGRES_PASSWORD=$(hex)
VALKEY_PASSWORD=$(hex)
BETTER_AUTH_SECRET=$(hex)
BYOK_SIGNING_SECRET=$(hex)
PII_ENCRYPTION_KEY=$(openssl rand -base64 32)
MAIL_SMTP_URL=smtp://mail.invalid:587
ENV
services=(postgres valkey web worker-node maintenance)
cid() { "${P[@]}" ps -q "$1"; }
q() { "${P[@]}" exec -T postgres psql -X -U kazuist -d kazuist -v ON_ERROR_STOP=1 -tAq -c "$1"; }

up() {
  "${P[@]}" up -d
  local i svc healthy st
  for i in $(seq 1 60); do
    healthy=0; st=""
    for svc in "${services[@]}"; do
      s=$(docker inspect -f '{{.State.Health.Status}}' "$(cid "$svc")" 2>/dev/null || echo none)
      st="$st $svc=$s"
      if [ "$s" = healthy ]; then healthy=$((healthy + 1)); fi
    done
    if [ "$healthy" = "${#services[@]}" ]; then echo "healthy after about $((i * 3 - 3)) s:$st"; return 0; fi
    sleep 3
  done
  fail "not healthy:$st"
}
# From inside the stack network, like Traefik; busybox wget of the maintenance image, no extra image.
in_network() {
  docker run --rm --network kazuist-launch_default --entrypoint sh \
    "${KAZUIST_IMAGE_PREFIX:-kazuist}-maintenance:${KAZUIST_IMAGE_TAG:-ci}" -c "$1"
}
stats() {
  local svc ids=()
  for svc in "${services[@]}"; do ids+=("$(cid "$svc")"); done
  docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' "${ids[@]}" | awk '
    function mb(v) { n = v + 0; if (v ~ /GiB/) return n * 1024; if (v ~ /KiB/) return n / 1024; return n }
    { printf "  %-32s %8.1f MB of %s\n", $1, mb($2), $4; t += mb($2) }
    END { printf "  %-32s %8.1f MB\n", "total", t }'
}

say "1. Start"
"${P[@]}" config --quiet
up
[ "$(docker inspect -f '{{.State.ExitCode}}' "$("${P[@]}" ps -aq migrate)")" = 0 ] || fail "migrate"
[ -z "$("${P[@]}" ps -aq worker-py 2>/dev/null)" ] || fail "worker-py is running"

say "2. Limits, ports and pages"
for svc in "${services[@]}"; do
  got=$(docker inspect -f '{{.HostConfig.Memory}} {{.HostConfig.MemorySwap}} {{json .HostConfig.PortBindings}}' "$(cid "$svc")")
  echo "  $svc $got"
  read -r mem swap ports <<<"$got"
  if [ "$mem" = 0 ] || [ "$mem" != "$swap" ]; then fail "$svc has no memory limit that includes swap"; fi
  case "$ports" in *HostPort*) fail "$svc publishes a port" ;; esac
done
in_network 'for p in /api/health / /kazu /kazu/yol /rehberler /fiyatlar /hesap/yz-anahtari; do
  wget -q -T 15 -O /tmp/o "http://web:3000$p" && echo "  200 $p" || exit 1; done; wget -q -O - http://web:3000/api/health; echo'
# Closed in the first launch by the value in the compose file itself (ADR-0047); nothing sets it here.
in_network 'for p in /ara /yazma /tespit /kaydettiklerim "/api/v1/search?q=kira" /api/v1/journals; do
  wget -T 15 -O /dev/null "http://web:3000$p" 2>&1 | grep -q " 404" && echo "  404 $p" || { echo "  open: $p"; exit 1; }; done'
# worker-py is missing on purpose: when /yazma opens, its document check must see "not configured", not a host that never answers.
"${P[@]}" exec -T web node -e 'process.exit(process.env.WORKER_PY_URL === "" && process.env.KAZUIST_INTERNAL_TOKEN === "" ? 0 : 1)'

say "3. Memory (docker stats; this machine, not the server)"
echo "idle"; stats
in_network 'for w in 1 2 3 4 5 6 7 8; do (for i in $(seq 1 25); do for p in / /kazu /kazu/yol /rehberler /api/health; do
  wget -q -T 30 -O /dev/null "http://web:3000$p" || echo "failed $p"; done; done) & done; wait'
echo "after 1000 page requests from 8 clients"; stats
# The 24 hour script of the server, for a few seconds: it samples, and it does not call a short run a pass.
KAZUIST_MEMORY_LOG="$tmp/memory.log" KAZUIST_MEMORY_SECONDS=9 KAZUIST_MEMORY_EVERY=3 "$root/infra/scripts/memory-log.sh"
if KAZUIST_MEMORY_LOG="$tmp/memory.log" "$root/infra/scripts/memory-log.sh" report; then fail "a short run counted as 24 hours"; fi
for svc in "${services[@]}"; do
  [ "$(docker inspect -f '{{.State.OOMKilled}} {{.RestartCount}}' "$(cid "$svc")")" = "false 0" ] || fail "$svc was killed or restarted"
done

say "4. Backup, restore test, disaster recovery"
hex >"$tmp/restic-password"
B() { # B <work folder> <script> [args]
  local work="$1"; shift
  "${sudo[@]}" env RESTIC_REPOSITORY="$tmp/repo" RESTIC_PASSWORD_FILE="$tmp/restic-password" KAZUIST_BACKUP_ENV=/nonexistent \
    KAZUIST_BACKUP_WORK_DIR="$tmp/$work" KAZUIST_RESTIC_CACHE_DIR="$tmp/cache" KAZUIST_RAW_STORE_DIR=/nonexistent \
    KAZUIST_BACKUP_RAW_STORE=0 KAZUIST_BACKUP_COOLIFY=0 KAZUIST_BACKUP_PROVIDER_DAYS=0 KAZUIST_RESTORE_MEM=1g \
    KAZUIST_RESTORE_CONFIRM="${CONFIRM:-}" "$root/infra/backup/$1" "${@:2}"
}
early=11111111-1111-4111-8111-111111111111 # asks before the backup, is purged after it
late=22222222-2222-4222-8222-222222222222  # asks after the backup, still in the 14 day wait
gone=33333333-3333-4333-8333-333333333333  # asks after the backup and is purged before the loss
stay=44444444-4444-4444-8444-444444444444  # asks for nothing
for u in "$early" "$late" "$gone" "$stay"; do
  q "INSERT INTO users (id, email, email_verified) VALUES ('$u', 'u-$u@ornek.invalid', true);
     INSERT INTO sessions (user_id, token, expires_at) VALUES ('$u', 't-$u', now() + interval '30 days');
     INSERT INTO kazu_documents (user_id, kind, title, body) VALUES ('$u', 'taslak', 'ornek', '{\"v\":1}')"
done
request_deletion() { # what DELETE /v1/me writes (apps/web/src/server/auth/account.ts)
  q "UPDATE users SET deleted_at = now(), updated_at = now() WHERE id = '$1'; DELETE FROM sessions WHERE user_id = '$1';
     INSERT INTO jobs (type, payload, dedupe_key, run_after) VALUES ('account.purge',
       jsonb_build_object('userId', '$1'), 'account.purge:$1', now() + interval '$2')"
}
wait_users() { # wait until exactly this many users are left
  local i n
  for i in $(seq 1 40); do n=$(q "SELECT count(*) FROM users"); [ "$n" != "$1" ] || return 0; sleep 1; done
  fail "expected $1 users, found $n"
}
reopen() { # what "Hesabı geri açın" writes (apps/web/src/server/auth/restore.ts)
  q "UPDATE users SET deleted_at = NULL, updated_at = now() WHERE id = '$1';
     DELETE FROM jobs WHERE dedupe_key = 'account.purge:$1' AND status = 'queued';
     INSERT INTO audit_log (actor_id, action, subject_type, subject_id) VALUES ('$1', 'user.deletion_cancelled', 'user', '$1')"
}
B old backup.sh init >/dev/null
"${P[@]}" stop worker-node >/dev/null
request_deletion "$early" '0 seconds'
B old backup.sh
"${P[@]}" start worker-node >/dev/null
request_deletion "$late" '14 days'
request_deletion "$gone" '0 seconds'
request_deletion "$stay" '14 days'
B old backup.sh deletions
"${sudo[@]}" grep -q "^$stay" "$tmp/old/deletions.tsv" || fail "a deletion request is not on the list"
reopen "$stay"
wait_users 2
B old backup.sh deletions
if "${sudo[@]}" grep -q "^$stay" "$tmp/old/deletions.tsv"; then fail "a reopened account is still on the deletion list"; fi
q "INSERT INTO sessions (user_id, token, expires_at) VALUES ('$stay', 't2-$stay', now() + interval '30 days')"
B old backup.sh expire
B old restore-test.sh
echo "during the restore the server also carries that container (limit 1g)"

echo "-- server lost: volumes and local backup state removed"
"${P[@]}" down -v >/dev/null 2>&1
up
if B new restore.sh 2>/dev/null; then fail "restore ran without confirmation"; fi
CONFIRM=kazuist B new restore.sh
[ "$(q "SELECT count(*) FROM users")" = 4 ] || fail "restored users"
[ "$(q "SELECT count(*) FROM users WHERE deleted_at IS NULL")" = 1 ] || fail "a deleted account is active again"
[ "$(q "SELECT count(*) FROM sessions")" = 1 ] || fail "a deleted account has a session"
"${P[@]}" start worker-node web >/dev/null
wait_users 2
[ "$(q "SELECT string_agg(id::text, ',' ORDER BY id) FROM users")" = "$late,$stay" ] || fail "wrong accounts left"
[ "$(q "SELECT count(*) FROM kazu_documents WHERE user_id = '$stay'")" = 1 ] || fail "the document of the remaining account is lost"
[ "$(q "SELECT run_after > now() + interval '13 days' FROM jobs WHERE type = 'account.purge' AND status = 'queued'")" = t ] ||
  fail "the waiting period was not kept"
up
in_network 'wget -q -O - http://web:3000/api/health; echo'

echo "-- server rolled back to an old machine snapshot: database and local list are older than the repository"
"${sudo[@]}" rm -rf "$tmp/rolled" && "${sudo[@]}" cp -a "$tmp/new" "$tmp/rolled"
request_deletion "$stay" '14 days'
B new backup.sh deletions
q "UPDATE users SET deleted_at = NULL WHERE id = '$stay'; DELETE FROM jobs WHERE dedupe_key = 'account.purge:$stay'"
B rolled backup.sh >"$tmp/rolled.log" 2>&1 || { cat "$tmp/rolled.log"; fail "backup after the rollback"; }
"${sudo[@]}" grep -q "^$stay" "$tmp/rolled/deletions.tsv" || fail "the old list replaced the newer one"
B rolled disk-check.sh 2>"$tmp/disk.log" || true
grep -q deleted-account-active "$tmp/disk.log" || fail "no alert for an active account on the deletion list"
CONFIRM=kazuist B rolled restore.sh
[ "$(q "SELECT deleted_at IS NOT NULL FROM users WHERE id = '$stay'")" = t ] || fail "the account came back after the rollback"
say "done"
