#!/usr/bin/env bash
# LIN-19: two overlapping pipeline processes with barriers; failure isolation.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPTS_DIR="$ROOT/scripts"
BARRIER="$(mktemp -d)"
A_WORK="$(mktemp -d)"
B_WORK="$(mktemp -d)"
FAIL_WORK="$(mktemp -d)"
trap 'rm -rf "$BARRIER" "$A_WORK" "$B_WORK" "$FAIL_WORK"' EXIT

GO="$BARRIER/go"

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
  local tag="$1" work="$2"
  local files="$work/Files"
  local maven_bin="$work/Diffmagic/runtime/apache-maven-3.8.7/bin"
  mkdir -p "$maven_bin"
  cat >"$maven_bin/mvn" <<MVN
#!/usr/bin/env bash
echo "\$\$" >"$BARRIER/${tag}.pid"
touch "$BARRIER/${tag}.ready"
while [ ! -f "$GO" ]; do sleep 0.01; done
echo busy >"$BARRIER/${tag}.active"
for out in lhs.json rhs.json result.txt log.txt diff_components.json diff_nodes.json precomputed_diffs.json; do
  echo "mvn-${tag}-\$out" >"$files/\$out"
done
sleep 0.25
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
  maven_bin="$(write_mvn_barrier "$tag" "$work")"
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

touch "$GO"
overlap=0
for _ in $(seq 1 200); do
  if [[ -f "$BARRIER/a.active" && -f "$BARRIER/b.active" ]]; then
    overlap=1
    break
  fi
  sleep 0.01
done
[[ "$overlap" = 1 ]] || { echo "FAIL: no concurrent overlap after go"; exit 1; }

wait "$pa" && wait "$pb"

[[ "$(cat "$A_WORK/Files/lhs.json")" == "mvn-a-lhs.json" ]]
[[ "$(cat "$B_WORK/Files/lhs.json")" == "mvn-b-lhs.json" ]]

art_a="$(find "$A_WORK/staging" -maxdepth 1 -mindepth 1 -type d ! -name '.lock-*' ! -name '.*' | head -n1)"
art_b="$(find "$B_WORK/staging" -maxdepth 1 -mindepth 1 -type d ! -name '.lock-*' ! -name '.*' | head -n1)"
grep -q 'mvn-a-' "$art_a/outputs/lhs.json"
grep -q 'mvn-b-' "$art_b/outputs/lhs.json"

# Failed run does not disturb a completed sibling artifact file on disk.
prepare_tree fail "$FAIL_WORK"
fail_mvn="$FAIL_WORK/Diffmagic/runtime/apache-maven-3.8.7/bin"
mkdir -p "$fail_mvn"
printf '#!/bin/sh\nexit 1\n' >"$fail_mvn/mvn"
chmod +x "$fail_mvn/mvn"
set +e
(
  export DIFFMAGIC_ROOT="$FAIL_WORK/Diffmagic" FILES_DIR="$FAIL_WORK/Files" DIFFMAGIC_FILES_DIR="$FAIL_WORK/Files"
  export PROVENANCE_FILE="$FAIL_WORK/provenance.txt" STAGING_PARENT="$FAIL_WORK/staging"
  export MATERIALIZATION_FILE="$FAIL_WORK/materialization.json" DIFFMAGIC_SCRIPTS_DIR="$SCRIPTS_DIR"
  export ARTIFACT_PREFIX=fail MAVEN_HOME="$FAIL_WORK/Diffmagic/runtime/apache-maven-3.8.7"
  export DIFFMAGIC_SKIP_TECHNION_SYMLINK=1 PATH="$fail_mvn:$PATH"
  bash "$SCRIPTS_DIR/diffmagic-pipeline.sh"
) >/dev/null 2>&1
fail_rc=$?
set -e
[[ "$fail_rc" -ne 0 ]]
[[ "$(cat "$art_b/outputs/lhs.json")" == "mvn-b-lhs.json" ]]

echo "pipeline filesystem isolation tests passed"