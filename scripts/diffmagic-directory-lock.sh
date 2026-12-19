#!/usr/bin/env bash
# Advisory flock on persistent lock files (Linux kernel). Never unlink/recreate the
# lock file while any process may hold the lock — that splits the inode lock domain.
# Legacy directory locks (.diffmagic-run.lock/, .lock-<artifact>/) are removed on
# acquire paths only; they are not consulted for ownership.
set -euo pipefail

diffmagic_flock_ensure_file() {
  local lock_file="$1"
  mkdir -p "$(dirname "$lock_file")"
  if [[ ! -e "$lock_file" ]]; then
    : >>"$lock_file"
  fi
}

diffmagic_flock_open_fd() {
  local lock_file="$1"
  local fd="$2"
  diffmagic_flock_ensure_file "$lock_file"
  eval "exec ${fd}>>\"$lock_file\""
  DIFFMAGIC_FLOCK_FD="$fd"
  DIFFMAGIC_FLOCK_FILE="$lock_file"
}

diffmagic_flock_try_exclusive() {
  local fd="${1:-${DIFFMAGIC_FLOCK_FD:?}}"
  flock -n "$fd"
}

diffmagic_flock_wait_exclusive() {
  local wait_sec="$1"
  local fd="${2:-${DIFFMAGIC_FLOCK_FD:?}}"
  flock -w "$wait_sec" "$fd"
}

diffmagic_flock_release_fd() {
  local fd="${1:-}"
  [[ -n "$fd" ]] || return 0
  flock -u "$fd" 2>/dev/null || true
  eval "exec ${fd}>&-" 2>/dev/null || true
}

diffmagic_flock_pause_if_requested() {
  local pause_file="${DIFFMAGIC_FLOCK_PAUSE_FILE:-}"
  [[ -n "$pause_file" ]] || return 0
  touch "${pause_file}.owner-ready"
  while [[ -f "$pause_file" ]]; do
    sleep 0.01
  done
}

diffmagic_flock_remove_legacy_dir_lock() {
  local legacy_dir="$1"
  [[ -d "$legacy_dir" ]] || return 0
  rm -rf "$legacy_dir"
}