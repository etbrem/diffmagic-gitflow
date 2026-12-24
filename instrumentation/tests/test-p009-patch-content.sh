#!/usr/bin/env bash
# P-009 (trace logging): static content checks on the patch, without compiling Java.
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
instrumentation=$(cd "$here/.." && pwd)
manifest="$instrumentation/manifest.json"
patch="$instrumentation/patches/P-009-logging.patch"

fail() { echo "FAIL $*" >&2; exit 1; }
pass() { echo "ok   $*"; }

[ -f "$patch" ] || fail "missing $patch"

# Manifest entry: id, tree, status, patch path, sha256.
read -r id tree status rel sha < <(python3 - "$manifest" <<'PY'
import json, sys
m = json.load(open(sys.argv[1]))
e = [p for p in m["patches"] if p["id"] == "P-009"]
if len(e) != 1:
    print("MISSING MISSING MISSING MISSING MISSING"); raise SystemExit
e = e[0]
print(e["id"], e["tree"], e["status"], e["patch"], e["sha256"])
PY
)
[ "$id" = P-009 ] || fail "manifest has no single P-009 entry"
[ "$tree" = java ] || fail "P-009 tree is '$tree', expected java"
[ "$status" = ready ] || fail "P-009 status is '$status', expected ready"
[ "$rel" = patches/P-009-logging.patch ] || fail "P-009 patch path is '$rel'"
[ "$(sha256sum "$patch" | awk '{print $1}')" = "$sha" ] || fail "P-009 sha256 mismatch"
pass "manifest P-009 entry and sha256"

# The patch touches exactly the two allowlisted java files.
mapfile -t paths < <(grep -E '^diff --git a/' "$patch" | sed -E 's|^diff --git a/(\S+) b/.*|\1|' | sort)
[ "${#paths[@]}" -eq 2 ] || fail "expected 2 files, got ${#paths[@]}: ${paths[*]}"
[ "${paths[0]}" = diffmagicmaven/src/main/java/Main.java ] || fail "unexpected path ${paths[0]}"
[ "${paths[1]}" = novel_components.py ] || fail "unexpected path ${paths[1]}"
pass "patch touches only Main.java and novel_components.py"

added=$(mktemp)
trap 'rm -f "$added"' EXIT
grep -E '^\+' "$patch" | grep -vE '^\+\+\+' > "$added"

# D-004 gating in both helpers.
grep -q 'LOGGING_ENABLED' "$added" || fail "missing Main.java runtime gate"
grep -q 'DIFFMAGIC_INSTRUMENTATION' "$added" || fail "missing DIFFMAGIC_INSTRUMENTATION gate"
grep -q 'if mode in ("0", "off")' "$added" || fail "missing novel_components.py off gate"
pass "runtime gating present in both helpers"

# Functional trace calls kept: 1 definition + 13 calls (Main), 1 + 19 (python).
main_calls=$(grep -c 'logWithTimestamp(' "$added" || true)
py_calls=$(grep -c '_trace(' "$added" || true)
[ "$main_calls" -eq 14 ] || fail "Main.java logWithTimestamp lines: $main_calls, expected 14"
[ "$py_calls" -eq 20 ] || fail "novel_components.py _trace lines: $py_calls, expected 20"
pass "trace calls kept (Main 14, python 20)"

# D-003/D-007: no exclamation-only marker comments in the port.
if grep -Eq '^\+[[:space:]]*(//|#)!!![[:space:]]*$' "$added"; then
    fail "exclamation-only marker comment still added by P-009"
fi
pass "no exclamation-only marker comments"

echo "P-009 patch content tests passed"
