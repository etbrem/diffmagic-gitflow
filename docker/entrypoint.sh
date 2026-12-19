#!/usr/bin/env bash
set -euo pipefail

DIFFMAGIC_HOME="${DIFFMAGIC_HOME:-/opt/diffmagic}"
DIFFMAGIC_ROOT="${DIFFMAGIC_ROOT:-$DIFFMAGIC_HOME/Diffmagic}"
SCRIPTS_DIR="${DIFFMAGIC_SCRIPTS_DIR:-$DIFFMAGIC_HOME/scripts}"
DIFFTASTIC_SHA="${DIFFTASTIC_SHA:-c83b1885c57b4fa3ff568e78a789f1ec072904dd}"
JAVA_SHA="${JAVA_SHA:-aa35f2546c879a247102c7b7365a818cab32f572}"
FILES_RUNTIME="${DIFFMAGIC_ROOT}/difftastic_for_diffmagic/Files"
WORKSPACE_ROOT="${DIFFMAGIC_HOME}/workspace"
TECHNION_DIFF="${DIFFMAGIC_TECHNION_SYMLINK:-/mnt/c/Users/Bitroix/Desktop/Technion/Diff}"

drop_privileges_if_root() {
  if [ "$(id -u)" != 0 ] || [ "${DIFFMAGIC_PRIV_DROP:-}" = "1" ]; then
    return 0
  fi
  local uid gid
  uid="${PUID:-}"
  gid="${PGID:-}"
  if [ -z "$uid" ] && [ -e /data ]; then uid="$(stat -c '%u' /data)"; fi
  if [ -z "$gid" ] && [ -e /data ]; then gid="$(stat -c '%g' /data)"; fi
  uid="${uid:-10001}"
  gid="${gid:-10001}"
  if [ "$uid" = "0" ] && [ -z "${PUID:-}" ]; then uid="10001"; gid="10001"; fi
  if [ "$(id -u)" = "$uid" ]; then
    export DIFFMAGIC_PRIV_DROP=1
    return
  fi
  install -d -m 0775 -o "$uid" -g "$gid" /data /cache/repos "$WORKSPACE_ROOT" "$FILES_RUNTIME" "$TECHNION_DIFF" || true
  install -d -m 0775 -o "$uid" -g "$gid" "${HOME:-/opt/diffmagic/var/home}/.m2" 2>/dev/null || install -d -m 0777 "${HOME:-/opt/diffmagic/var/home}/.m2"
  export DIFFMAGIC_PRIV_DROP=1
  exec gosu "${uid}:${gid}" env HOME="${HOME:-/opt/diffmagic/var/home}" DIFFMAGIC_PRIV_DROP=1 /usr/local/bin/diffmagic "$@"
}

if [ "$(id -u)" = 0 ]; then
  ln -sfn difftastic_for_diffmagic "$DIFFMAGIC_ROOT/difftastic" 2>/dev/null || true
  install -d -m 0777 "$TECHNION_DIFF" 2>/dev/null || true
  ln -sfn "$DIFFMAGIC_ROOT/difftastic" "$TECHNION_DIFF/difftastic" 2>/dev/null || true
fi
drop_privileges_if_root "$@"

usage() {
  cat <<'EOF'
Usage:
  diffmagic run <repo> <before-sha> <after-sha> --out DIR [--prefix NAME]
  diffmagic run-upload --lhs DIR --rhs DIR --out DIR [--prefix NAME] [--source-id ID]
  diffmagic serve [--port PORT] [--data DIR] [--host HOST]
  diffmagic mcp [--data DIR]
  diffmagic version

Environment:
  PUID/PGID     User for run/serve (default: ownership of /data, else 10001)
  DIFFMAGIC_REPO_CACHE  Git clone cache (default: /cache/repos)
EOF
}

cmd_version() {
  cat <<EOF
diffmagic docker phase 1
difftastic_source_sha=$DIFFTASTIC_SHA
java_source_sha=$JAVA_SHA
maven_version=3.8.7
rust_version=1.75.0
networkx_version=2.8.8
java_runtime=$(java -version 2>&1 | head -n 1)
difft_version=$("$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release/difft" --version 2>&1 | head -n 1)
EOF
}

