#!/usr/bin/env bash
# Remove the named Diffmagic container and known image refs, then empty its bind mounts.
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "$0")" && pwd -P)"
REPO="${DIFFMAGIC_REPO:-$SCRIPT_DIR}"
NAME="${DIFFMAGIC_NAME:-diffmagic}"
DEFAULT_IMAGE="diffmagic:local"
GHCR_IMAGE="${DIFFMAGIC_GHCR_IMAGE:-ghcr.io/etbrem/diffmagic-gitflow:latest}"
CONFIGURED_IMAGE="${DIFFMAGIC_IMAGE:-}"
IMAGE_OVERRIDE=""
DATA_DIR="${DIFFMAGIC_DATA_DIR-}"
CACHE_DIR="${DIFFMAGIC_CACHE_DIR-}"
DATA_SET=0
CACHE_SET=0
[[ ${DIFFMAGIC_DATA_DIR+x} ]] && DATA_SET=1
[[ ${DIFFMAGIC_CACHE_DIR+x} ]] && CACHE_SET=1
KEEP_DATA=0
PRUNE_BUILD=0

usage() {
  cat <<'HELP'
Usage: ./uninstall.sh [options]

Removes the named Diffmagic container and known image refs. By default, empties
(contents only; directories are kept) the resolved data and cache directories.

Options:
  --repo DIR        Diffmagic checkout (default: directory containing this script)
  --name NAME       Container name (default: diffmagic, env DIFFMAGIC_NAME)
  --image REF       Also remove this image ref (env DIFFMAGIC_IMAGE is included)
  --data DIR        Data directory (default: --repo/data, env DIFFMAGIC_DATA_DIR)
  --cache DIR       Cache directory (default: --repo/cache, env DIFFMAGIC_CACHE_DIR)
  --keep-data       Make no filesystem changes to either data/cache path
  --prune-build     Also prune the engine's build cache (global operation)
  -h, --help        Show this help

Environment: DIFFMAGIC_REPO, DIFFMAGIC_NAME, DIFFMAGIC_IMAGE,
DIFFMAGIC_GHCR_IMAGE, DIFFMAGIC_DATA_DIR, DIFFMAGIC_CACHE_DIR.
HELP
}

die() { printf 'uninstall.sh: %s\n' "$*" >&2; exit 1; }
say() { printf '==> %s\n' "$*"; }

