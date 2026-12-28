#!/usr/bin/env bash
# LIN-19: exercise docker/entrypoint.sh for --out flock collision and failure recovery.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENTRYPOINT="$ROOT/docker/entrypoint.sh"
LIB="$ROOT/scripts/diffmagic-directory-lock.sh"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

DIFFMAGIC_HOME="$WORK/opt"
STUB_SCRIPTS="$WORK/scripts-stub"
DIFFMAGIC_ROOT="$DIFFMAGIC_HOME/Diffmagic"
WORKSPACE_ROOT="$DIFFMAGIC_HOME/workspace"
mkdir -p "$WORKSPACE_ROOT" "$STUB_SCRIPTS" "$DIFFMAGIC_ROOT/diffmagic/diffmagicmaven" \
  "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release"

install -m 0644 "$ROOT/scripts/diffmagic-pipeline.sh" "$STUB_SCRIPTS/"
install -m 0644 "$ROOT/scripts/stage-diffmagic-artifact.sh" "$STUB_SCRIPTS/"
install -m 0644 "$ROOT/scripts/diffmagic-directory-lock.sh" "$STUB_SCRIPTS/"

cat >"$STUB_SCRIPTS/materialize-public-git.py" <<'PY'
#!/usr/bin/env python3
import argparse
import time
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("--output-root", required=True)
args, _ = parser.parse_known_args()
root = Path(args.output_root)
(root / "lhs").mkdir(parents=True, exist_ok=True)
(root / "rhs").mkdir(parents=True, exist_ok=True)
(root / "lhs" / "A.java").write_text("class A {}\n", encoding="utf-8")
(root / "rhs" / "A.java").write_text("class B {}\n", encoding="utf-8")
print('{"source_repository":"acme/demo","mode":"changed-files"}')
PY
chmod +x "$STUB_SCRIPTS/materialize-public-git.py"

printf '#!/bin/sh\necho entrypoint-difft\n' >"$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release/difft"
chmod +x "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release/difft"
printf '#!/bin/sh\necho entrypoint-diffmagic\n' >"$DIFFMAGIC_ROOT/difftastic_for_diffmagic/diffmagic.sh"
chmod +x "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/diffmagic.sh"

MAVEN_BIN="$DIFFMAGIC_ROOT/runtime/apache-maven-3.8.7/bin"
mkdir -p "$MAVEN_BIN"
cat >"$MAVEN_BIN/mvn" <<'MVN'
#!/bin/sh
case "$1" in
  -version|--version|-V)
    echo "Apache Maven 3.8.7 (offline stub)"
    exit 0
    ;;
esac
files="${FILES_DIR:?}"
for out in lhs.json rhs.json result.txt log.txt diff_components.json diff_nodes.json precomputed_diffs.json; do
  printf 'entrypoint-%s\n' "$out" >"$files/$out"
done
exit 0
MVN
chmod +x "$MAVEN_BIN/mvn"

export DIFFMAGIC_HOME DIFFMAGIC_ROOT DIFFMAGIC_SCRIPTS_DIR="$STUB_SCRIPTS" DIFFMAGIC_PRIV_DROP=1
export DIFFMAGIC_REPO_CACHE="$WORK/cache/repos"
export MAVEN_HOME="$DIFFMAGIC_ROOT/runtime/apache-maven-3.8.7"
export PATH="$MAVEN_HOME/bin:$PATH"

try_out_flock_nb() {
  local out="$1"
  local flock_file="$out/.diffmagic-run.flock"
  # shellcheck source=diffmagic-directory-lock.sh
  source "$LIB"
  diffmagic_flock_open_fd "$flock_file" 7
  if diffmagic_flock_try_exclusive 7; then
    diffmagic_flock_release_fd 7
    return 0
  fi
  diffmagic_flock_release_fd 7
  return 1
}

run_entrypoint() {
  local out="$1"
  local run_tag="$2"
  shift 2
  local log="$WORK/${run_tag}.log"
  set +e
  bash "$ENTRYPOINT" run acme/demo deadbeef deadbeef2 --out "$out" --prefix "$run_tag" "$@" \
    >"$log" 2>&1
  local rc=$?
  set -e
  printf '%s' "$rc"
}

count_run_workspaces() {
  find "$WORKSPACE_ROOT" -maxdepth 1 -type d -name 'run.*' 2>/dev/null | wc -l | tr -d ' '
}