parse_repo() {
  local value="$1"
  value="${value#https://github.com/}"
  value="${value%.git}"
  if [[ ! "$value" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]]; then
    echo "Invalid repository: $1 (expected OWNER/REPO or https://github.com/OWNER/REPO)" >&2
    exit 1
  fi
  printf '%s' "$value"
}

now_ms() { date +%s%3N; }

# Append one completed pipeline step to the run's step ledger (JSON Lines).
# The ledger is turned into <out>/timings.json when the run finishes and is
# also streamed to the run log so timings survive a crashed run.
record_step() { # name started_ms ended_ms status
  printf '{"name":%s,"started_ms":%s,"ended_ms":%s,"duration_ms":%s,"status":%s}\n' \
    "$(json_string "$1")" "$2" "$3" "$(( $3 - $2 ))" "$(json_string "$4")" \
    >>"$STEPS_FILE"
  echo "[timing] $1 $4 $(( $3 - $2 ))ms"
}

json_string() {
  printf '"%s"' "$(printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g')"
}

begin_step() {
  CURRENT_STEP="$1"
  CURRENT_STEP_STARTED_MS="$(now_ms)"
  echo "[step] $1 start"
}

end_step() { # [status]
  local status="${1:-ok}"
  if [ -n "${CURRENT_STEP:-}" ]; then
    record_step "$CURRENT_STEP" "$CURRENT_STEP_STARTED_MS" "$(now_ms)" "$status"
    CURRENT_STEP=""
  fi
}

on_step_error() {
  local rc=$?
  end_step failed
  return $rc
}

run_exit_cleanup() { # EXIT trap: always leave a timings.json behind, then clean up
  local rc=$?
  trap - EXIT
  if [ -n "${STEPS_FILE:-}" ] && [ -f "$STEPS_FILE" ] && [ -n "${RUN_OUT:-}" ]; then
    mkdir -p "$RUN_OUT" 2>/dev/null || true
    if [ ! -f "$RUN_OUT/timings.json" ]; then
      write_timings "$RUN_OUT" "${RUN_STARTED_MS:-0}" || true
    fi
  fi
  rm -rf "${RUN_WORK:-}" 2>/dev/null || true
  if [ -n "${RUN_OUT_FLOCK_OWNED:-}" ] && [ -n "${RUN_OUT_FLOCK_FD:-}" ]; then
    if [ -f "${SCRIPTS_DIR:-}/diffmagic-directory-lock.sh" ]; then
      # shellcheck disable=SC1091
      source "${SCRIPTS_DIR}/diffmagic-directory-lock.sh"
      diffmagic_flock_release_fd "$RUN_OUT_FLOCK_FD" || true
    fi
    RUN_OUT_FLOCK_OWNED=""
  fi
  return "$rc"
}

write_timings() { # out_dir started_ms
  local dst="$1/timings.json"
  python3 - "$STEPS_FILE" "$2" "$dst" <<'PY'
import json
import sys

steps_path, started_raw, dst = sys.argv[1], sys.argv[2], sys.argv[3]
started = int(started_raw)
steps = []
try:
    with open(steps_path, encoding="utf-8") as handle:
        for line in handle:
            line = line.strip()
            if line:
                steps.append(json.loads(line))
except OSError:
    pass
ended = steps[-1]["ended_ms"] if steps else started
doc = {
    "schema_version": 1,
    "started_ms": started,
    "finished_ms": ended,
    "total_ms": ended - started,
    "steps": steps,
}
with open(dst, "w", encoding="utf-8") as handle:
    json.dump(doc, handle, indent=2)
    handle.write("\n")
PY
  local detail
  detail="$(dirname "$STEPS_FILE")/timings_detail.jsonl"
  if [ -f "$detail" ]; then
    cp "$detail" "$1/timings_detail.jsonl" 2>/dev/null &&
      echo "[timing] detail $(wc -l < "$1/timings_detail.jsonl" | tr -d ' ') events -> $1/timings_detail.jsonl" || true
  fi
  echo "[timing] total $(( $(now_ms) - $2 ))ms -> $dst"
}

