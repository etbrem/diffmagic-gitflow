#!/usr/bin/env bash
# Validate and stage only the seven supported Diffmagic outputs.
set -euo pipefail
# shellcheck source=diffmagic-directory-lock.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/diffmagic-directory-lock.sh"
: "${FILES_DIR:?FILES_DIR is required}"
: "${PROVENANCE_FILE:?PROVENANCE_FILE is required}"
if [[ -z "${GITHUB_OUTPUT:-}" ]]; then
  GITHUB_OUTPUT="${DIFFMAGIC_OUTPUT_FILE:-$(mktemp)}"
  export _DIFFMAGIC_GITHUB_OUTPUT_TEMP="${GITHUB_OUTPUT}"
fi
required_outputs=(lhs.json rhs.json result.txt log.txt diff_components.json diff_nodes.json precomputed_diffs.json)
for name in "${required_outputs[@]}"; do
  file="$FILES_DIR/$name"
  if [[ ! -f "$file" || ! -s "$file" ]]; then
    echo "::error::Required Diffmagic output is missing or empty: $file"
    exit 1
  fi
done
for side in lhs rhs; do
  [[ -d "$FILES_DIR/$side" ]] || { echo "::error::Missing input directory: $FILES_DIR/$side"; exit 1; }
done
[[ -s "$PROVENANCE_FILE" ]] || { echo "::error::Missing provenance: $PROVENANCE_FILE"; exit 1; }
raw_diff_file="$(mktemp)"
diff_file="$(mktemp)"
trap 'rm -f "$raw_diff_file" "$diff_file"' EXIT
set +e
(cd "$FILES_DIR" && LC_ALL=C TZ=UTC diff --recursive --unified=3 --new-file --text lhs rhs) > "$raw_diff_file"
diff_status=$?
set -e
case "$diff_status" in 0|1) ;; *) echo "::error::GNU diff failed: $diff_status"; exit "$diff_status";; esac
sed -E 's/^((---|\+\+\+) .*)\t[0-9]{4}-[0-9]{2}-[0-9]{2} .*/\1/' "$raw_diff_file" > "$diff_file"
full_hash="$(sha256sum "$diff_file" | awk '{print $1}')"
prefix="${ARTIFACT_PREFIX:-diffmagic}"
prefix="$(printf '%s' "$prefix" | tr '[:upper:]' '[:lower:]')"
[[ "$prefix" =~ ^[a-z0-9][a-z0-9-]{0,31}$ ]] || { echo "::error::Invalid artifact prefix"; exit 1; }
artifact_name="$prefix-${full_hash:0:16}"
staging_parent="${STAGING_PARENT:-$GITHUB_WORKSPACE/artifact-staging}"
mkdir -p "$staging_parent"
final_path="$staging_parent/$artifact_name"
artifact_build="$(mktemp -d "$staging_parent/.${artifact_name}.XXXXXX")"
artifact_path="$artifact_build"
_cleanup_build() { rm -rf "$artifact_build" 2>/dev/null || true; }
trap '_cleanup_build; rm -f "$raw_diff_file" "$diff_file"' EXIT
mkdir -p "$artifact_path/outputs"
for name in "${required_outputs[@]}"; do install -m 0644 "$FILES_DIR/$name" "$artifact_path/outputs/$name"; done
install -m 0644 "$diff_file" "$artifact_path/input-diff.patch"
install -m 0644 "$PROVENANCE_FILE" "$artifact_path/provenance.txt"
export ARTIFACT_NAME="$artifact_name" FULL_HASH="$full_hash" ARTIFACT_PATH="$artifact_path"
export GITFLOW_COMMIT="${GITFLOW_COMMIT:-$GITHUB_SHA}"
export GITFLOW_REF="${GITFLOW_REF:-$GITHUB_REF}"
export DIFFTASTIC_REVISION="${DIFFTASTIC_REVISION:-unknown}"
export JAVA_REVISION="${JAVA_REVISION:-unknown}"
export MATERIALIZATION_FILE="${MATERIALIZATION_FILE:-}"
python3 - <<'PY'
import hashlib, json, os
from pathlib import Path
root = Path(os.environ["ARTIFACT_PATH"])
checksums = {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
             for p in sorted(root.rglob("*")) if p.is_file()}
try:
    inputs = json.loads(Path(os.environ["MATERIALIZATION_FILE"]).read_text()) if os.environ["MATERIALIZATION_FILE"] else {}
