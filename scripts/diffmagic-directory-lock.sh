#!/usr/bin/env bash
# Crash-safe directory lock: mkdir acquisition + atomic mv stale reclamation.
# Source this file; set DIFFMAGIC_DIR_LOCK_PATH before calling acquire/release.
set -euo pipefail

diffmagic_dir_lock_default_init_grace() {
  printf '%s' "${DIFFMAGIC_DIR_LOCK_INIT_GRACE_SEC:-30}"
}

diffmagic_dir_lock_owner_alive() {
  local lockdir="${1:-$DIFFMAGIC_DIR_LOCK_PATH}"
  local pid=""
  [[ -f "$lockdir/pid" ]] || return 1
  pid="$(<"$lockdir/pid")"
  [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null
}

# Return 0 when the lock directory may be reclaimed (never mutates the live lock).
diffmagic_dir_lock_assess_stale() {
  local lockdir="${1:-$DIFFMAGIC_DIR_LOCK_PATH}"
  local stale_sec="${2:?stale_sec required}"
  local init_grace_sec="${3:-$(diffmagic_dir_lock_default_init_grace)}"
  local born="" age=0

  [[ -d "$lockdir" ]] || return 1
  if diffmagic_dir_lock_owner_alive "$lockdir"; then
    return 1
  fi
  if [[ ! -f "$lockdir/started_epoch" ]]; then
    born="$(stat -c %Y "$lockdir" 2>/dev/null || echo 0)"
    age=$(( $(date +%s) - born ))
    [[ "$age" -ge "$init_grace_sec" ]] || return 1
    return 0
  fi
  born="$(<"$lockdir/started_epoch")"
  [[ -n "$born" ]] || return 1
  if [[ -f "$lockdir/ready" ]]; then
    return 0
  fi
  age=$(( $(date +%s) - born ))
  [[ "$age" -ge "$stale_sec" ]] || return 1
  return 0
}

# Move-aside reclamation; only the mv winner removes the directory.
diffmagic_dir_lock_try_reclaim_stale() {
  local lockdir="${1:-$DIFFMAGIC_DIR_LOCK_PATH}"
  local stale_sec="${2:?stale_sec required}"
  local init_grace_sec="${3:-$(diffmagic_dir_lock_default_init_grace)}"
  local trash=""

  if [[ ! -d "$lockdir" ]]; then
    return 1
  fi
  diffmagic_dir_lock_assess_stale "$lockdir" "$stale_sec" "$init_grace_sec" || return 1
  trash="${lockdir}.reclaim.$$.$RANDOM"
  if mv "$lockdir" "$trash" 2>/dev/null; then
    rm -rf "$trash"
    return 0
  fi
  return 1
}

diffmagic_dir_lock_new_token() {
  printf '%s-%s-%s' "$$" "${HOSTNAME:-local}" "$(date +%s%N 2>/dev/null || date +%s)"
}

# Acquire: mkdir or reclaim+mkdir. Sets DIFFMAGIC_DIR_LOCK_TOKEN on success.
diffmagic_dir_lock_try_acquire() {
  local lockdir="${1:-$DIFFMAGIC_DIR_LOCK_PATH}"
  local stale_sec="${2:?stale_sec required}"
  local init_grace_sec="${3:-$(diffmagic_dir_lock_default_init_grace)}"

  DIFFMAGIC_DIR_LOCK_PATH="$lockdir"
  if mkdir "$lockdir" 2>/dev/null; then
    DIFFMAGIC_DIR_LOCK_TOKEN="$(diffmagic_dir_lock_new_token)"
    return 0
  fi
  diffmagic_dir_lock_try_reclaim_stale "$lockdir" "$stale_sec" "$init_grace_sec" || return 1
  mkdir "$lockdir" 2>/dev/null || return 1
  DIFFMAGIC_DIR_LOCK_TOKEN="$(diffmagic_dir_lock_new_token)"
  return 0
}

diffmagic_dir_lock_write_owner_metadata() {
  local lockdir="${1:-$DIFFMAGIC_DIR_LOCK_PATH}"
  local token="${2:-${DIFFMAGIC_DIR_LOCK_TOKEN:?}}"
  printf '%s\n' "$token" >"$lockdir/owner"
  date +%s >"$lockdir/started_epoch"
  printf '%s\n' "$$" >"$lockdir/pid"
}

diffmagic_dir_lock_finish_init() {
  local lockdir="${1:-$DIFFMAGIC_DIR_LOCK_PATH}"
  local pause_file="${DIFFMAGIC_DIR_LOCK_INIT_PAUSE_FILE:-}"
  if [[ -n "$pause_file" ]]; then
    touch "${pause_file}.owner-ready"
    while [[ -f "$pause_file" ]]; do
      sleep 0.01
    done
  fi
  touch "$lockdir/ready"
}

diffmagic_dir_lock_release_owned() {
  local lockdir="${1:-$DIFFMAGIC_DIR_LOCK_PATH}"
  local token="${2:-${DIFFMAGIC_DIR_LOCK_TOKEN:-}}"
  if [[ -z "$token" || ! -d "$lockdir" ]]; then
    return 0
  fi
  if [[ -f "$lockdir/owner" ]] && [[ "$(<"$lockdir/owner")" == "$token" ]]; then
    rm -rf "$lockdir"
  fi
}