cmd_run() {
  local repo="" before="" after="" out="" prefix="diffmagic"
  if [[ $# -lt 4 ]]; then
    usage >&2
    exit 1
  fi
  repo="$(parse_repo "$1")"
  before="$2"
  after="$3"
  shift 3
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --out) out="$2"; shift 2 ;;
      --prefix) prefix="$2"; shift 2 ;;
      *) echo "Unknown option: $1" >&2; exit 1 ;;
    esac
  done
  [[ -n "$out" ]] || { echo "--out DIR is required" >&2; exit 1; }

  run_begin "$out"

  local materialization="$RUN_WORK/materialization.json"
  begin_step materialize
  python3 "$SCRIPTS_DIR/materialize-public-git.py" \
    --source-repository "$repo" \
    --before "$before" \
    --after "$after" \
    --output-root "$RUN_FILES" \
    --cache-root "${DIFFMAGIC_REPO_CACHE:-/cache/repos}" \
    >"$materialization"
  end_step
  if [[ -n "${DIFFMAGIC_RUN_FAIL_AFTER_MATERIALIZE:-}" ]]; then
    echo "diffmagic run failed after materialize (test hook)" >&2
    exit 1
  fi

  local provenance="$RUN_WORK/installation-provenance.txt"
  begin_step provenance
  {
    echo "## Source revisions"
    echo "Difftastic: $DIFFTASTIC_SHA"
    echo "Java/JDT: $JAVA_SHA"
    echo "Gitflow: docker-local"
    echo "Repository: $repo"
    echo "Before: $before"
    echo "After: $after"
    echo "## Toolchain"
    java -version 2>&1
    mvn -version
    python3 --version
  } >"$provenance"
  end_step

  run_pipeline "$prefix" "$provenance" "$materialization"
  run_finish
}

# Shared run lifecycle (D-012): output flock, workspace, step ledger and EXIT
# cleanup used by both repository runs (cmd_run) and upload runs
# (cmd_run_upload).
run_begin() { # out
  local out="$1"
  # shellcheck source=../scripts/diffmagic-directory-lock.sh
  source "$SCRIPTS_DIR/diffmagic-directory-lock.sh"
  mkdir -p "$out"
  local out_flock="$out/.diffmagic-run.flock"
  local out_flock_fd=8
  diffmagic_flock_reject_legacy_dir_lock "$out/.diffmagic-run.lock" "docker run --out" || exit 1
  diffmagic_flock_open_fd "$out_flock" "$out_flock_fd"
  if ! diffmagic_flock_try_exclusive "$out_flock_fd"; then
    diffmagic_flock_release_fd "$out_flock_fd"
    echo "Another diffmagic run is already writing to --out $out (lock: $out_flock). Use a different directory or wait." >&2
    exit 1
  fi
  RUN_OUT="$out"
  RUN_OUT_FLOCK_FD="$out_flock_fd"
  RUN_OUT_FLOCK_FILE="$out_flock"
  RUN_OUT_FLOCK_OWNED=1
  trap 'run_exit_cleanup' EXIT
  trap on_step_error ERR
  if [[ -n "${DIFFMAGIC_RUN_FAIL_AFTER_OUT_LOCK:-}" ]]; then
    echo "diffmagic run failed after output lock (test hook)" >&2
    exit 1
  fi
  RUN_STARTED_MS="$(now_ms)"
  DIFFMAGIC_FLOCK_PAUSE_FILE="${DIFFMAGIC_RUN_OUT_LOCK_INIT_PAUSE_FILE:-}"
  diffmagic_flock_pause_if_requested
  if [[ -n "${DIFFMAGIC_RUN_OUT_LOCK_HELD_NOTIFY:-}" ]]; then
    touch "${DIFFMAGIC_RUN_OUT_LOCK_HELD_NOTIFY}"
  fi

  RUN_WORK="$(mktemp -d "$WORKSPACE_ROOT/run.XXXXXX")"
  if [[ -n "${DIFFMAGIC_RUN_FAIL_AFTER_WORKSPACE:-}" ]]; then
    echo "diffmagic run failed after workspace (test hook)" >&2
    exit 1
  fi
  RUN_FILES="$RUN_WORK/Files"
  mkdir -p "$RUN_FILES/lhs" "$RUN_FILES/rhs"

  # Globals (not locals) so the EXIT trap can still write timings for a
  # run that failed before finishing.
  STEPS_FILE="$RUN_WORK/steps.jsonl"
  : >"$STEPS_FILE"
  CURRENT_STEP=""
  CURRENT_STEP_STARTED_MS=""
}