assert_timings_json() {
  local dir="$1"
  python3 - "$dir/timings.json" <<'PY'
import json, sys
path = sys.argv[1]
with open(path, encoding="utf-8") as f:
    doc = json.load(f)
for key in ("schema_version", "started_ms", "finished_ms", "total_ms", "steps"):
    assert key in doc, key
assert isinstance(doc["steps"], list)
assert doc["finished_ms"] >= doc["started_ms"]
assert doc["total_ms"] >= 0
assert doc["total_ms"] == doc["finished_ms"] - doc["started_ms"]
PY
}

assert_artifact_tree() {
  local out="$1"
  local prefix="$2"
  python3 - "$out" "$prefix" <<'PY'
import hashlib
import json
import subprocess
import sys
import zipfile
from pathlib import Path

out_dir = Path(sys.argv[1])
prefix = sys.argv[2]
dirs = sorted(
    p for p in out_dir.iterdir()
    if p.is_dir() and not p.name.startswith(".") and p.name.startswith(prefix + "-")
)
assert not dirs, f"extracted artifact dir left in {out_dir}: {dirs}"
zips = sorted(p for p in out_dir.iterdir() if p.is_file() and p.name.startswith(prefix + "-") and p.suffix == ".zip")
assert len(zips) == 1, zips
zip_path = zips[0]
subprocess.run(["unzip", "-t", str(zip_path)], check=True, capture_output=True)
with zipfile.ZipFile(zip_path) as zf:
    zip_names = set(zf.namelist())
requ = {
    "lhs.json", "rhs.json", "result.txt", "log.txt",
    "diff_components.json", "diff_nodes.json", "precomputed_diffs.json",
}
for name in requ:
    rel = f"outputs/{name}"
    assert rel in zip_names, name
assert "manifest.json" in zip_names, "manifest.json"
with zipfile.ZipFile(zip_path) as zf:
    manifest = json.loads(zf.read("manifest.json").decode("utf-8"))
    assert manifest.get("schema_version") == 2
    checksums = manifest.get("file_checksums_sha256") or {}
    assert checksums, "manifest checksum map empty"
    for rel, want in checksums.items():
        assert rel in zip_names, rel
        got = hashlib.sha256(zf.read(rel)).hexdigest()
        assert got == want, rel
    for name in requ:
        assert zf.read(f"outputs/{name}"), name
PY
}

inject_fail_recover() {
  local hook_var="$1"
  local tag="$2"
  local out="$WORK/out-fail-$tag"
  local ws_before ws_after
  mkdir -p "$out"
  ws_before="$(count_run_workspaces)"
  set +e
  env "$hook_var=1" bash "$ENTRYPOINT" run acme/demo aa11aa bb22bb --out "$out" --prefix "$tag" \
    >"$WORK/fail-$tag.log" 2>&1
  local rc=$?
  set -e
  [[ "$rc" -ne 0 ]] || { echo "FAIL: expected $hook_var failure"; exit 1; }
  try_out_flock_nb "$out" || { echo "FAIL: flock still held after $hook_var"; cat "$WORK/fail-$tag.log"; exit 1; }
  ws_after="$(count_run_workspaces)"
  [[ "$ws_after" -eq "$ws_before" ]] || {
    echo "FAIL: workspace residue after $hook_var (before=$ws_before after=$ws_after)"
    find "$WORKSPACE_ROOT" -maxdepth 1 -type d -name 'run.*'
    exit 1
  }
  rc="$(run_entrypoint "$out" "recover-$tag")"
  [[ "$rc" -eq 0 ]] || { echo "FAIL: recovery after $hook_var rc=$rc"; cat "$WORK/recover-$tag.log"; exit 1; }
  assert_artifact_tree "$out" "recover-$tag"
  assert_timings_json "$out"
}

# Legacy directory lock must fail closed without modification.
OUT_LEGACY="$WORK/out-legacy-dir"
mkdir -p "$OUT_LEGACY/.diffmagic-run.lock"
printf '1\n' >"$OUT_LEGACY/.diffmagic-run.lock/pid"
legacy_mtime="$(stat -c %Y "$OUT_LEGACY/.diffmagic-run.lock")"
set +e
bash "$ENTRYPOINT" run acme/demo cafebabe deadbeef --out "$OUT_LEGACY" --prefix legacy-block \
  >"$WORK/legacy-block.log" 2>&1
legacy_rc=$?
set -e
[[ "$legacy_rc" -ne 0 ]] || { echo "FAIL: legacy dir must block flock acquire"; exit 1; }
grep -q 'legacy directory lock' "$WORK/legacy-block.log" || {
  echo "FAIL: missing legacy diagnostic"
  cat "$WORK/legacy-block.log"
  exit 1
}
[[ "$(stat -c %Y "$OUT_LEGACY/.diffmagic-run.lock")" = "$legacy_mtime" ]]
rm -rf "$OUT_LEGACY/.diffmagic-run.lock"
rc="$(run_entrypoint "$OUT_LEGACY" "legacy-cleared")"
[[ "$rc" -eq 0 ]] || { echo "FAIL: run after legacy removal rc=$rc"; cat "$WORK/legacy-cleared.log"; exit 1; }

