#!/usr/bin/env bash
# Smoke-test a built Diffmagic image: version, offline tests, serve + HTTP probes.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IMAGE="${DIFFMAGIC_IMAGE:-diffmagic:ci}"
PORT="${DIFFMAGIC_SMOKE_PORT:-18082}"
CONTAINER="diffmagic-ci-smoke-$$"

docker_cmd() {
  if docker info >/dev/null 2>&1; then
    docker "$@"
  else
    sudo docker "$@"
  fi
}

cleanup() {
  docker_cmd rm -f "$CONTAINER" >/dev/null 2>&1 || true
}
trap cleanup EXIT

cd "$ROOT"

echo "== version =="
docker_cmd run --rm "$IMAGE" version

echo "== offline tests =="
python3 scripts/test-materialize.py
python3 scripts/test-stage-diffmagic-artifact.py
python3 scripts/test-serve-discovery.py
python3 scripts/test-run-queue.py
node app/test-viewer-local-static.mjs

FIXTURE_ROOT="$(mktemp -d)"
mkdir -p "$FIXTURE_ROOT/demo-run/artifact-smoke/outputs"
cat >"$FIXTURE_ROOT/demo-run/artifact-smoke/manifest.json" <<'JSON'
{
  "schema_version": 2,
  "artifact_name": "artifact-smoke",
  "identity": {"short_hash": "deadbeef"},
  "input_references": {"source_repository": "acme/demo"},
  "file_checksums_sha256": {}
}
JSON
echo "ok" >"$FIXTURE_ROOT/demo-run/artifact-smoke/outputs/log.txt"

echo "== serve smoke (fixture on /data) =="
SERVE_PORT=8080
SERVE_RUN=(docker_cmd run -d --name "$CONTAINER")
if [ "${DIFFMAGIC_SMOKE_HOST_NETWORK:-}" = "1" ]; then
  SERVE_PORT="$PORT"
  SERVE_RUN+=(--network=host)
else
  SERVE_RUN+=(-p "127.0.0.1:${PORT}:8080")
fi
"${SERVE_RUN[@]}" \
  -v "$FIXTURE_ROOT:/data:ro" \
  -e DIFFMAGIC_ALLOW_POST_RUNS=0 \
  "$IMAGE" serve --host 127.0.0.1 --port "$SERVE_PORT"
BASE_URL="http://127.0.0.1:${PORT}"
if [ "${DIFFMAGIC_SMOKE_HOST_NETWORK:-}" != "1" ]; then
  BASE_URL="http://127.0.0.1:${PORT}"
fi

for _ in $(seq 1 30); do
  if curl -sf "${BASE_URL}/api/config" >/dev/null; then
    break
  fi
  sleep 0.5
done

curl -sf "${BASE_URL}/api/config" | python3 -c "import json,sys; c=json.load(sys.stdin); assert c['mode']=='local' and c.get('allow_post_runs') is False"
RUNS="$(curl -sf "${BASE_URL}/api/runs")"
python3 -c "import json,sys; runs=json.loads(sys.argv[1]); assert any(r.get('id')=='demo-run' for r in runs)" "$RUNS"
curl -sf -o /dev/null -w "viewer:%{http_code}\n" "${BASE_URL}/viewer.html" | grep -q viewer:200

rm -rf "$FIXTURE_ROOT"
echo "docker ci smoke passed"