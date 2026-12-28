#!/usr/bin/env bash
# LIN-11: offline stub test for `diffmagic run-upload` and repository-run parity.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENTRYPOINT="$ROOT/docker/entrypoint.sh"
LIB="$ROOT/scripts/diffmagic-directory-lock.sh"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

DIFFMAGIC_HOME="$WORK/opt"
STUB_SCRIPTS="$WORK/scripts-stub"
STUB_BIN="$WORK/bin"
DIFFMAGIC_ROOT="$DIFFMAGIC_HOME/Diffmagic"
WORKSPACE_ROOT="$DIFFMAGIC_HOME/workspace"
mkdir -p "$WORKSPACE_ROOT" "$STUB_SCRIPTS" "$STUB_BIN" "$DIFFMAGIC_ROOT/diffmagic/diffmagicmaven" \
  "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release"

install -m 0644 "$ROOT/scripts/diffmagic-pipeline.sh" "$STUB_SCRIPTS/"
install -m 0644 "$ROOT/scripts/stage-diffmagic-artifact.sh" "$STUB_SCRIPTS/"
install -m 0644 "$ROOT/scripts/diffmagic-directory-lock.sh" "$STUB_SCRIPTS/"

cat >"$STUB_SCRIPTS/materialize-public-git.py" <<'PY'
#!/usr/bin/env python3
import argparse
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("--output-root", required=True)
args, _ = parser.parse_known_args()
root = Path(args.output_root)
(root / "lhs").mkdir(parents=True, exist_ok=True)
(root / "rhs").mkdir(parents=True, exist_ok=True)
(root / "lhs" / "A.java").write_text("class A {}\n", encoding="utf-8")
(root / "rhs" / "A.java").write_text("class B {}\n", encoding="utf-8")
print('{"source_repository":"acme/demo","mode":"changed-files"}')
PY
chmod +x "$STUB_SCRIPTS/materialize-public-git.py"

printf '#!/bin/sh\necho entrypoint-difft\n' >"$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release/difft"
chmod +x "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/target/release/difft"
printf '#!/bin/sh\necho entrypoint-diffmagic\n' >"$DIFFMAGIC_ROOT/difftastic_for_diffmagic/diffmagic.sh"
chmod +x "$DIFFMAGIC_ROOT/difftastic_for_diffmagic/diffmagic.sh"

MAVEN_BIN="$DIFFMAGIC_ROOT/runtime/apache-maven-3.8.7/bin"
mkdir -p "$MAVEN_BIN"
cat >"$MAVEN_BIN/mvn" <<'MVN'
#!/bin/sh
case "$1" in
  -version|--version|-V)
    echo "Apache Maven 3.8.7 (offline stub)"
    exit 0
    ;;
esac
files="${FILES_DIR:?}"
for out in lhs.json rhs.json result.txt log.txt diff_components.json diff_nodes.json precomputed_diffs.json; do
  printf 'entrypoint-%s\n' "$out" >"$files/$out"
done
exit 0
MVN
chmod +x "$MAVEN_BIN/mvn"

# Offline stubs: the provenance block calls `java -version` and packaging calls `zip`.
printf '#!/bin/sh\necho "openjdk version stub (offline test)"\n' >"$STUB_BIN/java"
chmod +x "$STUB_BIN/java"
if ! command -v zip >/dev/null 2>&1; then
  cat >"$STUB_BIN/zip" <<'PY'
#!/usr/bin/env python3
import sys, zipfile
from pathlib import Path

args = [a for a in sys.argv[1:] if not a.startswith("-")]
archive, target = args[0], (args[1] if len(args) > 1 else ".")
base = Path(target)
with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as zf:
    for path in sorted(base.rglob("*")):
        if path.is_file():
            zf.write(path, path.relative_to(base).as_posix())
PY
  chmod +x "$STUB_BIN/zip"
fi

