#!/usr/bin/env bash
# One-shot Diffmagic install: build (or pull) the image and run the local viewer.
#
#   ./install.sh                      # build ./docker/Dockerfile, run on :8080
#   ./install.sh --pull               # use the prebuilt ghcr.io image instead
#   ./install.sh --port 9000 --data ./data --foreground
#
# Works with Docker or Podman; needs only a container runtime, git and outbound
# HTTPS for the first build (see docker/README.md for what the build fetches).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
DEFAULT_IMAGE="diffmagic:local"
GHCR_IMAGE="${DIFFMAGIC_GHCR_IMAGE:-ghcr.io/etbrem/diffmagic-gitflow:latest}"
IMAGE="${DIFFMAGIC_IMAGE:-$DEFAULT_IMAGE}"
PORT="${DIFFMAGIC_PORT:-8080}"
BIND="${DIFFMAGIC_BIND:-127.0.0.1}"
DATA_DIR="${DIFFMAGIC_DATA_DIR:-$ROOT/data}"
CACHE_DIR="${DIFFMAGIC_CACHE_DIR:-$ROOT/cache}"
NAME="${DIFFMAGIC_NAME:-diffmagic}"
# PUID/PGID are only passed through when the caller sets them; otherwise the
# entrypoint adopts the owner of /data (or 10001), which is right for both a
# rootless runtime and a root daemon with root-owned bind mounts.
ALLOW_POST_RUNS="${DIFFMAGIC_ALLOW_POST_RUNS:-1}"
PULL=0
FOREGROUND=0
REPLACE=0
WAIT_SEC="${DIFFMAGIC_WAIT_SEC:-90}"

usage() {
  cat <<'EOF'
Usage: ./install.sh [options]

Options:
  --port N          Host port for the viewer (default 8080, env DIFFMAGIC_PORT)
  --bind ADDR       Host address to publish on (default 127.0.0.1)
  --data DIR        Host directory mounted at /data (default ./data)
  --cache DIR       Host directory mounted at /cache/repos (default ./cache)
  --name NAME       Container name (default diffmagic)
  --image REF       Image to build/run (default diffmagic:local)
  --pull            Pull the prebuilt image from GHCR instead of building
  --replace         Remove an existing container with the same name first
  --foreground      Run in the foreground instead of detached
  --no-serve        Build/pull the image only
  --instrumentation MODE
                    Build with the instrumentation overlay: on (default) or off
                    (pristine pinned upstreams; no timings_detail.jsonl)
  -h, --help        Show this help

Environment: DIFFMAGIC_IMAGE, DIFFMAGIC_PORT, DIFFMAGIC_BIND, DIFFMAGIC_DATA_DIR,
DIFFMAGIC_CACHE_DIR, DIFFMAGIC_NAME, PUID, PGID, DIFFMAGIC_ALLOW_POST_RUNS,
DIFFMAGIC_WAIT_SEC, DIFFMAGIC_GHCR_IMAGE, DIFFMAGIC_INSTRUMENTATION_BUILD.
EOF
}

die() { echo "install.sh: $*" >&2; exit 1; }
say() { echo "==> $*"; }

while [ "$#" -gt 0 ]; do
  case "$1" in
    --port) [ "$#" -ge 2 ] || die "--port needs a value"; PORT="$2"; shift 2 ;;
    --bind) [ "$#" -ge 2 ] || die "--bind needs a value"; BIND="$2"; shift 2 ;;
    --data) [ "$#" -ge 2 ] || die "--data needs a value"; DATA_DIR="$2"; shift 2 ;;
    --cache) [ "$#" -ge 2 ] || die "--cache needs a value"; CACHE_DIR="$2"; shift 2 ;;
    --name) [ "$#" -ge 2 ] || die "--name needs a value"; NAME="$2"; shift 2 ;;
    --image) [ "$#" -ge 2 ] || die "--image needs a value"; IMAGE="$2"; shift 2 ;;
    --pull) PULL=1; shift ;;
    --replace) REPLACE=1; shift ;;
    --foreground) FOREGROUND=1; shift ;;
    --no-serve) NO_SERVE=1; shift ;;
    --instrumentation)
      [ "$#" -ge 2 ] || die "--instrumentation needs on or off"
      case "$2" in on|off) INSTRUMENTATION_BUILD="$2" ;; *) die "--instrumentation expects on or off" ;; esac
      shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) die "unknown option: $1 (try --help)" ;;
  esac
done
NO_SERVE="${NO_SERVE:-0}"

# --- container runtime -------------------------------------------------------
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
  die "no container runtime found: install Docker (>=20.10) or Podman (>=4)"
fi
run_engine() { $sudo "$ENGINE" "$@"; }

