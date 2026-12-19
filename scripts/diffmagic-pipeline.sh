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

mkdir -p "$DIFFMAGIC_ROOT/difftastic_for_diffmagic" "$DIFFMAGIC_ROOT/diffmagic"
if [[ ! -L "$DIFFMAGIC_ROOT/difftastic" ]]; then
  ln -sfn difftastic_for_diffmagic "$DIFFMAGIC_ROOT/difftastic"
fi
if [[ ! -x "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release/difft" ]]; then
  echo "::error::Missing Difftastic binary at $DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release/difft" >&2
  exit 1
fi
chmod +x "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/diffmagic.sh" 2>/dev/null || true
# Legacy Rust JSON path: only refresh the Technion symlink when env dirs are unset.
if [[ -z "${DIFFMAGIC_SKIP_TECHNION_SYMLINK:-}" ]] \
  && [[ "${DIFFMAGIC_FILES_DIR:-$FILES_DIR}" = "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/Files" ]]; then
  sudo mkdir -p /mnt/c/Users/Bitroix/Desktop/Technion/Diff 2>/dev/null \
    || mkdir -p /mnt/c/Users/Bitroix/Desktop/Technion/Diff
  sudo ln -sfn "$DIFFMAGIC_ROOT/difftastic" /mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic 2>/dev/null \
    || ln -sfn "$DIFFMAGIC_ROOT/difftastic" /mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic
fi

rm -f "$FILES_DIR"/{lhs.json,rhs.json,result.txt,log.txt,diff_components.json,diff_nodes.json,precomputed_diffs.json}
test -d "$FILES_DIR/lhs" && test -d "$FILES_DIR/rhs"

maven_home="${MAVEN_HOME:-$DIFFMAGIC_ROOT/runtime/apache-maven-3.8.7}"
export MAVEN_HOME="$maven_home"
export PATH="$maven_home/bin:$PATH"
export PYTHONPATH="${PYTHONPATH:-}${PYTHONPATH:+:}$DIFFMAGIC_ROOT/runtime/python-site-packages"

pushd "$DIFFMAGIC_ROOT/diffmagic/diffmagicmaven" >/dev/null
run_timed java mvn -B -q exec:java
popd >/dev/null

export FILES_DIR PROVENANCE_FILE STAGING_PARENT
export MATERIALIZATION_FILE="${MATERIALIZATION_FILE:-}"
export ARTIFACT_PREFIX="${ARTIFACT_PREFIX:-diffmagic}"
export GITFLOW_COMMIT="${GITFLOW_COMMIT:-${GITHUB_SHA:-unknown}}"
export GITFLOW_REF="${GITFLOW_REF:-${GITHUB_REF:-docker}}"

run_timed stage bash "$SCRIPTS_DIR/stage-diffmagic-artifact.sh"