export DIFFMAGIC_HOME DIFFMAGIC_ROOT DIFFMAGIC_SCRIPTS_DIR="$STUB_SCRIPTS" DIFFMAGIC_PRIV_DROP=1
export DIFFMAGIC_REPO_CACHE="$WORK/cache/repos"
export MAVEN_HOME="$DIFFMAGIC_ROOT/runtime/apache-maven-3.8.7"
export PYTHONPATH="$ROOT/docker${PYTHONPATH:+:$PYTHONPATH}"
export PATH="$STUB_BIN:$MAVEN_HOME/bin:$PATH"

fail() { echo "FAIL: $*" >&2; exit 1; }

try_out_flock_nb() {
  local out="$1"
  local flock_file="$out/.diffmagic-run.flock"
  # shellcheck source=diffmagic-directory-lock.sh
  source "$LIB"
  diffmagic_flock_open_fd "$flock_file" 7
  if diffmagic_flock_try_exclusive 7; then
    diffmagic_flock_release_fd 7
    return 0
  fi
  diffmagic_flock_release_fd 7
  return 1
}

count_run_workspaces() {
  find "$WORKSPACE_ROOT" -maxdepth 1 -type d -name 'run.*' 2>/dev/null | wc -l | tr -d ' '
}

assert_timings_json() {
  local dir="$1"
  python3 - "$dir/timings.json" <<'PY'
import json, sys
with open(sys.argv[1], encoding="utf-8") as f:
    doc = json.load(f)
for key in ("schema_version", "started_ms", "finished_ms", "total_ms", "steps"):
    assert key in doc, key
assert isinstance(doc["steps"], list)
assert doc["finished_ms"] >= doc["started_ms"]
assert doc["total_ms"] == doc["finished_ms"] - doc["started_ms"]
PY
}

artifact_dir_for() { # out prefix
  # Runs keep only the compressed artifact in --out (D-017); extract it so the
  # tree assertions below can run against the zip contents.
  local out="$1" prefix="$2" zips zip dest
  zips="$(find "$out" -maxdepth 1 -type f -name "${prefix}-*.zip" | sort)"
  [[ -n "$zips" ]] || fail "no artifact zip for $prefix in $out"
  [[ "$(printf '%s\n' "$zips" | wc -l | tr -d ' ')" -eq 1 ]] || fail "multiple artifact zips: $zips"
  zip="$zips"
  local leaked
  leaked="$(find "$out" -maxdepth 1 -type d -name "${prefix}-*" ! -name '.*' | sort)"
  [[ -z "$leaked" ]] || fail "extracted artifact dir left in $out: $leaked"
  dest="$WORK/extracted/$(basename "${zip%.zip}")"
  rm -rf "$dest"
  mkdir -p "$dest"
  unzip -q "$zip" -d "$dest"
  printf '%s' "$dest"
}

assert_artifact_tree() { # out prefix
  local out="$1" prefix="$2" dir
  dir="$(artifact_dir_for "$out" "$prefix")"
  python3 - "$out" "$dir" <<'PY'
import hashlib, json, subprocess, sys, zipfile
from pathlib import Path

out_dir, artifact = Path(sys.argv[1]), Path(sys.argv[2])
required = ["lhs.json", "rhs.json", "result.txt", "log.txt",
            "diff_components.json", "diff_nodes.json", "precomputed_diffs.json"]
for name in required:
    path = artifact / "outputs" / name
    assert path.is_file() and path.stat().st_size > 0, name
manifest = json.loads((artifact / "manifest.json").read_text(encoding="utf-8"))
assert manifest.get("schema_version") == 2
checksums = manifest.get("file_checksums_sha256") or {}
assert checksums
for rel, want in checksums.items():
    data = (artifact / rel).read_bytes()
    assert hashlib.sha256(data).hexdigest() == want, rel
zip_path = out_dir / f"{artifact.name}.zip"
assert zip_path.is_file(), "zip missing"
subprocess.run(["unzip", "-t", str(zip_path)], check=True, capture_output=True)
with zipfile.ZipFile(zip_path) as zf:
    names = set(zf.namelist())
for rel in checksums:
    assert rel in names, rel
PY
}

