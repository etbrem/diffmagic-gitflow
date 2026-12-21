#!/usr/bin/env bash
# One pristine-image run: materialize into the hardcoded legacy Files dir,
# then run the ORIGINAL Main via mvn exec:java (no wrapper, no patches).
set -uo pipefail
repo=${REPO:?}; before=${BEFORE:?}; after=${AFTER:?}
mkdir -p /out
git config --global --add safe.directory "/cache/repos/$repo" 2>/dev/null || true
F=/opt/diffmagic/Diffmagic/difftastic_for_diffmagic/Files
rm -rf "$F/lhs" "$F/rhs"
rm -f "$F/lhs.json" "$F/rhs.json" "$F/result.txt" "$F/log.txt" \
      "$F/diff_components.json" "$F/diff_nodes.json" "$F/precomputed_diffs.json"
t0=$(date +%s%3N)
python3 /opt/diffmagic/scripts/materialize-public-git.py \
  --source-repository "$repo" --before "$before" --after "$after" \
  --output-root "$F" --cache-root /cache/repos > /out/materialize.log 2>&1
mat_rc=$?
t1=$(date +%s%3N)
cd /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven || exit 90
"${MAVEN_HOME:-/opt/diffmagic/Diffmagic/runtime/apache-maven-3.8.7}/bin/mvn" -B -q exec:java > /out/mvn.log 2>&1
mvn_rc=$?
t2=$(date +%s%3N)
for f in result.txt log.txt diff_components.json diff_nodes.json precomputed_diffs.json; do
  [ -e "$F/$f" ] && cp "$F/$f" /out/ 2>/dev/null
done
tr=$(grep -cE '^\[[0-9]{4}-[0-9]{2}-[0-9]{2} [0-9:.]+ ' /out/log.txt 2>/dev/null)
{
  echo "repo=$repo"
  echo "before=$before"
  echo "after=$after"
  echo "started=$(date -d "@$((t0/1000))" '+%Y-%m-%dT%H:%M:%S%z')"
  echo "mat_rc=$mat_rc"
  echo "mvn_rc=$mvn_rc"
  echo "mat_ms=$((t1-t0))"
  echo "mvn_ms=$((t2-t1))"
  echo "lhs_java_files=$(find "$F/lhs" -name '*.java' 2>/dev/null | wc -l)"
  echo "rhs_java_files=$(find "$F/rhs" -name '*.java' 2>/dev/null | wc -l)"
  echo "trace_lines=${tr:-0}"
  for f in lhs.json rhs.json result.txt log.txt diff_components.json diff_nodes.json precomputed_diffs.json; do
    if [ -f "$F/$f" ]; then
      printf '%s bytes=%s sha256=%s\n' "$f" "$(stat -c %s "$F/$f")" "$(sha256sum "$F/$f" | cut -d' ' -f1)"
    else
      printf '%s missing\n' "$f"
    fi
  done
} > /out/meta.txt
