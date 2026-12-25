#!/usr/bin/env bash
# Shared Diffmagic analysis layout, Java exec, and artifact staging.
set -euo pipefail

: "${DIFFMAGIC_ROOT:?DIFFMAGIC_ROOT is required (Diffmagic tree parent directory)}"
: "${FILES_DIR:?FILES_DIR is required}"
export DIFFMAGIC_FILES_DIR="${DIFFMAGIC_FILES_DIR:-$FILES_DIR}"
export FILES_DIR
: "${PROVENANCE_FILE:?PROVENANCE_FILE is required}"
: "${STAGING_PARENT:?STAGING_PARENT is required}"

SCRIPTS_DIR="${DIFFMAGIC_SCRIPTS_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)}"
WORKSPACE="${DIFFMAGIC_WORKSPACE:-$(dirname "$DIFFMAGIC_ROOT")}"

NOW_MS_CMD=date
now_ms() { "$NOW_MS_CMD" +%s%3N; }

# Optional per-step timing ledger (JSON Lines) consumed by the Docker run
# wrapper to build timings.json. No-op outside Docker.
timing_add() { # name started_ms ended_ms status
  [[ -n "${DIFFMAGIC_TIMINGS_FILE:-}" ]] || return 0
  printf '{"name":"%s","started_ms":%s,"ended_ms":%s,"duration_ms":%s,"status":"%s"}\n' \
    "$1" "$2" "$3" "$(( $3 - $2 ))" "$4" >>"$DIFFMAGIC_TIMINGS_FILE"
}

run_timed() { # name command...
  local name="$1"; shift
  local started ended status
  started="$(now_ms)"
  set +e
  "$@"
  status=$?
  set -e
  ended="$(now_ms)"
  timing_add "$name" "$started" "$ended" "$([ "$status" -eq 0 ] && echo ok || echo failed)"
  return "$status"
}

if [[ ! -x "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release/difft" ]]; then
  echo "::error::Missing Difftastic binary at $DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release/difft" >&2
  exit 1
fi

rm -f "$FILES_DIR"/{lhs.json,rhs.json,result.txt,log.txt,diff_components.json,diff_nodes.json,precomputed_diffs.json}
test -d "$FILES_DIR/lhs" && test -d "$FILES_DIR/rhs"

export PYTHONPATH="${PYTHONPATH:-}${PYTHONPATH:+:}$DIFFMAGIC_ROOT/runtime/python-site-packages"

# Run the analyzer directly on the JVM. The image ships the built jar, its
# dependencies in lib/ and an AppCDS archive, so there is no Maven startup and
# no per-run project copy: the analyzer only writes into FILES_DIR.
diffmagic_maven="$DIFFMAGIC_ROOT/diffmagic/diffmagicmaven"
java_cp=""
java_args=()
if [[ -f "$diffmagic_maven/diffmagicmaven.jar" && -d "$diffmagic_maven/lib" ]]; then
  java_cp="$diffmagic_maven/diffmagicmaven.jar:$diffmagic_maven/lib/*"
  if [[ -f "$diffmagic_maven/app.jsa" ]]; then
    java_args+=(-Xshare:auto "-XX:SharedArchiveFile=$diffmagic_maven/app.jsa")
  fi
elif [[ -s "$diffmagic_maven/cp.txt" ]]; then
  java_cp="$diffmagic_maven/target/classes:$(cat "$diffmagic_maven/cp.txt")"
fi

if [[ -n "$java_cp" ]]; then
  run_timed java java "${java_args[@]}" -cp "$java_cp" Main "$FILES_DIR" "$DIFFMAGIC_ROOT"
else
  # Legacy tree without a resolved classpath: fall back to Maven.
  maven_home="${MAVEN_HOME:-$DIFFMAGIC_ROOT/runtime/apache-maven-3.8.7}"
  export MAVEN_HOME="$maven_home"
  export PATH="$maven_home/bin:$PATH"
  maven_run_root="${DIFFMAGIC_RUN_WORK:-$(mktemp -d)}/maven"
  maven_project="$maven_run_root/diffmagicmaven"
  mkdir -p "$maven_project"
  cp -a "$diffmagic_maven/." "$maven_project/"
  pushd "$maven_project" >/dev/null
  run_timed java mvn -B -q exec:java -Dexec.args="$FILES_DIR $DIFFMAGIC_ROOT"
  popd >/dev/null
fi

export FILES_DIR PROVENANCE_FILE STAGING_PARENT
export MATERIALIZATION_FILE="${MATERIALIZATION_FILE:-}"
export ARTIFACT_PREFIX="${ARTIFACT_PREFIX:-diffmagic}"
export GITFLOW_COMMIT="${GITFLOW_COMMIT:-${GITHUB_SHA:-unknown}}"
export GITFLOW_REF="${GITFLOW_REF:-${GITHUB_REF:-docker}}"

run_timed stage bash "$SCRIPTS_DIR/stage-diffmagic-artifact.sh"