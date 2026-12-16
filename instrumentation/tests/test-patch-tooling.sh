#!/usr/bin/env bash
# Offline tests for the instrumentation patch tooling.
#
# No upstream tree, no network, no build: throwaway git repos plus fixture
# patches. Asserts that apply-patches.sh and validate-patches.py fail closed.
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
scripts=$(cd "$here/../scripts" && pwd)
apply=$scripts/apply-patches.sh
validate=$scripts/validate-patches.py

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

fails=0
check() { # check <label> <expected-rc-signature: 0|nonzero> <rc> <output> <must-contain>
  local label=$1 want=$2 rc=$3 out=$4 needle=$5
  if [ "$want" = 0 ]; then
    if [ "$rc" -ne 0 ]; then
      echo "FAIL $label: rc=$rc"; echo "$out" | tail -5; fails=$((fails + 1)); return
    fi
  else
    if [ "$rc" -eq 0 ]; then
      echo "FAIL $label: expected failure, rc=0"; echo "$out" | tail -5; fails=$((fails + 1)); return
    fi
  fi
  if [ -n "$needle" ] && ! grep -q -- "$needle" <<<"$out"; then
    echo "FAIL $label: output missing '$needle'"; echo "$out" | tail -5; fails=$((fails + 1)); return
  fi
  echo "ok   $label"
}

g() { git -C "$1" -c user.name=fixture -c user.email=fixture@example "${@:2}"; }

# --- fixture source repo ----------------------------------------------------
src=$tmp/src
mkdir -p "$src"
g "$src" init -q -b main
g "$src" config user.name fixture
g "$src" config user.email fixture@example
printf 'one\n' >"$src/a.txt"
printf 'stay\n' >"$src/b.txt"
g "$src" add -A
g "$src" commit -q -m base
rev=$(g "$src" rev-parse HEAD)

mkdir -p "$tmp/patches"
printf 'two\n' >"$src/a.txt"
g "$src" diff >"$tmp/patches/P-001.patch"
g "$src" checkout -q -- .
printf 'three\n' >"$src/a.txt"
g "$src" diff >"$tmp/patches/P-002.patch"
g "$src" checkout -q -- .
# a patch that cannot apply to the pinned content
sed 's/^-one$/-zero/' "$tmp/patches/P-001.patch" >"$tmp/patches/P-bad.patch"
# a patch outside the allowlist
printf 'evil\n' >"$src/c.txt"
g "$src" add -A
g "$src" diff --cached >"$tmp/patches/P-outside.patch"
g "$src" reset -q
rm -f "$src/c.txt"

sha() { sha256sum "$1" | awk '{print $1}'; }

manifest() { # manifest <path> <revision> <patch-sha> <patch-file> <targets-json> <extra-patches-json>
  python3 - "$@" <<'PY'
import json, sys
path, rev, psha, pfile, targets, extra = sys.argv[1:7]
doc = {
    "schema_version": 1,
    "env": {"flag": "DIFFMAGIC_INSTRUMENTATION", "default": "1", "values": ["0", "1"]},
    "upstream": {"java": {"repo": "https://example.invalid/x", "revision": rev,
                          "allowed_paths": ["a.txt", "b.txt"]}},
    "events": ["file.diff", "stage.child"],
    "patches": [{"id": "P-001", "tree": "java", "status": "ready", "patch": pfile,
                 "sha256": psha, "targets": json.loads(targets),
                 "events": ["file.diff"]}] + json.loads(extra),
}
open(path, "w").write(json.dumps(doc, indent=2) + "\n")
PY
}

fresh() { # fresh <dir>: clone the fixture repo at the pinned revision
  rm -rf "$1"
  git clone -q "$tmp/src" "$1"
  g "$1" checkout -q "$rev"
  g "$1" config user.name fixture
  g "$1" config user.email fixture@example
}

MAN=$tmp/manifest.json
run() { # run <tree-dir> [extra args...] -> sets rc/out
  set +e
  out=$("$apply" --tree "java=$1" --patches-root "$tmp" --manifest "$MAN" "${@:2}" 2>&1)
  rc=$?
  set -e
}

sha001=$(sha "$tmp/patches/P-001.patch")
sha002=$(sha "$tmp/patches/P-002.patch")

# --- 1 clean apply ----------------------------------------------------------
manifest "$tmp/manifest.json" "$rev" "$sha001" patches/P-001.patch '["a.txt"]' '[]'
fresh "$tmp/r1"
run "$tmp/r1"
check "clean apply" 0 "$rc" "$out" "P-001: applied"
grep -qx two "$tmp/r1/a.txt" && echo "ok   clean apply changed the file" ||
  { echo "FAIL clean apply did not change a.txt"; fails=$((fails + 1)); }

# --- 2 dry run leaves the tree untouched ------------------------------------
fresh "$tmp/r2"
run "$tmp/r2" --dry-run
check "dry run" 0 "$rc" "$out" "dry run"
grep -qx one "$tmp/r2/a.txt" && echo "ok   dry run left the file alone" ||
  { echo "FAIL dry run modified the tree"; fails=$((fails + 1)); }