run_pipeline() { # prefix provenance materialization
  export DIFFMAGIC_ROOT FILES_DIR="$RUN_FILES" DIFFMAGIC_FILES_DIR="$RUN_FILES" PROVENANCE_FILE="$2"
  export STAGING_PARENT="$RUN_WORK/staging" MATERIALIZATION_FILE="$3"
  export ARTIFACT_PREFIX="$1" GITFLOW_COMMIT="docker" GITFLOW_REF="refs/heads/docker"
  export DIFFTASTIC_REVISION="$DIFFTASTIC_SHA" JAVA_REVISION="$JAVA_SHA"
  export DIFFMAGIC_OUTPUT_FILE="$RUN_WORK/staging-output.env"
  export DIFFMAGIC_SCRIPTS_DIR="$SCRIPTS_DIR" DIFFMAGIC_RUN_URL="local"
  export DIFFMAGIC_TIMINGS_FILE="$STEPS_FILE"

  bash "$SCRIPTS_DIR/diffmagic-pipeline.sh"
  # shellcheck disable=SC1090
  source "$RUN_WORK/staging-output.env"
}

run_finish() {
  begin_step package
  cp -a "$artifact_path" "$RUN_OUT/"
  (cd "$artifact_path" && zip -rq "$RUN_OUT/${artifact_name}.zip" .)
  echo "Artifact: $artifact_name"
  echo "Directory: $RUN_OUT/$artifact_name"
  echo "Zip: $RUN_OUT/${artifact_name}.zip"
  end_step

  write_timings "$RUN_OUT" "$RUN_STARTED_MS"
  trap - ERR
  trap - EXIT
  rm -rf "$RUN_WORK"
  diffmagic_flock_release_fd "${RUN_OUT_FLOCK_FD:-8}"
  RUN_OUT_FLOCK_OWNED=""
}

upload_fail() {
  echo "run-upload: $*" >&2
  exit 1
}

validate_upload_roots() { # lhs rhs out
  local lhs_real rhs_real out_real
  [[ -d "$1" ]] || upload_fail "--lhs is not a directory: $1"
  [[ -d "$2" ]] || upload_fail "--rhs is not a directory: $2"
  lhs_real="$(realpath -e "$1")"
  rhs_real="$(realpath -e "$2")"
  out_real="$(realpath -e "$3" 2>/dev/null || realpath -m "$3")"
  [[ "$lhs_real" != "$rhs_real" ]] || upload_fail "--lhs and --rhs must be different directories"
  case "$lhs_real/" in "$rhs_real/"*) upload_fail "--lhs and --rhs must not overlap" ;; esac
  case "$rhs_real/" in "$lhs_real/"*) upload_fail "--lhs and --rhs must not overlap" ;; esac
  # Hosted queue layout (CONTRACT.md): <out>/inputs/{lhs,rhs} beside normal run artifacts.
  if [[ "$lhs_real" == "$out_real/inputs/lhs" && "$rhs_real" == "$out_real/inputs/rhs" ]]; then
    return 0
  fi
  case "$out_real/" in "$lhs_real/"*|"$rhs_real/"*) upload_fail "--out must not be inside --lhs or --rhs" ;; esac
  case "$lhs_real/" in "$out_real/"*) upload_fail "--lhs must not be inside --out" ;; esac
  case "$rhs_real/" in "$out_real/"*) upload_fail "--rhs must not be inside --out" ;; esac
}