# Dead flock holder must not block the output directory after process exit.
OUT_DIR="$WORK/out-dead-flock"
mkdir -p "$OUT_DIR"
FLOCK="$OUT_DIR/.diffmagic-run.flock"
touch "$FLOCK"
(
  # shellcheck source=diffmagic-directory-lock.sh
  source "$LIB"
  diffmagic_flock_open_fd "$FLOCK" 6
  flock 6
  sleep 300
) &
dead_holder=$!
held=0
for _ in $(seq 1 100); do
  if ! try_out_flock_nb "$OUT_DIR"; then
    held=1
    break
  fi
  sleep 0.02
done
[[ "$held" -eq 1 ]] || {
  echo "FAIL: dead holder never blocked flock"
  kill "$dead_holder" 2>/dev/null || true
  exit 1
}
kill -9 "$dead_holder" 2>/dev/null || true
wait "$dead_holder" 2>/dev/null || true
try_out_flock_nb "$OUT_DIR" || { echo "FAIL: flock not released after holder death"; exit 1; }
rc="$(run_entrypoint "$OUT_DIR" "after-dead-flock")"
[[ "$rc" -eq 0 ]] || { echo "FAIL: run after dead flock rc=$rc"; cat "$WORK/after-dead-flock.log"; exit 1; }
assert_artifact_tree "$OUT_DIR" "after-dead-flock"
assert_timings_json "$OUT_DIR"

OUT2="$WORK/out-live"
mkdir -p "$OUT2"
HELD_NOTIFY="$WORK/holder-out-lock-held"
rm -f "$HELD_NOTIFY"
export DIFFMAGIC_RUN_OUT_LOCK_HELD_NOTIFY="$HELD_NOTIFY"
(
  bash "$ENTRYPOINT" run acme/demo aaa1111 bbb2222 --out "$OUT2" --prefix holder \
    >"$WORK/holder.log" 2>&1
) &
holder_pid=$!
for _ in $(seq 1 300); do
  [[ -f "$HELD_NOTIFY" && -f "$OUT2/.diffmagic-run.flock" ]] && break
  sleep 0.02
done
[[ -f "$HELD_NOTIFY" ]] || { echo "FAIL: holder never signaled flock"; kill "$holder_pid" 2>/dev/null || true; wait "$holder_pid" 2>/dev/null || true; cat "$WORK/holder.log"; exit 1; }
try_out_flock_nb "$OUT2" && { echo "FAIL: challenger must not take flock while holder runs"; exit 1; }
set +e
bash "$ENTRYPOINT" run acme/demo ccc3333 ddd4444 --out "$OUT2" --prefix challenger \
  >"$WORK/challenger.log" 2>&1
challenger_rc=$?
set -e
wait "$holder_pid" || { echo "FAIL: holder run failed"; cat "$WORK/holder.log"; exit 1; }
[[ "$challenger_rc" -ne 0 ]] || { echo "FAIL: challenger must fail on live flock"; exit 1; }
grep -q 'already writing' "$WORK/challenger.log" || { echo "FAIL: missing collision diagnostic"; cat "$WORK/challenger.log"; exit 1; }
if find "$OUT2" -maxdepth 1 -type d -name 'challenger-*' | grep -q .; then
  echo "FAIL: challenger left partial artifact tree"
  exit 1
fi
if find "$OUT2" -maxdepth 1 -name 'challenger-*.zip' | grep -q .; then
  echo "FAIL: challenger left unexpected zip"
  exit 1
fi
holder_dirs="$(find "$OUT2" -maxdepth 1 -mindepth 1 -type d ! -name '.*' | wc -l | tr -d ' ')"
[[ "$holder_dirs" -eq 1 ]] || { echo "FAIL: expected one artifact dir, got $holder_dirs"; exit 1; }
assert_artifact_tree "$OUT2" "holder"
assert_timings_json "$OUT2"

inject_fail_recover DIFFMAGIC_RUN_FAIL_AFTER_OUT_LOCK fail-lock
inject_fail_recover DIFFMAGIC_RUN_FAIL_AFTER_WORKSPACE fail-workspace
inject_fail_recover DIFFMAGIC_RUN_FAIL_AFTER_MATERIALIZE fail-materialize

echo "entrypoint out-directory flock tests passed"