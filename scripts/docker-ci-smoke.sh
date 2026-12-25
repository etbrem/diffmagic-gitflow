#!/usr/bin/env bash
# Smoke-test a built Diffmagic image: version, offline tests, serve + HTTP probes.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IMAGE="${DIFFMAGIC_IMAGE:-diffmagic:ci}"
PORT="${DIFFMAGIC_SMOKE_PORT:-18082}"
CONTAINER="diffmagic-ci-smoke-$$"
SERVE_CONTAINER_STARTED=0

docker_cmd() {
  if docker info >/dev/null 2>&1; then
    docker "$@"
  else
    sudo docker "$@"
  fi
}

dump_serve_debug() {
  echo "== serve smoke debug ==" >&2
  docker_cmd ps -a --filter "name=${CONTAINER}" >&2 || true
  docker_cmd logs "$CONTAINER" >&2 || true
}

fail_smoke() {
  echo "ERROR: $1" >&2
  if [ "$SERVE_CONTAINER_STARTED" = "1" ]; then
    dump_serve_debug
  fi
  exit 1
}

cleanup() {
  docker_cmd rm -f "$CONTAINER" >/dev/null 2>&1 || true
}
trap cleanup EXIT

cd "$ROOT"

echo "== version =="
docker_cmd run --rm "$IMAGE" version

echo "== offline tests =="
# GITHUB_OUTPUT is runner metadata, not a pipeline output path. Keep it out of
# offline entrypoint fixtures, which intentionally use DIFFMAGIC_OUTPUT_FILE.
unset GITHUB_OUTPUT
python3 scripts/test-materialize.py
python3 scripts/test-stage-diffmagic-artifact.py
python3 scripts/test-run-workflow-cache.py
bash scripts/test-diffmagic-pipeline-offline.sh
python3 scripts/test-serve-discovery.py
python3 scripts/test-serve-viewer-routes.py
python3 scripts/test-serve-pipeline.py
python3 scripts/test-run-queue.py
python3 scripts/test-repo-git-resolution.py
python3 scripts/test-run-queue-defer.py
python3 scripts/test-api-hardening.py
python3 scripts/test-run-delete.py
python3 scripts/test-mcp-api.py
python3 scripts/test-github-source.py
python3 scripts/test-source-fallback.py
python3 scripts/test-semantic-report.py
python3 scripts/test-mcp-integration.py

# Phase A security and LIN-11 upload regression gates. These suites exercise
# the actual policy, REST handler, Streamable HTTP MCP, Git subprocess and
# upload-session boundaries; keep them in CI rather than relying on manual runs.
python3 scripts/test-access-policy.py
python3 scripts/test-multi-tenant.py
python3 scripts/test-a1-concurrency.py
python3 scripts/test-a1-http-security.py
python3 scripts/test-a3-integration.py
python3 scripts/test-git-security.py
python3 scripts/test-repo-admission.py
python3 scripts/test-upload-sessions.py
python3 scripts/test-upload-api.py
bash scripts/test-entrypoint-run-upload.sh
node app/test-viewer-local-static.mjs
node app/test-viewer-pipeline.mjs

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
cat >"$FIXTURE_ROOT/demo-run/timings.json" <<'JSON'
{
  "schema_version": 1,
  "started_ms": 1000,
  "finished_ms": 4000,
  "total_ms": 3000,
  "steps": [
    {"name": "materialize", "started_ms": 1000, "ended_ms": 4000, "duration_ms": 3000, "status": "ok"}
  ]
}
JSON
# ApiService.get_pipeline reads the run-queue log from <data>/.jobs/<run_id>.log
mkdir -p "$FIXTURE_ROOT/.jobs"
echo "fixture run log" >"$FIXTURE_ROOT/.jobs/demo-run.log"

echo "== serve smoke (fixture on /data) =="
SERVE_PORT=8080
SERVE_HOST="0.0.0.0"
SERVE_RUN=(docker_cmd run -d --name "$CONTAINER")
if [ "${DIFFMAGIC_SMOKE_HOST_NETWORK:-}" = "1" ]; then
  SERVE_PORT="$PORT"
  SERVE_HOST="127.0.0.1"
  SERVE_RUN+=(--network=host)
else
  SERVE_RUN+=(-p "127.0.0.1:${PORT}:8080")
fi
"${SERVE_RUN[@]}" \
  -v "$FIXTURE_ROOT:/data:ro" \
  -e DIFFMAGIC_ALLOW_POST_RUNS=0 \
  "$IMAGE" serve --host "$SERVE_HOST" --port "$SERVE_PORT"
SERVE_CONTAINER_STARTED=1
BASE_URL="http://127.0.0.1:${PORT}"

wait_for_json() {
  local url="$1"
  local attempts="${2:-60}"
  local delay="${3:-0.5}"
  local i body code
  for i in $(seq 1 "$attempts"); do
    if ! docker_cmd inspect -f '{{.State.Running}}' "$CONTAINER" 2>/dev/null | grep -q true; then
      fail_smoke "serve container exited before becoming ready (after ${i} attempts)"
    fi
    body="$(curl -fsS --max-time 2 "$url" 2>/dev/null || true)"
    if [ -n "$body" ] && echo "$body" | python3 -c "import json,sys; json.load(sys.stdin)" >/dev/null 2>&1; then
      printf '%s' "$body"
      return 0
    fi
    sleep "$delay"
  done
  fail_smoke "timed out waiting for JSON from ${url} (${attempts} attempts)"
}

HEALTH_JSON="$(wait_for_json "${BASE_URL}/healthz")"
python3 -c "import json,sys; h=json.loads(sys.argv[1]); assert h.get('status')=='ok', h" "$HEALTH_JSON"

CONFIG_JSON="$(wait_for_json "${BASE_URL}/api/config")"
python3 -c "import json,sys; c=json.loads(sys.argv[1]); assert c['mode']=='local' and c.get('allow_post_runs') is False, c" "$CONFIG_JSON"

RUNS="$(curl -fsS "${BASE_URL}/api/runs")"
python3 -c "import json,sys; runs=json.loads(sys.argv[1]); assert any(r.get('id')=='demo-run' for r in runs), runs" "$RUNS"
VIEWER_CODE="$(curl -fsS -o /dev/null -w '%{http_code}' "${BASE_URL}/viewer.html")"
[ "$VIEWER_CODE" = "200" ] || fail_smoke "viewer.html returned HTTP ${VIEWER_CODE}"

PIPELINE_JSON="$(wait_for_json "${BASE_URL}/api/runs/demo-run/pipeline")"
python3 - "$PIPELINE_JSON" <<'PY'
import json, sys
payload = json.loads(sys.argv[1])
assert payload["run_id"] == "demo-run", payload
assert payload["timings_available"] is True, payload
assert [step["name"] for step in payload["steps"]] == ["materialize"], payload
assert payload["total_ms"] == 3000, payload
assert "fixture run log" in payload["logs"]["run"]["text"], payload["logs"]
PY

rm -rf "$FIXTURE_ROOT"
echo "docker ci smoke passed"