# --- Repository mode remains backward-compatible -------------------------------
OUT_REPO="$WORK/out-repo"
mkdir -p "$OUT_REPO"
bash "$ENTRYPOINT" run acme/demo deadbeef deadbeef2 --out "$OUT_REPO" --prefix repo \
  >"$WORK/repo.log" 2>&1 || { cat "$WORK/repo.log"; fail "repository run failed"; }
assert_artifact_tree "$OUT_REPO" repo
assert_timings_json "$OUT_REPO"
python3 - "$(artifact_dir_for "$OUT_REPO" repo)" <<'PY'
import json, sys
from pathlib import Path
manifest = json.loads((Path(sys.argv[1]) / "manifest.json").read_text(encoding="utf-8"))
refs = manifest["input_references"]
assert refs.get("source_repository") == "acme/demo", refs
assert "source_kind" not in refs, refs
provenance = (Path(sys.argv[1]) / "provenance.txt").read_text(encoding="utf-8")
assert "Repository: acme/demo" in provenance
PY

# --- Upload mode ---------------------------------------------------------------
make_inputs() {
  local base="$1"
  rm -rf "$base"
  mkdir -p "$base/lhs/src/demo" "$base/rhs/src/demo"
  printf 'class A {}\n' >"$base/lhs/A.java"
  printf 'class B {}\n' >"$base/rhs/A.java"
  printf 'package demo;\npublic class Keep {}\n' >"$base/lhs/src/demo/Keep.java"
  printf 'package demo;\npublic class Keep {}\n' >"$base/rhs/src/demo/Keep.java"
  printf 'new file\n' >"$base/rhs/src/demo/Added.java"
}
INPUTS="$WORK/inputs"
make_inputs "$INPUTS"
OUT_UP="$WORK/out-upload"
mkdir -p "$OUT_UP"
bash "$ENTRYPOINT" run-upload --lhs "$INPUTS/lhs" --rhs "$INPUTS/rhs" --out "$OUT_UP" \
  --prefix upload --source-id upload-sess-1 >"$WORK/upload.log" 2>&1 \
  || { cat "$WORK/upload.log"; fail "run-upload failed"; }
assert_artifact_tree "$OUT_UP" upload
assert_timings_json "$OUT_UP"
UPLOAD_ART="$(artifact_dir_for "$OUT_UP" upload)"
python3 - "$UPLOAD_ART" <<'PY'
import json, sys
from pathlib import Path

artifact = Path(sys.argv[1])
manifest = json.loads((artifact / "manifest.json").read_text(encoding="utf-8"))
refs = manifest["input_references"]
assert refs["source_kind"] == "upload", refs
assert refs["mode"] == "upload", refs
assert refs["source_id"] == "upload-sess-1", refs
assert refs["materializer"] == "upload-adapter", refs
for forbidden in ("source_repository", "before_sha", "after_sha", "repository", "commit"):
    assert forbidden not in refs, (forbidden, refs)
sides = refs["sides"]
assert sides["lhs"]["files"] == 2 and sides["lhs"]["bytes"] == len(b"class A {}\n") + len(b"package demo;\npublic class Keep {}\n"), sides
assert sides["rhs"]["files"] == 3, sides
for side in ("lhs", "rhs"):
    digest = sides[side]["tree_sha256"]
    assert isinstance(digest, str) and len(digest) == 64 and all(c in "0123456789abcdef" for c in digest), digest
