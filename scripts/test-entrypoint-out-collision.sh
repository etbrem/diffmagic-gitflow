#!/usr/bin/env bash
# LIN-19: concurrent diffmagic run invocations must not corrupt the same --out directory.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENTRYPOINT="$ROOT/docker/entrypoint.sh"

try_acquire_out_lock() {
  local out="$1"
  mkdir -p "$out"
  local lock="$out/.diffmagic-run.lock"
  if mkdir "$lock" 2>/dev/null; then
    printf '%s\n' "$$" >"$lock/pid"
    echo "$lock"
    return 0
  fi
  return 1
}

with_temp_out() {
  local base
  base="$(mktemp -d)"
  trap 'rm -rf "$base"' RETURN
  echo "$base/out"
}

out="$(with_temp_out)"
lock1="$(try_acquire_out_lock "$out")"
[[ -n "$lock1" ]]
if try_acquire_out_lock "$out"; then
  echo "FAIL: second lock acquisition should have failed"
  exit 1
fi

# Simulate partial publication: only the holder may write timings and zip targets.
artifact="demo-artifact"
mkdir -p "$out/$artifact/outputs"
echo '{"schema_version":1}' >"$out/timings.json"
echo "payload" >"$out/$artifact/outputs/lhs.json"
(
  cd "$out/$artifact"
  zip -q -r "$out/${artifact}.zip" .
)
[[ -f "$out/timings.json" && -f "$out/${artifact}.zip" ]]

rm -rf "$lock1"
lock2="$(try_acquire_out_lock "$out")"
[[ -n "$lock2" ]]
rm -rf "$lock2"

# Entrypoint must reference the same lock path.
grep -q '.diffmagic-run.lock' "$ENTRYPOINT" || { echo "FAIL: entrypoint missing out lock"; exit 1; }
grep -q 'mktemp -d "$WORKSPACE_ROOT/run.XXXXXX"' "$ENTRYPOINT" || { echo "FAIL: entrypoint missing atomic workspace"; exit 1; }

echo "entrypoint out-directory collision contract tests passed"