# --- 3 wrong revision -------------------------------------------------------
fresh "$tmp/r3"
g "$tmp/r3" commit -q --allow-empty -m drift
run "$tmp/r3"
check "wrong revision" nonzero "$rc" "$out" "manifest pins"
grep -qx one "$tmp/r3/a.txt" && echo "ok   wrong revision applied nothing" ||
  { echo "FAIL wrong revision touched the tree"; fails=$((fails + 1)); }

# --- 4 wrong sha256 ---------------------------------------------------------
manifest "$tmp/m4.json" "$rev" "$(printf '0%.0s' {1..64})" patches/P-001.patch '["a.txt"]' '[]'
fresh "$tmp/r4"
MAN=$tmp/m4.json run "$tmp/r4"
check "wrong sha256" nonzero "$rc" "$out" "sha256 mismatch"
MAN=$tmp/manifest.json

# --- 5 path outside the allowlist ------------------------------------------
manifest "$tmp/m5.json" "$rev" "$(sha "$tmp/patches/P-outside.patch")" patches/P-outside.patch '["c.txt"]' '[]'
fresh "$tmp/r5"
MAN=$tmp/m5.json run "$tmp/r5"
check "path outside allowlist" nonzero "$rc" "$out" "outside"
MAN=$tmp/manifest.json

# --- 6 patch that does not apply -------------------------------------------
manifest "$tmp/m6.json" "$rev" "$(sha "$tmp/patches/P-bad.patch")" patches/P-bad.patch '["a.txt"]' '[]'
fresh "$tmp/r6"
MAN=$tmp/m6.json run "$tmp/r6"
check "non-applying patch" nonzero "$rc" "$out" "does not apply"
[ ! -e "$tmp/r6/a.txt.rej" ] && echo "ok   no .rej left behind" ||
  { echo "FAIL .rej left behind"; fails=$((fails + 1)); }
grep -qx one "$tmp/r6/a.txt" && echo "ok   non-applying patch left the file alone" ||
  { echo "FAIL non-applying patch touched the tree"; fails=$((fails + 1)); }

# --- 7 partial apply stops before the second patch --------------------------
extra="[{\"id\": \"P-002\", \"tree\": \"java\", \"status\": \"ready\", \"patch\": \"patches/P-bad.patch\", \"sha256\": \"$(sha "$tmp/patches/P-bad.patch")\", \"targets\": [\"a.txt\"], \"events\": [\"file.diff\"]}]"
manifest "$tmp/m7.json" "$rev" "$sha001" patches/P-001.patch '["a.txt"]' "$extra"
fresh "$tmp/r7"
MAN=$tmp/m7.json run "$tmp/r7"
check "partial apply stops" nonzero "$rc" "$out" "P-002: patch does not apply"
[ ! -e "$tmp/r7/a.txt.rej" ] && echo "ok   partial apply left no .rej" ||
  { echo "FAIL partial apply left a .rej"; fails=$((fails + 1)); }
grep -qx two "$tmp/r7/a.txt" && echo "ok   partial apply kept P-001 only" ||
  { echo "FAIL partial apply state unexpected"; fails=$((fails + 1)); }
MAN=$tmp/manifest.json

# --- 8 planned patches are skipped, --require-ready is a hard error ---------
planned="[{\"id\": \"P-002\", \"tree\": \"java\", \"status\": \"planned\", \"patch\": \"patches/P-002.patch\", \"sha256\": null, \"targets\": [\"a.txt\"], \"events\": [\"file.diff\"]}]"
manifest "$tmp/m8.json" "$rev" "$sha001" patches/P-001.patch '["a.txt"]' "$planned"
fresh "$tmp/r8"
MAN=$tmp/m8.json run "$tmp/r8" --dry-run
check "planned skipped" 0 "$rc" "$out" "skipped=1"
MAN=$tmp/m8.json run "$tmp/r8" --require-ready
check "require-ready fails" nonzero "$rc" "$out" "require-ready"
MAN=$tmp/manifest.json

# --- 9 verify-only, instrumentation off, missing tree ----------------------
fresh "$tmp/r9"
run "$tmp/r9" --verify-only
check "verify-only" 0 "$rc" "$out" "verified"
grep -qx one "$tmp/r9/a.txt" && echo "ok   verify-only applied nothing" ||
  { echo "FAIL verify-only touched the tree"; fails=$((fails + 1)); }

INSTRUMENTATION=off run "$tmp/r9"
check "instrumentation off" 0 "$rc" "$out" "instrumentation disabled"

fresh "$tmp/r10"
set +e
out=$("$apply" --tree "java=$tmp/missing" --patches-root "$tmp" --manifest "$tmp/manifest.json" 2>&1)
rc=$?
set -e
check "missing tree" nonzero "$rc" "$out" "is not a git checkout"

set +e
out=$("$apply" --patches-root "$tmp" --manifest "$tmp/manifest.json" 2>&1)
rc=$?
set -e
check "no tree given" nonzero "$rc" "$out" "no --tree"

# --- 10 static validation of the real manifest -----------------------------
set +e
out=$(python3 "$validate" --manifest "$(cd "$scripts/.." && pwd)/manifest.json" --patches-root "$(cd "$scripts/.." && pwd)" 2>&1)
rc=$?
set -e
check "repo manifest validates" 0 "$rc" "$out" "validate-patches: ok"

if [ "$fails" -ne 0 ]; then
  echo "patch tooling tests failed: $fails"
  exit 1
fi
echo "patch tooling tests passed"