cmd_run_upload() {
  local lhs="" rhs="" out="" prefix="diffmagic" source_id="local"
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --lhs|--rhs|--out|--prefix|--source-id)
        [[ $# -ge 2 ]] || { echo "Missing value for $1" >&2; exit 1; }
        case "$1" in
          --lhs) lhs="$2" ;;
          --rhs) rhs="$2" ;;
          --out) out="$2" ;;
          --prefix) prefix="$2" ;;
          --source-id) source_id="$2" ;;
        esac
        shift 2
        ;;
      *) echo "Unknown option: $1" >&2; exit 1 ;;
    esac
  done
  [[ -n "$lhs" ]] || upload_fail "--lhs DIR is required"
  [[ -n "$rhs" ]] || upload_fail "--rhs DIR is required"
  [[ -n "$out" ]] || upload_fail "--out DIR is required"
  [[ "$source_id" =~ ^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$ ]] \
    || upload_fail "invalid --source-id: identifier only (letters, digits, . _ : -), never a path or credential"
  validate_upload_roots "$lhs" "$rhs" "$out"

  run_begin "$out"

  local materialization="$RUN_WORK/materialization.json"
  local summary
  begin_step materialize
  summary="$(python3 - "$lhs" "$rhs" "$RUN_FILES" "$source_id" "$materialization" <<'PY'
import hashlib
import json
import os
import stat
import sys
from pathlib import Path

lhs_root, rhs_root, files_root, source_id, materialization_path = sys.argv[1:6]
files_root = Path(files_root)


def fail(message):
    print(f"run-upload: {message}", file=sys.stderr)
    raise SystemExit(1)


def scan(root):
    """Return {relative posix path: permission mode} for a regular-file-only tree."""
    found = {}

    def walk(directory, rel_prefix):
        try:
            entries = sorted(os.scandir(directory), key=lambda entry: entry.name)
        except OSError as exc:
            fail(f"cannot read {directory}: {exc}")
        for entry in entries:
            rel = f"{rel_prefix}/{entry.name}" if rel_prefix else entry.name
            try:
                rel.encode("utf-8")
            except UnicodeEncodeError:
                fail(f"path is not valid UTF-8: {rel!r}")
            if entry.is_symlink():
                fail(f"symlink not allowed: {rel}")
            if entry.is_dir(follow_symlinks=False):
                walk(entry.path, rel)
            elif entry.is_file(follow_symlinks=False):
                found[rel] = stat.S_IMODE(entry.stat(follow_symlinks=False).st_mode)
            else:
                fail(f"special file not allowed: {rel}")

    if not Path(root).is_dir():
        fail(f"not a directory: {root}")
    walk(root, "")
    return found


def copy_side(source_root, modes, destination_root):
    records = {}
    destination_root.mkdir(parents=True, exist_ok=True)
    for rel in sorted(modes):
        source = os.path.join(source_root, *rel.split("/"))
        destination = destination_root.joinpath(*rel.split("/"))
        destination.parent.mkdir(parents=True, exist_ok=True)
        digest = hashlib.sha256()
        size = 0
        # O_NOFOLLOW closes the race between validation and the copy.
        fd = os.open(source, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0))
        try:
            if not stat.S_ISREG(os.fstat(fd).st_mode):
                fail(f"not a regular file: {rel}")
            with open(destination, "wb") as output:
                while True:
                    chunk = os.read(fd, 1 << 20)
                    if not chunk:
                        break
                    digest.update(chunk)
                    output.write(chunk)
                    size += len(chunk)
        finally:
            os.close(fd)
        os.chmod(destination, modes[rel])
        records[rel] = {"mode": modes[rel], "sha256": digest.hexdigest(), "size": size}
    return records


def tree_digest(records):
    # Deterministic: one canonical JSON line per file, sorted by relative path,
    # over path, mode, size and content hash. Identifies content, not a commit.
    digest = hashlib.sha256()
    for rel in sorted(records):
        line = json.dumps(
            {"mode": records[rel]["mode"], "path": rel,
             "sha256": records[rel]["sha256"], "size": records[rel]["size"]},
            sort_keys=True, separators=(",", ":"),
        )
        digest.update((line + "\n").encode("utf-8"))
    return digest.hexdigest()


