#!/usr/bin/env bash
# 24 hour memory measurement on the server (docs/runbook/ilk-kurulum.md, "Bellek provası").
#
#   systemd-run --unit kazuist-memory /opt/kazuist/infra/scripts/memory-log.sh     samples once a minute for 24 hours
#   memory-log.sh report                                                          result; exit code 1 when it fails
#
# Every running container counts (Coolify and Traefik too). Passes when the containers together stay below 5 GB, swap
# below 200 MB and no container was killed for memory. The log holds times and megabytes only.

set -euo pipefail
file="${KAZUIST_MEMORY_LOG:-/var/lib/kazuist-memory.log}"

if [ "${1:-}" = "report" ]; then
  read -r rows total swap < <(awk '{ if ($2 > t) t = $2; if ($3 > s) s = $3 } END { print NR, t + 0, s + 0 }' "$file")
  # shellcheck disable=SC2046
  killed=$(docker inspect -f '{{.State.OOMKilled}}' $(docker ps -aq) | grep -c true || true)
  kernel=$(journalctl -k --since -25h 2>/dev/null | grep -ci 'out of memory' || true)
  echo "samples ${rows}, containers at most ${total} MB (limit 5120), swap at most ${swap} MB (limit 200), killed ${killed}, kernel out of memory ${kernel}"
  # 1300 samples: a day with a few gaps. Fewer is not a 24 hour measurement.
  [ "$rows" -ge 1300 ] && [ "$total" -lt 5120 ] && [ "$swap" -lt 200 ] && [ "$killed" = 0 ] && [ "$kernel" = 0 ]
  exit
fi

: >"$file"
end=$(($(date +%s) + ${KAZUIST_MEMORY_SECONDS:-86400}))
while [ "$(date +%s)" -lt "$end" ]; do
  next=$(($(date +%s) + ${KAZUIST_MEMORY_EVERY:-60}))
  total=$(docker stats --no-stream --format '{{.MemUsage}}' |
    awk '{ v = $1; n = v + 0; if (v ~ /GiB/) n *= 1024; if (v ~ /KiB/) n /= 1024; s += n } END { printf "%d", s }')
  echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) ${total} $(free -m | awk '/^Swap/ { print $3 }')" >>"$file"
  now=$(date +%s)
  if [ "$now" -lt "$next" ]; then sleep $((next - now)); fi
done