if [ "$PULL" = 1 ] && [ "$IMAGE" = "$DEFAULT_IMAGE" ]; then
  IMAGE="$GHCR_IMAGE"
fi
say "runtime $ENGINE, image $IMAGE"

# Podman's default network often cannot resolve DNS for the build's apt/git
# fetches; the documented workaround is the host network.
build_args=()
if [ "$ENGINE" = podman ]; then
  build_args+=(--network host)
fi

INSTRUMENTATION_BUILD="${INSTRUMENTATION_BUILD:-on}"

NEED_BUILD=0
if [ "$PULL" = 1 ]; then
  say "pulling $IMAGE"
  if ! run_engine pull "$IMAGE"; then
    say "pull failed (private or unpublished package?); building locally instead"
    NEED_BUILD=1
  fi
elif run_engine image inspect "$IMAGE" >/dev/null 2>&1; then
  say "image $IMAGE already present (skip build)"
else
  NEED_BUILD=1
fi

if [ "$NEED_BUILD" = 1 ]; then
  [ -f "$ROOT/docker/Dockerfile" ] || die "docker/Dockerfile not found under $ROOT"
  say "building $IMAGE with instrumentation=$INSTRUMENTATION_BUILD (first build takes ~10-25 min)"
  run_engine build ${build_args[@]+"${build_args[@]}"} \
    --build-arg "INSTRUMENTATION=$INSTRUMENTATION_BUILD" \
    -f "$ROOT/docker/Dockerfile" -t "$IMAGE" "$ROOT"
fi

if [ "$NO_SERVE" = 1 ]; then
  say "image ready; skipping serve (--no-serve)"
  exit 0
fi

# --- data dirs ---------------------------------------------------------------
mkdir -p "$DATA_DIR" "$CACHE_DIR"

if run_engine container inspect "$NAME" >/dev/null 2>&1; then
  if [ "$REPLACE" = 1 ]; then
    say "removing existing container $NAME"
    run_engine rm -f "$NAME" >/dev/null
  else
    die "container $NAME already exists (use --replace to recreate)"
  fi
fi

# --- run ---------------------------------------------------------------------
run_args=(
  --name "$NAME"
  -p "$BIND:$PORT:8080"
  -v "$DATA_DIR:/data"
  -v "$CACHE_DIR:/cache/repos"
  -e "DIFFMAGIC_ALLOW_POST_RUNS=$ALLOW_POST_RUNS"
)
if [ -n "${PUID:-}" ]; then run_args+=(-e "PUID=$PUID"); fi
if [ -n "${PGID:-}" ]; then run_args+=(-e "PGID=$PGID"); fi
# Restart policies need a systemd user session (`systemctl --user enable
# podman-restart`) under rootless Podman, so only ask for one where it works.
if [ "$ENGINE" = docker ] || [ "$(id -u)" = 0 ]; then
  run_args+=(--restart unless-stopped)
fi
if [ "$FOREGROUND" = 1 ]; then
  say "serving in the foreground on http://$BIND:$PORT/"
  exec $sudo "$ENGINE" run --rm "${run_args[@]}" "$IMAGE" \
    serve --host 0.0.0.0 --port 8080
fi

say "starting container $NAME"
run_engine run -d "${run_args[@]}" "$IMAGE" serve --host 0.0.0.0 --port 8080 >/dev/null

# --- wait for /healthz -------------------------------------------------------
probe() {
  if command -v curl >/dev/null 2>&1; then
    curl -fsS -m 3 -o /dev/null "http://$BIND:$PORT/healthz"
  else
    python3 - "$BIND" "$PORT" <<'PY'
import sys, urllib.request
host, port = sys.argv[1], sys.argv[2]
urllib.request.urlopen(f"http://{host}:{port}/healthz", timeout=3).read()
PY
  fi
}

deadline=$(( $(date +%s) + WAIT_SEC ))
while [ "$(date +%s)" -lt "$deadline" ]; do
  if probe >/dev/null 2>&1; then
    say "Diffmagic is up: http://$BIND:$PORT/ (viewer at /viewer.html)"
    say "data: $DATA_DIR, repo cache: $CACHE_DIR, container: $NAME"
    say "stop with: $ENGINE stop -t 30 $NAME   (or docker compose down)"
    exit 0
  fi
  if [ "$(run_engine inspect -f '{{.State.Running}}' "$NAME" 2>/dev/null || echo false)" != "true" ]; then
    run_engine logs --tail 40 "$NAME" >&2 || true
    die "container $NAME exited during startup"
  fi
  sleep 2
done

run_engine logs --tail 40 "$NAME" >&2 || true
die "no /healthz on http://$BIND:$PORT/ after ${WAIT_SEC}s (logs above)"