except (OSError, json.JSONDecodeError) as exc:
    raise SystemExit(f"Cannot read materialization provenance: {exc}")
manifest = {
  "schema_version": 2,
  "artifact_name": os.environ["ARTIFACT_NAME"],
  "identity": {"algorithm":"sha256","full_hash":os.environ["FULL_HASH"],
    "short_hash":os.environ["FULL_HASH"][:16],
    "input":"GNU diff --recursive --unified=3 --new-file --text lhs rhs; relative paths; LC_ALL=C; TZ=UTC; mtime suffixes removed",
    "scope":"Hash of the materialized input diff representation, not a complete snapshot or filesystem metadata."},
  "input_references": inputs,
  "source_revisions": {"gitflow_commit":os.environ["GITFLOW_COMMIT"],"gitflow_ref":os.environ["GITFLOW_REF"],
    "difftastic_source_sha":os.environ["DIFFTASTIC_REVISION"],"java_source_sha":os.environ["JAVA_REVISION"]},
  "toolchain_provenance_file":"provenance.txt",
  "file_checksums_sha256":checksums
}
(root/"manifest.json").write_text(json.dumps(manifest,indent=2,sort_keys=True)+"\n")
PY
staging_flock="$staging_parent/.publish-${artifact_name}.flock"
staging_flock_fd=9
LOCK_WAIT_MAX_SEC="${DIFFMAGIC_STAGING_LOCK_WAIT_SEC:-120}"
STAGING_FLOCK_HELD=""

diffmagic_flock_reject_legacy_dir_lock "$staging_parent/.lock-$artifact_name" "artifact staging publish" || exit 1

release_staging_flock() {
  if [[ -n "$STAGING_FLOCK_HELD" ]]; then
    diffmagic_flock_release_fd "$staging_flock_fd"
    STAGING_FLOCK_HELD=""
  fi
}

try_acquire_staging_flock() {
  if [[ -f "$final_path/manifest.json" ]]; then
    return 2
  fi
  diffmagic_flock_open_fd "$staging_flock" "$staging_flock_fd"
  if ! diffmagic_flock_try_exclusive "$staging_flock_fd"; then
    diffmagic_flock_release_fd "$staging_flock_fd"
    return 1
  fi
  STAGING_FLOCK_HELD=1
  DIFFMAGIC_FLOCK_PAUSE_FILE="${DIFFMAGIC_STAGING_LOCK_INIT_PAUSE_FILE:-}"
  diffmagic_flock_pause_if_requested
  return 0
}

publish_staged_artifact() {
  if [[ -f "$final_path/manifest.json" ]]; then
    artifact_path="$final_path"
    return
  fi
  rm -rf "$final_path"
  mv "$artifact_build" "$final_path"
  artifact_build=""
  artifact_path="$final_path"
}

if [[ -f "$final_path/manifest.json" ]]; then
  artifact_path="$final_path"
else
  wait_started=$(date +%s)
  while true; do
    if [[ -f "$final_path/manifest.json" ]]; then
      artifact_path="$final_path"
      break
    fi
    set +e
    try_acquire_staging_flock
    acq=$?
    set -e
    if [[ "$acq" -eq 2 ]]; then
      artifact_path="$final_path"
      break
    fi
    if [[ "$acq" -eq 0 ]]; then
      if [[ -f "$final_path/manifest.json" ]]; then
        artifact_path="$final_path"
      else
        publish_staged_artifact
      fi
      release_staging_flock
      break
    fi
    if [[ "$(($(date +%s) - wait_started))" -ge "$LOCK_WAIT_MAX_SEC" ]]; then
      echo "::error::Timed out waiting to publish artifact $artifact_name (flock $staging_flock)"
      exit 1
    fi
    sleep 0.05
  done
fi
_cleanup_build
trap 'rm -f "$raw_diff_file" "$diff_file"' EXIT
export ARTIFACT_PATH="$artifact_path"
if [[ -n "${GITHUB_SERVER_URL:-}" && -n "${GITHUB_REPOSITORY:-}" && -n "${GITHUB_RUN_ID:-}" ]]; then
  run_url="${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}"
else
  run_url="${DIFFMAGIC_RUN_URL:-local}"
fi
{
 echo "artifact_name=$artifact_name"
 echo "artifact_path=$artifact_path"
 echo "artifact_run_url=$run_url"
} >> "$GITHUB_OUTPUT"
echo "Staged artifact: $artifact_name"
echo "Staging path: $artifact_path"
