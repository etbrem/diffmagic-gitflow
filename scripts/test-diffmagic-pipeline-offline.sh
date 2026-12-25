#!/usr/bin/env bash
# Dry-run scripts/diffmagic-pipeline.sh with fake Maven outputs (no network).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

DIFFMAGIC_ROOT="$WORK/Diffmagic"
FILES_DIR="$DIFFMAGIC_ROOT/difftastic_for_diffmagic/Files"
SCRIPTS_DIR="$ROOT/scripts"
mkdir -p "$FILES_DIR/lhs" "$FILES_DIR/rhs" "$DIFFMAGIC_ROOT/diffmagic/diffmagicmaven/lib"
mkdir -p "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release"
: >"$DIFFMAGIC_ROOT/diffmagic/diffmagicmaven/diffmagicmaven.jar"

printf '#!/bin/sh\necho difft-offline\n' >"$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release/difft"
chmod +x "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release/difft"
printf '#!/bin/sh\necho diffmagic-offline\n' >"$DIFFMAGIC_ROOT/difftastic_for_diffmagic/diffmagic.sh"
chmod +x "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/diffmagic.sh"

for name in lhs.json rhs.json result.txt log.txt diff_components.json diff_nodes.json precomputed_diffs.json; do
  echo "test-$name" >"$FILES_DIR/$name"
done
echo "lhs-src" >"$FILES_DIR/lhs/a.java"
echo "rhs-src" >"$FILES_DIR/rhs/a.java"

JAVA_BIN="$DIFFMAGIC_ROOT/runtime/bin"
mkdir -p "$JAVA_BIN"
cat >"$JAVA_BIN/java" <<JAVA
#!/bin/sh
case "\$1" in
  -version|--version) echo "openjdk version stub (offline test)"; exit 0 ;;
esac
files="\${FILES_DIR:?}"
for out in lhs.json rhs.json result.txt log.txt diff_components.json diff_nodes.json precomputed_diffs.json; do
  echo "offline-\$out" >"\$files/\$out"
done
exit 0
JAVA
chmod +x "$JAVA_BIN/java"

PROVENANCE_FILE="$WORK/provenance.txt"
echo "offline provenance" >"$PROVENANCE_FILE"
STAGING_PARENT="$WORK/staging"
MATERIALIZATION_FILE="$WORK/materialization.json"
cat >"$MATERIALIZATION_FILE" <<'JSON'
{"source_repository":"acme/demo","mode":"changed-files"}
JSON

export DIFFMAGIC_ROOT FILES_DIR PROVENANCE_FILE STAGING_PARENT MATERIALIZATION_FILE
export DIFFMAGIC_SCRIPTS_DIR="$SCRIPTS_DIR" ARTIFACT_PREFIX="offline"
export FILES_DIR
export PATH="$JAVA_BIN:$PATH"

bash "$SCRIPTS_DIR/diffmagic-pipeline.sh"

test -f "$WORK/staging-output.env" || test -d "$STAGING_PARENT"
ART_DIR="$(find "$STAGING_PARENT" -maxdepth 1 -mindepth 1 -type d | head -n1)"
test -f "$ART_DIR/manifest.json"
test -f "$ART_DIR/outputs/lhs.json"
echo "diffmagic pipeline offline dry-run passed"