while (($#)); do
  case "$1" in
    --repo) (($# >= 2)) || die "--repo needs a value"; REPO="$2"; shift 2 ;;
    --name) (($# >= 2)) || die "--name needs a value"; NAME="$2"; shift 2 ;;
    --image) (($# >= 2)) || die "--image needs a value"; IMAGE_OVERRIDE="$2"; shift 2 ;;
    --data) (($# >= 2)) || die "--data needs a value"; DATA_DIR="$2"; DATA_SET=1; shift 2 ;;
    --cache) (($# >= 2)) || die "--cache needs a value"; CACHE_DIR="$2"; CACHE_SET=1; shift 2 ;;
    --keep-data) KEEP_DATA=1; shift ;;
    --prune-build) PRUNE_BUILD=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) die "unknown option: $1 (try --help)" ;;
  esac
done

((DATA_SET)) || DATA_DIR="$REPO/data"
((CACHE_SET)) || CACHE_DIR="$REPO/cache"

reject_controls() {
  [[ -n "$2" ]] || die "$1 path is empty"
  [[ "$2" != *[[:cntrl:]]* ]] || die "$1 path contains a control character"
  [[ "$2" != "." ]] || die "$1 path must not be ."
}
reject_controls repo "$REPO"
reject_controls data "$DATA_DIR"
reject_controls cache "$CACHE_DIR"
[[ -n "$NAME" && "$NAME" != *[[:cntrl:]]* ]] || die "container name is empty or contains a control character"
[[ "$NAME" =~ ^[a-zA-Z0-9][a-zA-Z0-9_.-]*$ ]] || die "invalid container name: $NAME"

REPO="$(realpath -e -- "$REPO" 2>/dev/null)" || die "cannot resolve repo path: $REPO"
[[ -d "$REPO" ]] || die "repo path is not a directory: $REPO"
DATA_DIR="$(realpath -m -- "$DATA_DIR" 2>/dev/null)" || die "cannot resolve data path"
CACHE_DIR="$(realpath -m -- "$CACHE_DIR" 2>/dev/null)" || die "cannot resolve cache path"
for pair in "data:$DATA_DIR" "cache:$CACHE_DIR"; do
  kind="${pair%%:*}"; path="${pair#*:}"
  [[ "$path" != "/" && "$path" != "$REPO" && "$path" != "$(dirname -- "$REPO")" ]] || die "unsafe $kind path: $path (refusing root, repo, or repo parent)"
done
[[ "$DATA_DIR" != "$CACHE_DIR" ]] || die "data and cache paths resolve to the same directory"
for path in "$DATA_DIR" "$CACHE_DIR"; do
  [[ ! -e "$path" || -d "$path" ]] || die "data/cache path is not a directory: $path"
done

if [[ -n "$IMAGE_OVERRIDE" ]]; then
  [[ "$IMAGE_OVERRIDE" != *[[:cntrl:]]* ]] || die "image ref contains a control character"
fi
[[ "$CONFIGURED_IMAGE" != *[[:cntrl:]]* ]] || die "configured image ref contains a control character"

# All paths and names are validated before runtime detection or engine commands.
if command -v docker >/dev/null 2>&1; then
  ENGINE=docker
elif command -v podman >/dev/null 2>&1; then
  ENGINE=podman
else
  die "no container runtime found: install Docker or Podman to remove the named container and known images"
fi
run_engine() { "$ENGINE" "$@"; }
run_engine info >/dev/null 2>&1 || die "$ENGINE is installed but its runtime is unavailable; start it or check your access"

say "repo $REPO; runtime $ENGINE; data $DATA_DIR; cache $CACHE_DIR"
if [[ -f "$REPO/docker-compose.yml" ]]; then
  if [[ "$ENGINE" == docker ]] && docker compose version >/dev/null 2>&1; then
    say "stopping Compose project from $REPO/docker-compose.yml"
    docker compose -f "$REPO/docker-compose.yml" down --remove-orphans || die "Docker Compose down failed for $REPO"
  elif [[ "$ENGINE" == podman ]] && podman compose version >/dev/null 2>&1; then
    say "stopping Compose project from $REPO/docker-compose.yml"
    podman compose -f "$REPO/docker-compose.yml" down --remove-orphans || die "Podman Compose down failed for $REPO"
  fi
fi

if run_engine container inspect "$NAME" >/dev/null 2>&1; then
  say "removing container $NAME"
  run_engine rm -f "$NAME" >/dev/null || die "$ENGINE failed to remove container $NAME"
fi

remove_image() {
  local ref="$1"
  [[ -n "$ref" ]] || return 0
  if run_engine image inspect "$ref" >/dev/null 2>&1; then
    say "removing image $ref"
    run_engine rmi "$ref" >/dev/null || die "$ENGINE failed to remove image $ref"
  fi
}
remove_image "$DEFAULT_IMAGE"
remove_image "$CONFIGURED_IMAGE"
remove_image "$GHCR_IMAGE"
remove_image "$IMAGE_OVERRIDE"

if ((PRUNE_BUILD)); then
  say "pruning build cache (global operation)"
  if [[ "$ENGINE" == docker ]]; then
    run_engine buildx prune -f || run_engine builder prune -f || die "Docker build cache prune failed"
  else
    run_engine builder prune -f || die "Podman build cache prune failed"
  fi
fi

if ((KEEP_DATA)); then
  say "keeping data and cache paths (--keep-data)"
else
  say "emptying contents of data/cache directories; preserving both directories"
  mkdir -p -- "$DATA_DIR" "$CACHE_DIR" || die "cannot create data/cache directories"
  find "$DATA_DIR" -mindepth 1 -maxdepth 1 -exec rm -rf -- {} + || die "failed to empty data directory: $DATA_DIR"
  find "$CACHE_DIR" -mindepth 1 -maxdepth 1 -exec rm -rf -- {} + || die "failed to empty cache directory: $CACHE_DIR"
fi
say "Diffmagic container and known image cleanup complete"