assert sides["lhs"]["tree_sha256"] != sides["rhs"]["tree_sha256"]
stats = refs["statistics"]
assert stats["changed_paths"] == 2, stats
assert stats["lhs_files"] == 2 and stats["rhs_files"] == 3, stats
provenance = (artifact / "provenance.txt").read_text(encoding="utf-8")
assert "Source kind: upload" in provenance, provenance
assert "Source id: upload-sess-1" in provenance, provenance
for line in ("Repository:", "Before:", "After:"):
    for raw in provenance.splitlines():
        assert not raw.startswith(line), (line, raw)
patch = (artifact / "input-diff.patch").read_text(encoding="utf-8")
assert "class A {}" in patch and "class B {}" in patch, patch
assert "Added.java" in patch, patch
assert "Keep.java" not in patch, "unchanged file must not appear in input diff"
PY

# Determinism: same inputs -> same tree digests; differing inputs -> different digest.
OUT_UP2="$WORK/out-upload-2"
mkdir -p "$OUT_UP2"
bash "$ENTRYPOINT" run-upload --lhs "$INPUTS/lhs" --rhs "$INPUTS/rhs" --out "$OUT_UP2" \
  --prefix upload2 >"$WORK/upload2.log" 2>&1 \
  || { cat "$WORK/upload2.log"; fail "second run-upload failed"; }
ART_UP2="$(artifact_dir_for "$OUT_UP2" upload2)"
python3 - "$UPLOAD_ART" "$ART_UP2" <<'PY'
import json, sys
from pathlib import Path
a = json.loads((Path(sys.argv[1]) / "manifest.json").read_text())["input_references"]
b = json.loads((Path(sys.argv[2]) / "manifest.json").read_text())["input_references"]
assert a["sides"] == b["sides"], (a["sides"], b["sides"])
assert b["source_id"] == "local", b
PY

# --- Defensive validation failures ---------------------------------------------
assert_rejected() { # tag expected-message args...
  local tag="$1" expected="$2"
  shift 2
  local out="$WORK/out-reject-$tag" ws_before ws_after log="$WORK/reject-$tag.log" rc
  mkdir -p "$out"
  ws_before="$(count_run_workspaces)"
  set +e
  bash "$ENTRYPOINT" run-upload "$@" --out "$out" --prefix "rej-$tag" >"$log" 2>&1
  rc=$?
  set -e
  [[ "$rc" -ne 0 ]] || fail "expected rejection for $tag"
  grep -q "$expected" "$log" || { cat "$log"; fail "missing diagnostic '$expected' for $tag"; }
  ws_after="$(count_run_workspaces)"
  [[ "$ws_after" -eq "$ws_before" ]] || fail "workspace residue after rejected $tag"
  try_out_flock_nb "$out" || fail "flock left held after rejected $tag"
  if find "$out" -maxdepth 1 -mindepth 1 ! -name '.diffmagic-run.flock' ! -name 'timings.json' | grep -q .; then
    fail "rejected $tag left output files"
  fi
}

BAD="$WORK/bad"
make_inputs "$BAD"
assert_rejected missing-rhs "not a directory" --lhs "$BAD/lhs" --rhs "$BAD/nope"
assert_rejected same-roots "must be different" --lhs "$BAD/lhs" --rhs "$BAD/lhs"
assert_rejected overlap-roots "must not overlap" --lhs "$BAD/lhs" --rhs "$BAD/lhs/src"
assert_rejected bad-source-id "invalid --source-id" --lhs "$BAD/lhs" --rhs "$BAD/rhs" --source-id "../etc/passwd"

make_inputs "$BAD"
ln -s /etc/hostname "$BAD/lhs/link.java"
assert_rejected symlink "symlink not allowed" --lhs "$BAD/lhs" --rhs "$BAD/rhs"

make_inputs "$BAD"
mkfifo "$BAD/rhs/pipe"
assert_rejected special "special file not allowed" --lhs "$BAD/lhs" --rhs "$BAD/rhs"

