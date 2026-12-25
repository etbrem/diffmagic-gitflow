#!/usr/bin/env bash
# Apply the instrumentation overlay to the pinned upstream trees.
#
# Fail closed: if anything is off (pin, sha256, patch does not apply, stray
# files) nothing further is applied and the script exits non-zero.
#
# Usage:
#   apply-patches.sh --tree java=/build/Diffmagic/diffmagic \
#                    --tree difftastic=/build/Diffmagic/difftastic_for_diffmagic \
#                    [--require-ready] [--dry-run] [--verify-only]
#
# Env:
#   INSTRUMENTATION=off | DIFFMAGIC_INSTRUMENTATION=0   skip everything, exit 0
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
root=$(cd "$here/.." && pwd)
manifest=${MANIFEST:-$root/manifest.json}
patches_root=${PATCHES_ROOT:-$root}
validator=$here/validate-patches.py

require_ready=0
dry_run=0
verify_only=0
declare -A trees=()

die() { echo "apply-patches: ERROR: $*" >&2; exit 1; }
note() { echo "apply-patches: $*"; }

while [ $# -gt 0 ]; do
  case $1 in
    --tree)
      [ $# -ge 2 ] || die "--tree needs name=path"
      case $2 in
        *=*) ;;
        *) die "--tree needs name=path, got '$2'" ;;
      esac
      trees[${2%%=*}]=${2#*=}
      shift 2
      ;;
    --tree=*)
      arg=${1#--tree=}
      case $arg in
        *=*) ;;
        *) die "--tree needs name=path, got '$arg'" ;;
      esac
      trees[${arg%%=*}]=${arg#*=}
      shift
      ;;
    --require-ready) require_ready=1; shift ;;
    --allow-planned) require_ready=0; shift ;;
    --dry-run) dry_run=1; shift ;;
    --verify-only) verify_only=1; shift ;;
    --manifest) [ $# -ge 2 ] || die "--manifest needs a path"; manifest=$2; shift 2 ;;
    --patches-root) [ $# -ge 2 ] || die "--patches-root needs a path"; patches_root=$2; shift 2 ;;
    -h|--help)
      sed -n '2,16p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) die "unknown argument '$1'" ;;
  esac
done

if [ "${INSTRUMENTATION:-}" = off ] || [ "${DIFFMAGIC_INSTRUMENTATION:-}" = 0 ]; then
  note "instrumentation disabled (INSTRUMENTATION=off); nothing applied"
  exit 0
fi

[ -f "$manifest" ] || die "manifest not found: $manifest"
[ -x "$validator" ] || [ -f "$validator" ] || die "validator not found: $validator"
command -v python3 >/dev/null || die "python3 is required"
command -v git >/dev/null || die "git is required"
if [ ${#trees[@]} -eq 0 ]; then die "no --tree name=path given"; fi

validate_args=(--manifest "$manifest" --patches-root "$patches_root" --plan)
if [ "$require_ready" -eq 1 ]; then validate_args+=(--require-ready); fi
plan=$(python3 "$validator" "${validate_args[@]}") || die "static validation failed"

applied=0
skipped=0
declare -A touched=()

while IFS=$'\t' read -r id tree status patch_rel sha revision; do
  [ -n "$id" ] || continue
  [ "$status" = ready ] || { skipped=$((skipped + 1)); continue; }
  dir=${trees[$tree]:-}
  [ -n "$dir" ] || die "$id: no --tree for '$tree'"
  [ -d "$dir/.git" ] || die "$id: $dir is not a git checkout"
  # Manifest paths are relative to the instrumentation root ("patches/P-001-…"),
  # so accept either the root or the patches dir as --patches-root.
  patch_file=""
  for candidate in "$patches_root/$patch_rel" "$root/$patch_rel" "$patches_root/$(basename "$patch_rel")"; do
    if [ -f "$candidate" ]; then patch_file=$candidate; break; fi
  done
  [ -n "$patch_file" ] || die "$id: patch missing: $patches_root/$patch_rel"

  head_sha=$(git -C "$dir" rev-parse HEAD 2>/dev/null) || die "$id: cannot read HEAD of $dir"
  [ "$head_sha" = "$revision" ] ||
    die "$id: $tree is at $head_sha, manifest pins $revision"

  actual_sha=$(sha256sum "$patch_file" | awk '{print $1}')
  [ "$actual_sha" = "$sha" ] ||
    die "$id: sha256 mismatch ($actual_sha != $sha)"

  if [ "$verify_only" -eq 1 ]; then
    note "$id: verified ($tree, ${sha:0:12})"
    continue
  fi

  git -C "$dir" apply --check --whitespace=nowarn "$patch_file" ||
    die "$id: patch does not apply cleanly to $tree"
  if [ "$dry_run" -eq 1 ]; then
    note "$id: applies ($tree, ${sha:0:12}) [dry run]"
    continue
  fi

  rej_before=$(find "$dir" -name '*.rej' -not -path '*/.git/*' | sort)
  changed_before=$(git -C "$dir" status --porcelain --untracked-files=no | sort)
  git -C "$dir" apply --whitespace=nowarn "$patch_file" ||
    die "$id: git apply failed on $tree"

  rej_after=$(find "$dir" -name '*.rej' -not -path '*/.git/*' | sort)
  if [ "$rej_before" != "$rej_after" ]; then
    die "$id: apply left new .rej files in $dir"
  fi
  # Only paths named by the patch may have changed.
  mapfile -t patch_paths < <(grep -E '^diff --git a/' "$patch_file" |
    sed -E 's|^diff --git a/(\S+) b/.*|\1|' | sort -u)
  # Paths this patch newly touched: ignore changes earlier patches left behind.
  mapfile -t changed < <(git -C "$dir" status --porcelain --untracked-files=no |
    grep -Fvx -f <(printf '%s\n' "$changed_before") |
    sed -E 's|^.. ||; s|^"||; s|"$||' | sort -u)
  for path in "${changed[@]}"; do
    [ -n "$path" ] || continue
    found=0
    for want in "${patch_paths[@]}"; do
      [ "$path" = "$want" ] && { found=1; break; }
    done
    [ "$found" -eq 1 ] || die "$id: unexpected change in $tree: $path"
  done

  touched[$tree]="$id"
  applied=$((applied + 1))
  note "$id: applied to $tree"
done <<<"$plan"

if [ "$dry_run" -eq 0 ] && [ "$verify_only" -eq 0 ]; then
  for tree in "${!touched[@]}"; do
    note "$tree: ${touched[$tree]} applied, HEAD still $(git -C "${trees[$tree]}" rev-parse --short HEAD)"
  done
fi
note "done (applied=$applied skipped=$skipped dry_run=$dry_run verify_only=$verify_only)"
