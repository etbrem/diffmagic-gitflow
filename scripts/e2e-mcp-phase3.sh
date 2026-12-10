#!/usr/bin/env bash
# E2E MCP: stdio start_run/wait/get_results (kafka) + HTTP /mcp auth probe.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IMAGE="${DIFFMAGIC_IMAGE:-localhost/diffmagic:phase3-mcp}"
API_KEY="${DIFFMAGIC_API_KEY:-mcp-e2e-key}"
PORT="${DIFFMAGIC_E2E_PORT:-18110}"
DATA="$(mktemp -d)"
CACHE="$(mktemp -d)"
CONTAINER="diffmagic-mcp-e2e-$$"

run_engine() {
  if docker info >/dev/null 2>&1; then
    docker "$@"
  else
    sudo podman "$@"
  fi
}

cleanup() {
  run_engine rm -f "$CONTAINER" >/dev/null 2>&1 || true
  rm -rf "$DATA" "$CACHE"
}
trap cleanup EXIT

run_engine rm -f "$CONTAINER" >/dev/null 2>&1 || true
run_engine run -d --name "$CONTAINER" --network=host \
  -v "$DATA:/data" -v "$CACHE:/cache/repos" \
  -e DIFFMAGIC_API_KEY="$API_KEY" \
  "$IMAGE" serve --host 127.0.0.1 --port "$PORT"

BASE="http://127.0.0.1:${PORT}"
for _ in $(seq 1 60); do curl -fsS "$BASE/healthz" >/dev/null 2>&1 && break; sleep 0.5; done

code_no_auth="$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/mcp" -H 'Content-Type: application/json' -d '{}')"
test "$code_no_auth" = "401"

start="$(date +%s)"
export IMAGE API_KEY DATA CACHE ROOT
python3 <<'PY'
import asyncio
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(os.environ["ROOT"])
sys.path.insert(0, str(ROOT / "docker"))

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

IMAGE = os.environ["IMAGE"]
API_KEY = os.environ["API_KEY"]
DATA = os.environ["DATA"]
CACHE = os.environ["CACHE"]

if shutil.which("docker") and subprocess.run(["docker", "info"], capture_output=True).returncode == 0:
    engine = "docker"
else:
    engine = "sudo"
    engine_args_prefix = ["podman"]


def build_run_args() -> list[str]:
    run = [
        "run",
        "-i",
        "--rm",
        "--userns=host",
        "--network=host",
        "-v",
        f"{DATA}:/data",
        "-v",
        f"{CACHE}:/cache/repos",
        "-e",
        f"DIFFMAGIC_API_KEY={API_KEY}",
        IMAGE,
        "mcp",
        "--data",
        "/data",
    ]
    if engine == "docker":
        return ["docker", *run]
    return ["sudo", "podman", *run]


async def main() -> None:
    cmd = build_run_args()
    params = StdioServerParameters(command=cmd[0], args=cmd[1:], env={})
    async with stdio_client(params) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            started = await session.call_tool(
                "start_run",
                {
                    "repo_url": "apache/kafka",
                    "before": "911dc8d2663813a59d2b47364d1807c709bedf4b",
                    "after": "7ac0725f2d8bda9bba7a6f2656c902860f568bf5",
                },
            )
            body = json.loads(started.content[0].text)
            run_id = body["id"]
            waited = await session.call_tool("wait_for_run", {"run_id": run_id, "timeout_sec": 900})
            wbody = json.loads(waited.content[0].text)
            assert wbody.get("status") == "done", wbody
            results = await session.call_tool("get_results", {"run_id": run_id})
            rbody = json.loads(results.content[0].text)
            assert rbody.get("manifest", {}).get("artifact_name"), rbody
            print(json.dumps({"run_id": run_id, "artifact": rbody["manifest"]["artifact_name"]}))


asyncio.run(main())
PY
elapsed=$(( $(date +%s) - start ))

code_auth="$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/mcp" \
  -H "Authorization: Bearer $API_KEY" -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"e2e","version":"1"}}}')"
if [ "$code_auth" = "401" ]; then
  echo "unexpected 401 on authenticated MCP POST" >&2
  exit 1
fi

sz="$(run_engine image inspect "$IMAGE" --format '{{.Size}}' 2>/dev/null || echo 0)"
mb="$(python3 -c "import sys; print(round(int(sys.argv[1])/1024/1024))" "$sz")"

{
  echo "MCP E2E"
  echo "http_mcp_401=$code_no_auth"
  echo "http_mcp_auth_post_code=$code_auth"
  echo "stdio_kafka_seconds=$elapsed"
  echo "image_size_mb=$mb"
} | tee /opt/cursor/artifacts/e2e-mcp-phase3.log

echo "e2e-mcp-phase3 passed (${elapsed}s, image ~${mb}MB)"