# --- Out-lock collision and failure cleanup in upload mode ---------------------
make_inputs "$INPUTS"
# Deterministic collision: hold the lock ourselves while a challenger runs.
OUT_BUSY="$WORK/out-upload-busy"
mkdir -p "$OUT_BUSY"
(
  # shellcheck source=diffmagic-directory-lock.sh
  source "$LIB"
  diffmagic_flock_open_fd "$OUT_BUSY/.diffmagic-run.flock" 6
  flock 6
  touch "$WORK/lock-ready"
  sleep 30
) &
lock_pid=$!
for _ in $(seq 1 200); do [[ -f "$WORK/lock-ready" ]] && break; sleep 0.02; done
set +e
bash "$ENTRYPOINT" run-upload --lhs "$INPUTS/lhs" --rhs "$INPUTS/rhs" --out "$OUT_BUSY" \
  --prefix challenger >"$WORK/upload-challenger.log" 2>&1
challenger_rc=$?
set -e
kill "$lock_pid" 2>/dev/null || true
wait "$lock_pid" 2>/dev/null || true
[[ "$challenger_rc" -ne 0 ]] || fail "upload challenger must fail on busy out lock"
grep -q 'already writing' "$WORK/upload-challenger.log" || { cat "$WORK/upload-challenger.log"; fail "missing busy diagnostic"; }
if find "$OUT_BUSY" -maxdepth 1 -mindepth 1 -type d ! -name '.*' | grep -q .; then
  fail "upload challenger left partial artifact"
fi

inject_upload_fail_recover() { # hook-var tag
  local hook="$1" tag="$2"
  local out="$WORK/out-upload-fail-$tag" ws_before ws_after rc
  mkdir -p "$out"
  ws_before="$(count_run_workspaces)"
  set +e
  env "$hook=1" bash "$ENTRYPOINT" run-upload --lhs "$INPUTS/lhs" --rhs "$INPUTS/rhs" \
    --out "$out" --prefix "$tag" >"$WORK/fail-$tag.log" 2>&1
  rc=$?
  set -e
  [[ "$rc" -ne 0 ]] || fail "expected $hook failure in upload mode"
  try_out_flock_nb "$out" || fail "flock still held after upload $hook"
  ws_after="$(count_run_workspaces)"
  [[ "$ws_after" -eq "$ws_before" ]] || fail "workspace residue after upload $hook"
  bash "$ENTRYPOINT" run-upload --lhs "$INPUTS/lhs" --rhs "$INPUTS/rhs" \
    --out "$out" --prefix "rec-$tag" >"$WORK/rec-$tag.log" 2>&1 \
    || { cat "$WORK/rec-$tag.log"; fail "upload recovery after $hook failed"; }
  assert_artifact_tree "$out" "rec-$tag"
  assert_timings_json "$out"
}
inject_upload_fail_recover DIFFMAGIC_RUN_FAIL_AFTER_OUT_LOCK upload-lock
inject_upload_fail_recover DIFFMAGIC_RUN_FAIL_AFTER_WORKSPACE upload-workspace
inject_upload_fail_recover DIFFMAGIC_RUN_FAIL_AFTER_MATERIALIZE upload-materialize

HOSTED_OUT="$WORK/hosted-run"
mkdir -p "$HOSTED_OUT/inputs/lhs" "$HOSTED_OUT/inputs/rhs"
printf 'class L {}\n' >"$HOSTED_OUT/inputs/lhs/L.java"
printf 'class R {}\n' >"$HOSTED_OUT/inputs/rhs/L.java"
bash "$ENTRYPOINT" run-upload --lhs "$HOSTED_OUT/inputs/lhs" --rhs "$HOSTED_OUT/inputs/rhs" \
  --out "$HOSTED_OUT" --prefix hosted-contract --source-id upload-hosted \
  >"$WORK/hosted.log" 2>&1 \
  || { cat "$WORK/hosted.log"; fail "hosted CONTRACT layout run-upload failed"; }
assert_artifact_tree "$HOSTED_OUT" hosted-contract

echo "entrypoint run-upload tests passed"
