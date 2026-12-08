#!/usr/bin/env bash
# Stage the exact outputs from one Diffmagic run and derive a stable artifact identity.
set -euo pipefail

: "${FILES_DIR:?FILES_DIR must point to the active Difftastic Files directory}"
: "${DIFFMAGIC_ROOT:?DIFFMAGIC_ROOT must point to the Diffmagic umbrella checkout}"
: "${FIXTURE_ROOT:?FIXTURE_ROOT must point to the change_viewer examples checkout}"
: "${PROVENANCE_FILE:?PROVENANCE_FILE must point to installation-provenance.txt}"
: "${GITHUB_OUTPUT:?GITHUB_OUTPUT is required}"

required_outputs=(
  lhs.json
  rhs.json
  result.txt
  log.txt
  output.json
  diff_components.json
  diff_nodes.json
  precomputed_diffs.json
)

# Verify exact root-level outputs before staging or uploading anything.
for name in "${required_outputs[@]}"; do
  file="$FILES_DIR/$name"
  if [[ ! -f "$file" || ! -s "$file" ]]; then
    echo "::error::Required Diffmagic output is missing or empty: $file"
    exit 1
  fi
done

for side in lhs rhs; do
  if [[ ! -d "$FILES_DIR/$side" ]]; then
    echo "::error::Input directory is missing: $FILES_DIR/$side"
    exit 1
  fi
done

if [[ ! -s "$PROVENANCE_FILE" ]]; then
  echo "::error::Source/toolchain provenance is missing or empty: $PROVENANCE_FILE"
  exit 1
fi

# Hash GNU diff's stable textual representation. Run from FILES_DIR so headers
# contain relative lhs/... and rhs/... paths, never runner-specific absolute paths.
raw_diff_file="$(mktemp)"
diff_file="$(mktemp)"
trap 'rm -f "$raw_diff_file" "$diff_file"' EXIT
set +e
(
  cd "$FILES_DIR"
  LC_ALL=C TZ=UTC diff --recursive --unified=3 --new-file --text lhs rhs
) > "$raw_diff_file"
diff_status=$?
set -e

case "$diff_status" in
  0|1) ;; # 0 = identical; 1 = differences found. Both are valid comparisons.
  *)
    echo "::error::GNU diff failed with status $diff_status; no artifact will be staged."
    exit "$diff_status"
    ;;
esac

# GNU diff includes filesystem mtimes in unified file headers. Remove only
# those timestamp suffixes, retaining the relative lhs/... and rhs/... paths.
sed -E 's/^((---|\\+\\+\\+) .*)\\t[0-9]{4}-[0-9]{2}-[0-9]{2} .*/\\1/' "$raw_diff_file" > "$diff_file"

full_hash="$(sha256sum "$diff_file" | awk '{print $1}')"
short_hash="${full_hash:0:16}"

raw_prefix="${ARTIFACT_PREFIX:-}"
if [[ -z "$raw_prefix" ]]; then
  prefix="diffmagic"
else
  prefix="$(printf '%s' "$raw_prefix" | tr '[:upper:]' '[:lower:]')"
  if [[ ! "$prefix" =~ ^[a-z0-9][a-z0-9-]{0,31}$ ]]; then
    echo "::error::Invalid artifact prefix. Use 1-32 letters, digits or hyphens; the first character must be alphanumeric."
    exit 1
  fi
fi

artifact_name="$prefix-$short_hash"
staging_parent="${STAGING_PARENT:-$GITHUB_WORKSPACE/artifact-staging}"
artifact_path="$staging_parent/$artifact_name"
rm -rf "$artifact_path"
mkdir -p "$artifact_path/outputs"

for name in "${required_outputs[@]}"; do
  install -m 0644 "$FILES_DIR/$name" "$artifact_path/outputs/$name"
done
install -m 0644 "$diff_file" "$artifact_path/input-diff.patch"
install -m 0644 "$PROVENANCE_FILE" "$artifact_path/provenance.txt"

umbrella_revision="$(git -C "$DIFFMAGIC_ROOT" rev-parse HEAD)"
java_revision="$(git -C "$DIFFMAGIC_ROOT/diffmagic" rev-parse HEAD)"
difftastic_revision="$(git -C "$DIFFMAGIC_ROOT/difftastic_for_diffmagic" rev-parse HEAD)"
fixture_revision="$(git -C "$FIXTURE_ROOT" rev-parse HEAD)"

export ARTIFACT_NAME="$artifact_name"
export FULL_HASH="$full_hash"
export ARTIFACT_PATH="$artifact_path"
export UMBRELLA_REVISION="$umbrella_revision"
export JAVA_REVISION="$java_revision"
export DIFFTASTIC_REVISION="$difftastic_revision"
export FIXTURE_REVISION="$fixture_revision"

python3 - <<'PY'
import hashlib
import json
import os
from pathlib import Path

root = Path(os.environ["ARTIFACT_PATH"])
checksums = {}
for path in sorted(p for p in root.rglob("*") if p.is_file()):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    checksums[path.relative_to(root).as_posix()] = digest

manifest = {
    "schema_version": 1,
    "artifact_name": os.environ["ARTIFACT_NAME"],
    "identity": {
        "algorithm": "sha256",
        "full_hash": os.environ["FULL_HASH"],
        "short_hash": os.environ["FULL_HASH"][:16],
        "input": "GNU diff --recursive --unified=3 --new-file --text lhs rhs, run from the Files directory with LC_ALL=C and TZ=UTC; unified file-header mtime suffixes are removed before hashing",
        "scope": "This hash identifies the generated diff representation; it is not a hash of the complete input snapshots or filesystem metadata."
    },
    "input_references": {
        "mode": "fixture",
        "fixture": "0-kafka",
        "lhs": "Bitroix1/change_viewer/diff-files/0-kafka/lhs",
        "rhs": "Bitroix1/change_viewer/diff-files/0-kafka/rhs",
        "fixture_repository": "https://github.com/Bitroix1/change_viewer",
        "fixture_revision": os.environ["FIXTURE_REVISION"]
    },
    "source_revisions": {
        "gitflow_repository": os.environ.get("GITHUB_REPOSITORY"),
        "gitflow_commit": os.environ.get("GITHUB_SHA"),
        "gitflow_ref": os.environ.get("GITHUB_REF"),
        "diffmagic_umbrella": os.environ["UMBRELLA_REVISION"],
        "java_python_submodule": os.environ["JAVA_REVISION"],
        "difftastic_diffmagic_branch": os.environ["DIFFTASTIC_REVISION"],
        "change_viewer_fixture": os.environ["FIXTURE_REVISION"]
    },
    "toolchain_provenance_file": "provenance.txt",
    "file_checksums_sha256": checksums
}
(root / "manifest.json").write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
PY

run_url="${GITHUB_SERVER_URL:-https://github.com}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}"
{
  echo "artifact_name=$artifact_name"
  echo "artifact_path=$artifact_path"
  echo "artifact_run_url=$run_url"
} >> "$GITHUB_OUTPUT"

echo "Staged artifact name: $artifact_name"
echo "Local staging directory: $artifact_path"
echo "The uploaded GitHub Actions artifact will be scoped to workflow run $GITHUB_RUN_ID."
