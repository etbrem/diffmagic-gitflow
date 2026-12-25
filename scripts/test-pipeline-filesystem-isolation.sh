#!/usr/bin/env bash
# LIN-19: overlapping pipeline processes with barriers; failure must not disturb a sibling.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPTS_DIR="$ROOT/scripts"
BARRIER="$(mktemp -d)"
A_WORK="$(mktemp -d)"
B_WORK="$(mktemp -d)"
trap 'rm -rf "$BARRIER" "$A_WORK" "$B_WORK"' EXIT

prepare_tree() {
  local tag="$1" work="$2"
  local root="$work/Diffmagic" files="$work/Files"
  mkdir -p "$files/lhs" "$files/rhs" "$root/diffmagic/diffmagicmaven" \
    "$root/difftastic_for_diffmagic/target/release"
  printf '#!/bin/sh\n' >"$root/difftastic_for_diffmagic/target/release/difft"
  chmod +x "$root/difftastic_for_diffmagic/target/release/difft"
  printf '#!/bin/sh\n' >"$root/difftastic_for_diffmagic/diffmagic.sh"
  chmod +x "$root/difftastic_for_diffmagic/diffmagic.sh"
  echo "lhs-$tag" >"$files/lhs/App.java"
  echo "rhs-$tag" >"$files/rhs/App.java"
  echo "prove $tag" >"$work/provenance.txt"
  echo '{"source_repository":"acme/demo"}' >"$work/materialization.json"
  mkdir -p "$work/staging"
}

write_mvn_barrier() {
  local tag="$1" work="$2" release_var="$3"
  local files="$work/Files"
  local maven_bin="$work/Diffmagic/runtime/apache-maven-3.8.7/bin"
  mkdir -p "$maven_bin"
  cat >"$maven_bin/mvn" <<MVN
#!/usr/bin/env bash
echo "\$\$" >"$BARRIER/${tag}.pid"
touch "$BARRIER/${tag}.ready"
while [ ! -f "$BARRIER/$release_var" ]; do sleep 0.01; done
echo busy >"$BARRIER/${tag}.active"
for out in lhs.json rhs.json result.txt log.txt diff_components.json diff_nodes.json precomputed_diffs.json; do
  echo "mvn-${tag}-\$out" >"$files/\$out"
done
sleep 0.35
rm -f "$BARRIER/${tag}.active"
exit 0
MVN
  chmod +x "$maven_bin/mvn"
  echo "$maven_bin"
}

run_pipeline() {
  local tag="$1" work="$2"
  local root="$work/Diffmagic" files="$work/Files"
  local maven_bin
  maven_bin="$(write_mvn_barrier "$tag" "$work" "${tag}.release")"
  (
    export DIFFMAGIC_ROOT="$root" FILES_DIR="$files" DIFFMAGIC_FILES_DIR="$files"
    export PROVENANCE_FILE="$work/provenance.txt" STAGING_PARENT="$work/staging"
    export MATERIALIZATION_FILE="$work/materialization.json"
    export DIFFMAGIC_SCRIPTS_DIR="$SCRIPTS_DIR" ARTIFACT_PREFIX="$tag"
    export MAVEN_HOME="$work/Diffmagic/runtime/apache-maven-3.8.7"
    export DIFFMAGIC_SKIP_TECHNION_SYMLINK=1
    export DIFFMAGIC_OUTPUT_FILE="$work/staging-output.env"
    export PATH="$maven_bin:$PATH"
    bash "$SCRIPTS_DIR/diffmagic-pipeline.sh" >"$work/log.txt" 2>&1
  )
}

fail_mvn_barrier() {
  local tag="$1" work="$2"
  local files="$work/Files"
  local maven_bin="$work/Diffmagic/runtime/apache-maven-3.8.7/bin"
  mkdir -p "$maven_bin"
  cat >"$maven_bin/mvn" <<MVN
#!/usr/bin/env bash
echo "\$\$" >"$BARRIER/${tag}.pid"
touch "$BARRIER/${tag}.ready"
while [ ! -f "$BARRIER/${tag}.release" ]; do sleep 0.01; done
touch "$BARRIER/${tag}.cleanup_ran"
# Simulate pipeline start cleanup touching only this run's FILES_DIR.
rm -f "$files"/{lhs.json,rhs.json,result.txt,log.txt,diff_components.json,diff_nodes.json,precomputed_diffs.json}
echo "stale" >"$files/lhs.json"
exit 1
MVN
  chmod +x "$maven_bin/mvn"
}

# --- Scenario 1: concurrent success with proved overlap -----------------------------
prepare_tree a "$A_WORK"
prepare_tree b "$B_WORK"
run_pipeline a "$A_WORK" &
pa=$!
run_pipeline b "$B_WORK" &
pb=$!

for _ in $(seq 1 600); do
  [[ -f "$BARRIER/a.ready" && -f "$BARRIER/b.ready" ]] && break
  sleep 0.01
done
[[ -f "$BARRIER/a.ready" && -f "$BARRIER/b.ready" ]] || { echo "FAIL: workers never reached ready"; exit 1; }
[[ "$(cat "$BARRIER/a.pid")" != "$(cat "$BARRIER/b.pid")" ]] || { echo "FAIL: same pid"; exit 1; }

