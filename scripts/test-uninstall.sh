#!/bin/bash
# Hermetic offline tests for ../uninstall.sh. All test data lives in mktemp.
set -u

SCRIPT_DIR="$(cd -- "$(dirname -- "$0")" && pwd -P)"
UNINSTALL="$SCRIPT_DIR/../uninstall.sh"
SANDBOX="$(mktemp -d)" || exit 1
trap 'rm -rf -- "$SANDBOX"' EXIT
PASS_COUNT=0

fail() { printf 'FAIL: %s\n' "$*" >&2; exit 1; }
assert_eq() {
  [[ "$1" == "$2" ]] || fail "$3 (expected <$2>, got <$1>)"
}
assert_file_exists() { [[ -e "$1" ]] || fail "expected path to exist: $1"; }
assert_file_missing() { [[ ! -e "$1" ]] || fail "expected path to be absent: $1"; }
assert_contains() {
  [[ "$1" == *"$2"* ]] || fail "$3 (missing <$2>)"
}
assert_not_contains() {
  [[ "$1" != *"$2"* ]] || fail "$3 (unexpected <$2>)"
}
pass() { PASS_COUNT=$((PASS_COUNT + 1)); printf 'PASS: %s\n' "$1"; }

# Keep all external side effects inside the sandbox. Each stub logs its name
# and argv, and PATH puts this directory before every system path (including
# the host's /usr/bin/podman).
make_engine_stubs() {
  local bindir="$1" log="$2"
  mkdir -p -- "$bindir"
  cat >"$bindir/docker" <<'STUB'
#!/bin/bash
printf 'docker' >>"$ENGINE_TEST_LOG"
printf '\t%s' "$@" >>"$ENGINE_TEST_LOG"
printf '\n' >>"$ENGINE_TEST_LOG"
exit 0
STUB
  cat >"$bindir/podman" <<'STUB'
#!/bin/bash
printf 'podman' >>"$ENGINE_TEST_LOG"
printf '\t%s' "$@" >>"$ENGINE_TEST_LOG"
printf '\n' >>"$ENGINE_TEST_LOG"
exit 0
STUB
  chmod 755 "$bindir/docker" "$bindir/podman"
  : >"$log"
}

new_project() {
  local project="$1"
  mkdir -p -- "$project"
  : >"$project/docker-compose.yml"
}

run_case() {
  local name="$1"
  shift
  if "$@"; then pass "$name"; else fail "$name"; fi
}

case_help() {
  local base="$SANDBOX/help"; mkdir -p "$base"
  make_engine_stubs "$base/bin" "$base/engine.log"
  ENGINE_TEST_LOG="$base/engine.log" PATH="$base/bin:/usr/bin:/bin" \
    bash "$UNINSTALL" --help >"$base/out" 2>&1 || return 1
  [[ ! -s "$base/engine.log" ]] || return 1
  grep -q -- '--prune-build' "$base/out"
}
run_case 'help exits 0 and invokes no engine stub' case_help

case_unknown_flag() {
  local base="$SANDBOX/unknown"; mkdir -p "$base"
  make_engine_stubs "$base/bin" "$base/engine.log"
  new_project "$base/repo"; mkdir -p "$base/repo/data"; : >"$base/repo/data/keep"
  if ENGINE_TEST_LOG="$base/engine.log" PATH="$base/bin:/usr/bin:/bin" \
    bash "$UNINSTALL" --repo "$base/repo" --bogus >"$base/out" 2>&1; then return 1; fi
  grep -q 'unknown option: --bogus' "$base/out" && [[ ! -s "$base/engine.log" ]] && [[ -f "$base/repo/data/keep" ]]
}
run_case 'unknown option fails without action' case_unknown_flag