lhs = copy_side(lhs_root, scan(lhs_root), files_root / "lhs")
rhs = copy_side(rhs_root, scan(rhs_root), files_root / "rhs")
lhs_bytes = sum(record["size"] for record in lhs.values())
rhs_bytes = sum(record["size"] for record in rhs.values())
changed = sum(
    1 for rel in set(lhs) | set(rhs)
    if rel not in lhs or rel not in rhs or lhs[rel]["sha256"] != rhs[rel]["sha256"]
)
lhs_tree = tree_digest(lhs)
rhs_tree = tree_digest(rhs)
document = {
    "source_kind": "upload",
    "mode": "upload",
    "source_id": source_id,
    "materializer": "upload-adapter",
    "sides": {
        "lhs": {"files": len(lhs), "bytes": lhs_bytes, "tree_sha256": lhs_tree},
        "rhs": {"files": len(rhs), "bytes": rhs_bytes, "tree_sha256": rhs_tree},
    },
    "statistics": {
        "changed_paths": changed,
        "lhs_files": len(lhs),
        "rhs_files": len(rhs),
        "lhs_bytes": lhs_bytes,
        "rhs_bytes": rhs_bytes,
    },
}
Path(materialization_path).write_text(
    json.dumps(document, indent=2, sort_keys=True) + "\n", encoding="utf-8"
)
print(f"Source kind: upload (source id {source_id})")
print(f"LHS: {len(lhs)} files, {lhs_bytes} bytes, tree sha256 {lhs_tree}")
print(f"RHS: {len(rhs)} files, {rhs_bytes} bytes, tree sha256 {rhs_tree}")
print(f"Changed paths: {changed}")
PY
)"
  printf '%s\n' "$summary"
  end_step
  if [[ -n "${DIFFMAGIC_RUN_FAIL_AFTER_MATERIALIZE:-}" ]]; then
    echo "diffmagic run failed after materialize (test hook)" >&2
    exit 1
  fi

  local provenance="$RUN_WORK/installation-provenance.txt"
  begin_step provenance
  {
    echo "## Source"
    echo "Source kind: upload"
    echo "Source id: $source_id"
    printf '%s\n' "$summary"
    echo "## Source revisions"
    echo "Difftastic: $DIFFTASTIC_SHA"
    echo "Java/JDT: $JAVA_SHA"
    echo "Gitflow: docker-local"
    echo "## Toolchain"
    java -version 2>&1
    mvn -version
    python3 --version
  } >"$provenance"
  end_step

  run_pipeline "$prefix" "$provenance" "$materialization"
  run_finish
}

cmd_mcp() {
  local data=/data
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --data) data="$2"; shift 2 ;;
      *) echo "Unknown option: $1" >&2; exit 1 ;;
    esac
  done
  export DIFFMAGIC_REPO_CACHE="${DIFFMAGIC_REPO_CACHE:-/cache/repos}" DIFFMAGIC_DATA="$data"
  exec python3 "$DIFFMAGIC_HOME/docker/mcp_server.py" --stdio --data "$data"
}

cmd_serve() {
  local port=8080 data=/data host=127.0.0.1
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --port) port="$2"; shift 2 ;;
      --data) data="$2"; shift 2 ;;
      --host) host="$2"; shift 2 ;;
      *) echo "Unknown option: $1" >&2; exit 1 ;;
    esac
  done
  export DIFFMAGIC_REPO_CACHE="${DIFFMAGIC_REPO_CACHE:-/cache/repos}"
  exec python3 "$DIFFMAGIC_HOME/docker/serve.py" --host "$host" --port "$port" --data "$data" --app "$DIFFMAGIC_HOME/app"
}

main() {
  [[ $# -ge 1 ]] || { usage; exit 1; }
  case "$1" in
    run) shift; cmd_run "$@" ;;
    run-upload) shift; cmd_run_upload "$@" ;;
    serve) shift; cmd_serve "$@" ;;
    mcp) shift; cmd_mcp "$@" ;;
    version) shift; cmd_version ;;
    -h|--help) usage ;;
    *) usage >&2; exit 1 ;;
  esac
}

main "$@"