touch "$BARRIER/a.release" "$BARRIER/b.release"
overlap=0
for _ in $(seq 1 300); do
  if [[ -f "$BARRIER/a.active" && -f "$BARRIER/b.active" ]]; then
    overlap=1
    break
  fi
  sleep 0.01
done
[[ "$overlap" = 1 ]] || { echo "FAIL: no concurrent overlap after release"; exit 1; }

wait "$pa"; pa_rc=$?
wait "$pb"; pb_rc=$?
[[ "$pa_rc" -eq 0 && "$pb_rc" -eq 0 ]] || {
  echo "FAIL: pipeline exit pa=$pa_rc pb=$pb_rc"
  echo "--- a log ---"; tail -5 "$A_WORK/log.txt" 2>/dev/null || true
  echo "--- b log ---"; tail -5 "$B_WORK/log.txt" 2>/dev/null || true
  exit 1
}
[[ "$(cat "$A_WORK/Files/lhs.json")" == "mvn-a-lhs.json" ]]
[[ "$(cat "$B_WORK/Files/lhs.json")" == "mvn-b-lhs.json" ]]

art_b="$(find "$B_WORK/staging" -maxdepth 1 -mindepth 1 -type d ! -name '.lock-*' ! -name '.*' | head -n1)"
[[ -n "$art_b" ]] || { echo "FAIL: missing B artifact directory"; exit 1; }
rm -f "$BARRIER"/*.release "$BARRIER"/*.ready "$BARRIER"/*.active "$BARRIER"/*.pid "$BARRIER"/*.cleanup_ran

# --- Scenario 2: A fails and runs cleanup while B is still blocked in mvn -------------
C_WORK="$(mktemp -d)"
D_WORK="$(mktemp -d)"
trap 'rm -rf "$BARRIER" "$A_WORK" "$B_WORK" "$C_WORK" "$D_WORK"' EXIT

prepare_tree c "$C_WORK"
prepare_tree d "$D_WORK"
fail_mvn_barrier fail "$C_WORK"
echo "sentinel-b-prove" >"$D_WORK/provenance.txt"
echo "keep" >"$D_WORK/Files/sentinel.json"
echo "untouched" >"$D_WORK/sentinel.marker"

run_pipeline d "$D_WORK" &
pd=$!
for _ in $(seq 1 600); do
  [[ -f "$BARRIER/d.ready" ]] && break
  sleep 0.01
done
[[ -f "$BARRIER/d.ready" ]] || { echo "FAIL: D did not reach barrier"; tail -3 "$D_WORK/log.txt"; exit 1; }
[[ ! -f "$BARRIER/d.release" ]] || { echo "FAIL: D released too early"; exit 1; }

set +e
(
  export DIFFMAGIC_ROOT="$C_WORK/Diffmagic" FILES_DIR="$C_WORK/Files" DIFFMAGIC_FILES_DIR="$C_WORK/Files"
  export PROVENANCE_FILE="$C_WORK/provenance.txt" STAGING_PARENT="$C_WORK/staging"
  export MATERIALIZATION_FILE="$C_WORK/materialization.json" DIFFMAGIC_SCRIPTS_DIR="$SCRIPTS_DIR"
  export ARTIFACT_PREFIX=fail MAVEN_HOME="$C_WORK/Diffmagic/runtime/apache-maven-3.8.7"
  export DIFFMAGIC_SKIP_TECHNION_SYMLINK=1
  export PATH="$C_WORK/Diffmagic/runtime/apache-maven-3.8.7/bin:$PATH"
  touch "$BARRIER/fail.release"
  bash "$SCRIPTS_DIR/diffmagic-pipeline.sh" >"$C_WORK/log.txt" 2>&1
)
fail_rc=$?
set -e
[[ "$fail_rc" -ne 0 ]] || { echo "FAIL: expected failing pipeline to exit non-zero"; exit 1; }
[[ -f "$BARRIER/fail.cleanup_ran" ]] || { echo "FAIL: failing run never reached cleanup barrier"; exit 1; }
[[ -f "$BARRIER/d.ready" ]] || { echo "FAIL: D lost ready state during A failure"; exit 1; }
[[ ! -f "$BARRIER/d.active" ]] || true

[[ "$(cat "$D_WORK/provenance.txt")" == "sentinel-b-prove" ]]
[[ "$(cat "$D_WORK/sentinel.marker")" == "untouched" ]]
[[ "$(cat "$D_WORK/Files/sentinel.json")" == "keep" ]]

touch "$BARRIER/d.release"
wait "$pd"
[[ "$(cat "$D_WORK/Files/lhs.json")" == "mvn-d-lhs.json" ]]
art_d="$(find "$D_WORK/staging" -maxdepth 1 -mindepth 1 -type d ! -name '.lock-*' ! -name '.*' | head -n1)"
grep -q 'mvn-d-' "$art_d/outputs/lhs.json"

echo "pipeline filesystem isolation tests passed"