#!/usr/bin/env bash
# Uninstall Diffmagic: tear down containers/images and reset local bind mounts for a clean reinstall.
#
#   ./uninstall.sh
#   ./uninstall.sh --repo /path/to/diffmagic-gitflow
#   ./uninstall.sh --keep-data
#
# Works with Docker or Podman (same env vars as install.sh).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO="${DIFFMAGIC_REPO:-$SCRIPT_DIR/diffmagic-gitflow}"
DEFAULT_IMAGE="diffmagic:local"
GHCR_IMAGE="${DIFFMAGIC_GHCR_IMAGE:-ghcr.io/etbrem/diffmagic-gitflow:latest}"
IMAGE="${DIFFMAGIC_IMAGE:-}"
NAME="${DIFFMAGIC_NAME:-diffmagic}"
DATA_DIR=""
CACHE_DIR=""
KEEP_DATA=0
PRUNE_BUILD=0

usage() {
  cat <<'EOF'
Usage: ./uninstall.sh [options]

Removes Diffmagic containers and images, optionally wipes ./data and ./cache.

Options:
  --repo DIR        diffmagic-gitflow checkout (default: ./diffmagic-gitflow next to this script)
  --name NAME       Container name (default diffmagic, env DIFFMAGIC_NAME)
  --image REF       Also remove this image ref (default: diffmagic:local + GHCR latest)
  --keep-data       Do not empty data/cache bind mounts
  --prune-build     Run buildx/builder prune -f after image removal
  -h, --help        Show this help

Environment: DIFFMAGIC_REPO, DIFFMAGIC_NAME, DIFFMAGIC_IMAGE, DIFFMAGIC_GHCR_IMAGE,
DIFFMAGIC_DATA_DIR, DIFFMAGIC_CACHE_DIR (data paths; default under --repo).
EOF
}

die() { echo "uninstall.sh: $*" >&2; exit 1; }
say() { echo "==> $*"; }

while [ "$#" -gt 0 ]; do
  case "$1" in
    --repo) [ "$#" -ge 2 ] || die "--repo needs a value"; REPO="$2"; shift 2 ;;
    --name) [ "$#" -ge 2 ] || die "--name needs a value"; NAME="$2"; shift 2 ;;
    --image) [ "$#" -ge 2 ] || die "--image needs a value"; IMAGE="$2"; shift 2 ;;
    --keep-data) KEEP_DATA=1; shift ;;
    --prune-build) PRUNE_BUILD=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) die "unknown option: $1 (try --help)" ;;
  esac
done

REPO="$(cd "$REPO" && pwd)"
DATA_DIR="${DIFFMAGIC_DATA_DIR:-$REPO/data}"
CACHE_DIR="${DIFFMAGIC_CACHE_DIR:-$REPO/cache}"

if command -v docker >/dev/null 2>&1; then
  ENGINE=docker
  if ! docker info >/dev/null 2>&1; then
    if sudo -n docker info >/dev/null 2>&1; then
      sudo="sudo"; say "docker needs root here; using sudo"
    else
      die "cannot talk to the docker daemon (add \$USER to the docker group, or run with sudo)"
    fi
  else
    sudo=""
  fi
elif command -v podman >/dev/null 2>&1; then
  ENGINE=podman
  sudo=""
else
  die "no container runtime found: install Docker or Podman to remove containers/images"
fi
run_engine() { $sudo "$ENGINE" "$@"; }

compose_down() {
  local compose_cmd=()
  if [ "$ENGINE" = docker ] && docker compose version >/dev/null 2>&1; then
    compose_cmd=(docker compose)
  elif [ "$ENGINE" = podman ] && podman compose version >/dev/null 2>&1; then
    compose_cmd=(podman compose)
  else
    return 0
  fi
  if [ -f "$REPO/docker-compose.yml" ]; then
    say "compose down ($REPO/docker-compose.yml)"
    $sudo "${compose_cmd[@]}" -f "$REPO/docker-compose.yml" down -v --remove-orphans 2>/dev/null || true
  fi
}

remove_named_container() {
  if run_engine container inspect "$NAME" >/dev/null 2>&1; then
    say "removing container $NAME"
    run_engine rm -f "$NAME" >/dev/null
  fi
}

remove_diffmagic_containers() {
  local ids
  ids="$(run_engine ps -aq --filter "name=diffmagic" 2>/dev/null || true)"
  if [ -n "$ids" ]; then
    say "removing containers matching name=diffmagic"
    # shellcheck disable=SC2086
    run_engine rm -f $ids >/dev/null 2>&1 || true
  fi
}

remove_image_ref() {
  local ref="$1"
  [ -n "$ref" ] || return 0
  if run_engine image inspect "$ref" >/dev/null 2>&1; then
    say "removing image $ref"
    run_engine rmi -f "$ref" >/dev/null 2>&1 || true
  fi
}

remove_diffmagic_images() {
  local refs line
  refs="$DEFAULT_IMAGE $GHCR_IMAGE"
  if [ -n "$IMAGE" ]; then
    refs="$refs $IMAGE"
  fi
  for ref in $refs; do
    remove_image_ref "$ref"
  done
  # Any remaining image whose repository name mentions diffmagic.
  while IFS= read -r line; do
    [ -n "$line" ] || continue
    remove_image_ref "$line"
  done < <(run_engine images --format '{{.Repository}}:{{.Tag}}' 2>/dev/null | grep -i diffmagic || true)
}

reset_bind_mounts() {
  [ "$KEEP_DATA" = 1 ] && { say "keeping data at $DATA_DIR and $CACHE_DIR (--keep-data)"; return 0; }
  mkdir -p "$DATA_DIR" "$CACHE_DIR"
  local uid gid
  uid="$(id -u)"
  gid="$(id -g)"
  say "emptying bind mounts: $DATA_DIR, $CACHE_DIR"
  if run_engine run --rm -u root \
    -v "$DATA_DIR:/data" -v "$CACHE_DIR:/cache" \
    alpine:3.20 sh -c 'rm -rf /data/* /data/.[!.]* /data/..?* /cache/* 2>/dev/null; chown -R '"$uid:$gid"' /data /cache' \
    >/dev/null 2>&1; then
    run_engine rmi -f alpine:3.20 >/dev/null 2>&1 || true
    return 0
  fi
  # Fallback when offline or alpine pull fails: best-effort as current user.
  rm -rf "$DATA_DIR"/* "$CACHE_DIR"/* 2>/dev/null || true
  find "$DATA_DIR" -mindepth 1 -maxdepth 1 -name '.*' -exec rm -rf {} + 2>/dev/null || true
  chown -R "$uid:$gid" "$DATA_DIR" "$CACHE_DIR" 2>/dev/null || \
    say "could not chown $DATA_DIR / $CACHE_DIR (may still be owned by container user; re-run or use docker)"
}

say "repo $REPO, runtime $ENGINE"
compose_down
remove_named_container
remove_diffmagic_containers
remove_diffmagic_images

if [ "$PRUNE_BUILD" = 1 ]; then
  say "pruning build cache"
  if [ "$ENGINE" = docker ]; then
    docker buildx prune -f >/dev/null 2>&1 || docker builder prune -f >/dev/null 2>&1 || true
  else
    podman builder prune -f >/dev/null 2>&1 || true
  fi
fi

reset_bind_mounts
say "Diffmagic docker state removed; run $REPO/install.sh for a fresh install"