case_no_engine() {
  local base="$SANDBOX/no-engine"; mkdir -p "$base" "$base/bin"
  new_project "$base/repo"; mkdir -p "$base/repo/data"; : >"$base/repo/data/keep"
  # Supply only the utilities uninstall.sh needs; neither engine name resolves.
  local util
  for util in realpath dirname find rm mkdir; do ln -s "$(command -v "$util")" "$base/bin/$util"; done
  if PATH="$base/bin" /bin/bash "$UNINSTALL" --repo "$base/repo" >"$base/out" 2>&1; then return 1; fi
  grep -q 'no container runtime found' "$base/out" && [[ -f "$base/repo/data/keep" ]]
}
run_case 'no runtime reports clear error and deletes nothing' case_no_engine

case_default_cleanup() {
  local base="$SANDBOX/default"; mkdir -p "$base"
  make_engine_stubs "$base/bin" "$base/engine.log"
  new_project "$base/repo"; mkdir -p "$base/repo/data" "$base/repo/cache"
  : >"$base/repo/data/plain"; : >"$base/repo/data/.hidden"; : >"$base/repo/data/name with spaces"
  : >"$base/repo/cache/cache entry"
  ENGINE_TEST_LOG="$base/engine.log" PATH="$base/bin:/usr/bin:/bin" \
    bash "$UNINSTALL" --repo "$base/repo" >"$base/out" 2>&1 || return 1
  [[ -d "$base/repo/data" && -d "$base/repo/cache" ]] || return 1
  [[ -z "$(find "$base/repo/data" "$base/repo/cache" -mindepth 1 -print -quit)" ]] || return 1
  local log; log="$(cat "$base/engine.log")"
  assert_contains "$log" $'docker\tinfo' 'runtime check missing' || return 1
  assert_contains "$log" $'docker\tcompose\t-f' 'compose command missing' || return 1
  assert_contains "$log" $'docker\tcontainer\tinspect\tdiffmagic' 'container inspect missing' || return 1
  assert_contains "$log" $'docker\trm\t-f\tdiffmagic' 'container removal missing' || return 1
  assert_contains "$log" $'docker\timage\tinspect\tdiffmagic:local' 'image inspect missing' || return 1
  assert_contains "$log" $'docker\trmi\tdiffmagic:local' 'image removal missing' || return 1
  assert_not_contains "$log" 'prune' 'default run unexpectedly pruned' || return 1
}
run_case 'docker cleanup logs compose/container/images and clears hidden and spaced entries' case_default_cleanup

case_keep_data() {
  local base="$SANDBOX/keep"; mkdir -p "$base"
  make_engine_stubs "$base/bin" "$base/engine.log"
  new_project "$base/repo"; mkdir -p "$base/repo/data" "$base/repo/cache"
  : >"$base/repo/data/.sentinel"; : >"$base/repo/cache/sentinel"
  ENGINE_TEST_LOG="$base/engine.log" PATH="$base/bin:/usr/bin:/bin" \
    bash "$UNINSTALL" --repo "$base/repo" --keep-data >/dev/null 2>&1 || return 1
  [[ -f "$base/repo/data/.sentinel" && -f "$base/repo/cache/sentinel" ]]
}
run_case '--keep-data preserves data and cache sentinels' case_keep_data

case_prune() {
  local base="$SANDBOX/prune"; mkdir -p "$base"
  make_engine_stubs "$base/bin" "$base/engine.log"
  new_project "$base/repo"
  ENGINE_TEST_LOG="$base/engine.log" PATH="$base/bin:/usr/bin:/bin" \
    bash "$UNINSTALL" --repo "$base/repo" --keep-data --prune-build >/dev/null 2>&1 || return 1
  local log; log="$(cat "$base/engine.log")"
  assert_contains "$log" $'docker\tbuildx\tprune\t-f' 'build cache prune was not logged'
}
run_case '--prune-build records the build cache prune command' case_prune

