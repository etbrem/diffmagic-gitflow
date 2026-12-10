#!/usr/bin/env bash
set -euo pipefail

IMAGE="${DIFFMAGIC_IMAGE:-diffmagic:phase3}"
PORT="${DIFFMAGIC_E2E_PORT:-18099}"
API_KEY="${DIFFMAGIC_API_KEY:-phase3-e2e-secret}"
DATA="$(mktemp -d)"
CACHE="$(mktemp -d)"
CONTAINER="diffmagic-e2e-phase3-$$"

docker_cmd() {
  if docker info >/dev/null 2>&1; then docker "$@"; else sudo docker "$@"; fi
}

cleanup() {
  docker_cmd rm -f "$CONTAINER" >/dev/null 2>&1 || true
  rm -rf "$DATA" "$CACHE"
}
trap cleanup EXIT

docker_cmd rm -f "$CONTAINER" >/dev/null 2>&1 || true
docker_cmd run -d --name "$CONTAINER" --network=host \
  -v "$DATA:/data" -v "$CACHE:/cache/repos" \
  -e DIFFMAGIC_API_KEY="$API_KEY" \
  -e DIFFMAGIC_RATE_LIMIT_POST_PER_MIN=12 \
  -e DIFFMAGIC_RATE_LIMIT_BURST=4 \
  "$IMAGE" serve --host 127.0.0.1 --port "$PORT"

BASE="http://127.0.0.1:${PORT}"
for _ in $(seq 1 60); do
  if curl -fsS "$BASE/healthz" >/dev/null 2>&1; then break; fi
  sleep 0.5
done

code_no_auth="$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/runs" \
  -H 'Content-Type: application/json' \
  -d '{"repo_url":"apache/kafka","before":"911dc8d2","after":"7ac0725f"}')"
test "$code_no_auth" = "401"

start="$(date +%s)"
resp1="$(curl -fsS -X POST "$BASE/api/runs" \
  -H "Authorization: Bearer $API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"repo_url":"apache/kafka","before":"911dc8d2663813a59d2b47364d1807c709bedf4b","after":"7ac0725f2d8bda9bba7a6f2656c902860f568bf5"}')"
id1="$(python3 -c "import json,sys; print(json.loads(sys.argv[1])['id'])" "$resp1")"

while true; do
  st="$(curl -fsS "$BASE/api/runs/$id1" -H "Authorization: Bearer $API_KEY")"
  status="$(python3 -c "import json,sys; print(json.loads(sys.argv[1])['status'])" "$st")"
  if [ "$status" = "done" ] || [ "$status" = "failed" ]; then break; fi
  sleep 2
done
end="$(date +%s)"
elapsed=$((end - start))
test "$status" = "done"

resp_cache="$(curl -fsS -w '\n%{http_code}' -X POST "$BASE/api/runs" \
  -H "Authorization: Bearer $API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"repo_url":"https://github.com/apache/kafka","before":"911dc8d2","after":"7ac0725f"}')"
body_cache="$(echo "$resp_cache" | head -n -1)"
code_cache="$(echo "$resp_cache" | tail -n1)"
test "$code_cache" = "200"
python3 -c "import json,sys; b=json.loads(sys.argv[1]); assert b.get('cached') is True, b" "$body_cache"

code_rl=0
for _ in $(seq 1 8); do
  c="$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/runs" \
    -H "Authorization: Bearer $API_KEY" \
    -H 'Content-Type: application/json' \
    -d '{"repo_url":"apache/kafka","before":"cccccccccccccccccccccccccccccccccccccccc","after":"dddddddddddddddddddddddddddddddddddddddd"}')"
  if [ "$c" = "429" ]; then code_rl=429; break; fi
done
test "$code_rl" = "429"

docker_cmd restart "$CONTAINER" >/dev/null
sleep 2
st_after="$(curl -fsS "$BASE/api/runs/$id1" -H "Authorization: Bearer $API_KEY")"
python3 -c "import json,sys; assert json.loads(sys.argv[1])['status']=='done'" "$st_after"

sz="$(docker_cmd image inspect "$IMAGE" --format '{{.Size}}' 2>/dev/null || echo 0)"
mb="$(python3 -c "import sys; print(round(int(sys.argv[1])/1024/1024))" "$sz")"

{
  echo "E2E phase3 results"
  echo "401_without_key=$code_no_auth"
  echo "first_run_id=$id1"
  echo "first_run_seconds=$elapsed"
  echo "cached_http=$code_cache"
  echo "rate_limit_429=ok"
  echo "persist_after_restart=done"
  echo "image_size_mb=$mb"
} | tee /opt/cursor/artifacts/e2e-api-phase3.log

echo "e2e-api-phase3 passed (${elapsed}s first run, image ~${mb}MB)"