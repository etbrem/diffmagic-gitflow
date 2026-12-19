#!/usr/bin/env bash
# LIN-19: exercise docker/entrypoint.sh for --out collision and stale lock policy.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENTRYPOINT="$ROOT/docker/entrypoint.sh"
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
parser.add_argument("--sleep-sec", type=float, default=0.0)
args, _ = parser.parse_known_args()
time.sleep(max(0.0, args.sleep_sec))
root = Path(args.output_root)
(root / "lhs").mkdir(parents=True, exist_ok=True)
(root / "rhs").mkdir(parents=True, exist_ok=True)
(root / "lhs" / "A.java").write_text("class A {}\n", encoding="utf-8")
(root / "rhs" / "A.java").write_text("class B {}\n", encoding="utf-8")
print('{"source_repository":"acme/demo","mode":"changed-files"}')
PY
chmod +x "$STUB_SCRIPTS/materialize-public-git.py"

cat >"$STUB_SCRIPTS/materialize-public-git-slow.py" <<'PY'
#!/usr/bin/env python3
import subprocess
import sys
import time
from pathlib import Path

time.sleep(3.0)
real = Path(__file__).with_name("materialize-public-git.py.bak")
raise SystemExit(subprocess.call([sys.executable, str(real), *sys.argv[1:]]))
PY
chmod +x "$STUB_SCRIPTS/materialize-public-git-slow.py"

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
  echo "entrypoint-$out" >"$files/$out"
done
exit 0
MVN
chmod +x "$MAVEN_BIN/mvn"

export DIFFMAGIC_HOME DIFFMAGIC_ROOT DIFFMAGIC_SCRIPTS_DIR="$STUB_SCRIPTS" DIFFMAGIC_PRIV_DROP=1
export DIFFMAGIC_REPO_CACHE="$WORK/cache/repos"
export MAVEN_HOME="$DIFFMAGIC_ROOT/runtime/apache-maven-3.8.7"
export PATH="$MAVEN_HOME/bin:$PATH"
export DIFFMAGIC_RUN_OUT_LOCK_STALE_SEC=1

run_entrypoint() {
  local out="$1"
  local run_tag="$2"
  local log="$WORK/${run_tag}.log"
  set +e
  bash "$ENTRYPOINT" run acme/demo deadbeef deadbeef2 --out "$out" --prefix "$run_tag" \
    >"$log" 2>&1
  local rc=$?
  set -e
  printf '%s' "$rc"
}

cp "$STUB_SCRIPTS/materialize-public-git.py" "$STUB_SCRIPTS/materialize-public-git.py.bak"

OUT_DIR="$WORK/out"
mkdir -p "$OUT_DIR"
LOCK="$OUT_DIR/.diffmagic-run.lock"
mkdir -p "$LOCK"
printf '99999999\n' >"$LOCK/pid"
date +%s >"$LOCK/started_epoch"
touch "$LOCK/ready"
sleep 2
rc="$(run_entrypoint "$OUT_DIR" "stale-recover")"
[[ "$rc" -eq 0 ]] || { echo "FAIL: stale lock recovery expected success, rc=$rc"; cat "$WORK/stale-recover.log"; exit 1; }
[[ ! -d "$LOCK" ]] || { echo "FAIL: lock not cleared after run"; exit 1; }

artifact_dir="$(find "$OUT_DIR" -maxdepth 1 -mindepth 1 -type d ! -name '.*' | head -n1)"
[[ -f "$OUT_DIR/timings.json" && -f "$artifact_dir/manifest.json" && -f "$artifact_dir/outputs/lhs.json" ]] \
  || { echo "FAIL: partial artifact after stale recovery"; exit 1; }
zip_count="$(find "$OUT_DIR" -maxdepth 1 -name '*.zip' | wc -l | tr -d ' ')"
[[ "$zip_count" -eq 1 ]] || { echo "FAIL: expected one zip, got $zip_count"; exit 1; }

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
  [[ -f "$HELD_NOTIFY" && -f "$OUT2/.diffmagic-run.lock/owner" ]] && break
  sleep 0.02
done
[[ -f "$HELD_NOTIFY" ]] || {
  echo "FAIL: holder never signaled output-lock acquisition"
  kill "$holder_pid" 2>/dev/null || true
  wait "$holder_pid" 2>/dev/null || true
  cat "$WORK/holder.log"
  exit 1
}
set +e
bash "$ENTRYPOINT" run acme/demo ccc3333 ddd4444 --out "$OUT2" --prefix challenger \
  >"$WORK/challenger.log" 2>&1
challenger_rc=$?
set -e
wait "$holder_pid" || { echo "FAIL: holder run failed"; cat "$WORK/holder.log"; exit 1; }
[[ "$challenger_rc" -ne 0 ]] || { echo "FAIL: challenger must fail on live lock"; exit 1; }
grep -q 'already writing' "$WORK/challenger.log" || {
  echo "FAIL: missing collision diagnostic"
  cat "$WORK/challenger.log"
  exit 1
}
[[ -f "$OUT2/timings.json" ]] || { echo "FAIL: holder missing timings"; exit 1; }
if find "$OUT2" -maxdepth 1 -type d -name 'challenger-*' | grep -q .; then
  echo "FAIL: challenger left partial artifact tree"
  exit 1
fi
zip_path="$(find "$OUT2" -maxdepth 1 -name 'holder-*.zip' | head -n1)"
[[ -n "$zip_path" ]] || { echo "FAIL: holder zip missing"; exit 1; }
unzip -t "$zip_path" >/dev/null

OUT_FAIL="$WORK/out-fail-lock"
mkdir -p "$OUT_FAIL"
set +e
DIFFMAGIC_RUN_FAIL_AFTER_OUT_LOCK=1 \
  bash "$ENTRYPOINT" run acme/demo eeEEee ffFFff --out "$OUT_FAIL" --prefix fail-lock \
  >"$WORK/fail-lock.log" 2>&1
fail_rc=$?
set -e
unset DIFFMAGIC_RUN_FAIL_AFTER_OUT_LOCK
[[ "$fail_rc" -ne 0 ]] || { echo "FAIL: expected failure after lock hook"; exit 1; }
[[ ! -d "$OUT_FAIL/.diffmagic-run.lock" ]] || {
  echo "FAIL: output lock left behind after fail-after-lock"
  exit 1
}
rc="$(run_entrypoint "$OUT_FAIL" "recover-after-fail-lock")"
[[ "$rc" -eq 0 ]] || {
  echo "FAIL: expected recovery run success, rc=$rc"
  cat "$WORK/recover-after-fail-lock.log"
  exit 1
}

install -m 0755 "$STUB_SCRIPTS/materialize-public-git.py.bak" "$STUB_SCRIPTS/materialize-public-git.py"

echo "entrypoint out-directory collision tests passed (stale recovery + live lock deny)"