case_overrides() {
  local base="$SANDBOX/overrides"; mkdir -p "$base"
  make_engine_stubs "$base/bin" "$base/engine.log"
  new_project "$base/env repo"; new_project "$base/cli repo"
  mkdir -p "$base/env data" "$base/env cache" "$base/cli data" "$base/cli cache"
  ENGINE_TEST_LOG="$base/engine.log" PATH="$base/bin:/usr/bin:/bin" \
    DIFFMAGIC_REPO="$base/env repo" DIFFMAGIC_NAME=env_name \
    DIFFMAGIC_IMAGE=env:image DIFFMAGIC_GHCR_IMAGE=env:ghcr \
    DIFFMAGIC_DATA_DIR="$base/env data" DIFFMAGIC_CACHE_DIR="$base/env cache" \
    bash "$UNINSTALL" --repo "$base/cli repo" --name cli_name --image cli:image \
      --data "$base/cli data" --cache "$base/cli cache" --keep-data >"$base/out" 2>&1 || return 1
  local log; log="$(cat "$base/engine.log")"
  assert_contains "$log" $'container\tinspect\tcli_name' 'CLI name did not override env' || return 1
  assert_contains "$log" $'image\tinspect\tenv:image' 'configured image env missing' || return 1
  assert_contains "$log" $'image\tinspect\tenv:ghcr' 'GHCR image env missing' || return 1
  assert_contains "$log" $'image\tinspect\tcli:image' 'CLI image missing' || return 1
  assert_not_contains "$log" 'env_name' 'env name was not overridden' || return 1
  assert_contains "$(cat "$base/out")" "$base/cli data" 'CLI data override not reported' || return 1
  assert_contains "$(cat "$base/out")" "$base/cli cache" 'CLI cache override not reported' || return 1
  [[ -d "$base/env data" && -d "$base/env cache" && -d "$base/cli data" && -d "$base/cli cache" ]]
}
run_case 'CLI and DIFFMAGIC_* overrides are honored with CLI precedence' case_overrides

case_unsafe_data() {
  local base="$SANDBOX/unsafe" value repo parent log
  mkdir -p "$base"; make_engine_stubs "$base/bin" "$base/engine.log"
  repo="$base/repo"; parent="$(dirname "$repo")"; new_project "$repo"
  mkdir -p "$repo/data" "$repo/cache"; : >"$repo/data/sentinel"; : >"$repo/cache/sentinel"
  local -a values=(/ . '' "$repo" "$parent")
  for value in "${values[@]}"; do
    : >"$base/engine.log"
    if ENGINE_TEST_LOG="$base/engine.log" PATH="$base/bin:/usr/bin:/bin" \
      DIFFMAGIC_DATA_DIR="$value" bash "$UNINSTALL" --repo "$repo" --keep-data >/dev/null 2>&1; then return 1; fi
    [[ ! -s "$base/engine.log" && -f "$repo/data/sentinel" && -f "$repo/cache/sentinel" ]] || return 1
  done
}
run_case 'unsafe DATA_DIR values abort before any engine command or deletion' case_unsafe_data

case_podman_only() {
  local base="$SANDBOX/podman" util; mkdir -p "$base" "$base/bin"
  make_engine_stubs "$base/bin" "$base/engine.log"
  rm "$base/bin/docker"
  # Restrict PATH so the host's real Docker and /usr/bin/podman cannot resolve.
  for util in realpath dirname find rm mkdir; do ln -s "$(command -v "$util")" "$base/bin/$util"; done
  new_project "$base/repo"
  ENGINE_TEST_LOG="$base/engine.log" PATH="$base/bin" \
    /bin/bash "$UNINSTALL" --repo "$base/repo" --keep-data >"$base/out" 2>&1 || { cat "$base/out" >&2; cat "$base/engine.log" >&2; return 1; }
  local log; log="$(cat "$base/engine.log")"
  assert_contains "$log" $'podman\tinfo' 'podman stub not selected' || return 1
  assert_not_contains "$log" $'docker\t' 'docker should be unavailable in podman-only case' || return 1
}
run_case 'podman-only stub PATH selects podman and succeeds' case_podman_only

case_json() {
  python3 -m json.tool "$SCRIPT_DIR/../mcp.json.example" >/dev/null
}
run_case 'mcp.json.example parses as JSON' case_json

printf 'PASS COUNT: %s\n' "$PASS_COUNT"
