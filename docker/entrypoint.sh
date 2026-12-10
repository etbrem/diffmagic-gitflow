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

  local work="$WORKSPACE_ROOT/run-$$"
  mkdir -p "$work"
  trap 'rm -rf "$work"' EXIT
  local files="$FILES_RUNTIME"
  mkdir -p "$files"

  local materialization="$work/materialization.json"
  python3 "$SCRIPTS_DIR/materialize-public-git.py" \
    --source-repository "$repo" \
    --before "$before" \
    --after "$after" \
    --output-root "$files" \
    --cache-root "${DIFFMAGIC_REPO_CACHE:-/cache/repos}" \
    >"$materialization"

  local provenance="$work/installation-provenance.txt"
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

  export DIFFMAGIC_ROOT FILES_DIR="$files" PROVENANCE_FILE="$provenance"
  export STAGING_PARENT="$work/staging" MATERIALIZATION_FILE="$materialization"
  export ARTIFACT_PREFIX="$prefix" GITFLOW_COMMIT="docker" GITFLOW_REF="refs/heads/docker"
  export DIFFTASTIC_REVISION="$DIFFTASTIC_SHA" JAVA_REVISION="$JAVA_SHA"
  export DIFFMAGIC_OUTPUT_FILE="$work/staging-output.env"
  export DIFFMAGIC_SCRIPTS_DIR="$SCRIPTS_DIR" DIFFMAGIC_RUN_URL="local"

  bash "$SCRIPTS_DIR/diffmagic-pipeline.sh"
  # shellcheck disable=SC1090
  source "$work/staging-output.env"
  mkdir -p "$out"
  cp -a "$artifact_path" "$out/"
  (cd "$artifact_path" && zip -rq "$out/${artifact_name}.zip" .)
  echo "Artifact: $artifact_name"
  echo "Directory: $out/$artifact_name"
  echo "Zip: $out/${artifact_name}.zip"
  trap - EXIT
  rm -rf "$work"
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
    serve) shift; cmd_serve "$@" ;;
    mcp) shift; cmd_mcp "$@" ;;
    version) shift; cmd_version ;;
    -h|--help) usage ;;
    *) usage >&2; exit 1 ;;
  esac
}

main "$@"