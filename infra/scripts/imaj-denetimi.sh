#!/usr/bin/env bash
# One pushed image, before it gets a tag (.github/workflows/ci.yml, "push"): the architecture is the one asked for, it does
# not run as root, it carries the commit, and its programs start on this machine.
#   infra/scripts/imaj-denetimi.sh <image reference> <name> <amd64|arm64> <commit>
set -euo pipefail
ref=$1 name=$2 arch=$3 commit=$4

docker pull -q "$ref"
get() { docker image inspect -f "$1" "$ref"; }
user=$(get '{{.Config.User}}')
revision=$(get '{{index .Config.Labels "org.opencontainers.image.revision"}}')
echo "$name $(get '{{.Architecture}}') user=$user revision=$revision"
test "$(get '{{.Architecture}}')" = "$arch"
test -n "$user" && test "$user" != root && test "$user" != 0
test "$revision" = "$commit"

case $name in
  web)
    docker run --rm "$ref" sh -c 'node apps/web/server.js & for i in $(seq 1 20); do
      node -e "fetch(\"http://127.0.0.1:3000/api/health\").then(async (r) => (console.log(r.status, await r.text()), process.exit(r.ok ? 0 : 1)), () => process.exit(1))" && exit 0
      sleep 1
    done; exit 1'
    ;;
  maintenance) docker run --rm "$ref" nginx -t ;;
  # Without a database both programs load every module, say what is missing and stop.
  worker-node | migrate)
    out=$(docker run --rm "$ref" 2>&1) && { echo "$out"; echo "started without a database"; exit 1; }
    echo "$out" | tail -5
    grep -q DATABASE_URL <<<"$out"
    ;;
  worker-py)
    docker run --rm "$ref" python -c \
      "import core.main, psycopg, onnxruntime, tokenizers, numpy; print('onnxruntime', onnxruntime.__version__, 'tokenizers', tokenizers.__version__)"
    ;;
  *) echo "unknown image $name" >&2; exit 2 ;;
esac
