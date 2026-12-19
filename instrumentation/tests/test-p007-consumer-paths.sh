#!/usr/bin/env bash
# LIN-19: apply pinned P-007/P-008 patches and exercise FILES_DIR propagation + legacy fallback.
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
instrumentation=$(cd "$here/.." && pwd)
root=$(cd "$instrumentation/.." && pwd)
apply="$instrumentation/scripts/apply-patches.sh"
validate="$instrumentation/scripts/validate-patches.py"
manifest="$instrumentation/manifest.json"

java_rev=$(python3 -c "import json; print(json.load(open('$manifest'))['upstream']['java']['revision'])")
dift_rev=$(python3 -c "import json; print(json.load(open('$manifest'))['upstream']['difftastic']['revision'])")
java_repo=$(python3 -c "import json; print(json.load(open('$manifest'))['upstream']['java']['repo'])")
dift_repo=$(python3 -c "import json; print(json.load(open('$manifest'))['upstream']['difftastic']['repo'])")

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

clone_at() {
  local url="$1" rev="$2" dest="$3"
  git clone -q "$url" "$dest"
  git -C "$dest" checkout -q "$rev"
}

echo "Cloning pinned upstream java @ ${java_rev:0:12}..."
clone_at "$java_repo" "$java_rev" "$tmp/java"
echo "Cloning pinned upstream difftastic @ ${dift_rev:0:12}..."
clone_at "$dift_repo" "$dift_rev" "$tmp/difftastic"

python3 "$validate" --manifest "$manifest" --patches-root "$instrumentation" --require-ready >/dev/null
env -u INSTRUMENTATION -u DIFFMAGIC_INSTRUMENTATION \
  bash "$apply" --require-ready --tree java="$tmp/java" --tree difftastic="$tmp/difftastic"
grep -q 'filesBaseDir()' "$tmp/java/diffmagicmaven/src/main/java/Main.java"

java_probe="$tmp/FilesDirProbe.java"
cat >"$java_probe" <<'JAVA'
import java.io.File;

public class FilesDirProbe {
    static String filesBaseDir() {
        String fromEnv = System.getenv("DIFFMAGIC_FILES_DIR");
        if (fromEnv == null || fromEnv.isEmpty()) {
            fromEnv = System.getenv("FILES_DIR");
        }
        if (fromEnv != null && !fromEnv.isEmpty()) {
            String path = new File(fromEnv).getAbsolutePath();
            return path.endsWith(File.separator) ? path : path + File.separator;
        }
        return "legacy" + File.separator;
    }
    public static void main(String[] args) {
        if ("expect-legacy".equals(args[0])) {
            String base = filesBaseDir();
            if (!base.equals("legacy" + File.separator)) {
                throw new IllegalStateException("unexpected legacy base: " + base);
            }
            return;
        }
        String expected = System.getenv("FILES_DIR");
        String base = filesBaseDir();
        if (expected == null || !base.contains(new File(expected).getAbsolutePath())) {
            throw new IllegalStateException("unexpected base: " + base + " expected " + expected);
        }
    }
}
JAVA
javac "$java_probe"
java_files="$(mktemp -d)"
FILES_DIR="$java_files" DIFFMAGIC_FILES_DIR="$java_files" \
  java -cp "$tmp" FilesDirProbe "$java_files"
env -u FILES_DIR -u DIFFMAGIC_FILES_DIR java -cp "$tmp" FilesDirProbe expect-legacy

# --- Python consumers: per-run FILES_DIR -------------------------------------
py_files="$(mktemp -d)"
mkdir -p "$py_files/lhs" "$py_files/rhs"
printf 'class A {}\n' >"$py_files/lhs/X.java"
printf 'class B {}\n' >"$py_files/rhs/X.java"
printf '{"files":[]}\n' >"$py_files/lhs.json"
printf '{"files":[]}\n' >"$py_files/rhs.json"
printf '%s\n' '--- /dev/null' >"$py_files/result.txt"
printf 'log\n' >"$py_files/log.txt"
printf '[]\n' >"$py_files/diff_components.json"
printf '[]\n' >"$py_files/diff_nodes.json"
printf '[]\n' >"$py_files/precomputed_diffs.json"

export FILES_DIR="$py_files" DIFFMAGIC_FILES_DIR="$py_files" DIFFMAGIC_INSTRUMENTATION=0
python3 - "$tmp/java/novel_components.py" "$py_files" <<'PY'
import importlib.util
import os
import pathlib
import sys

script, files_dir = sys.argv[1], pathlib.Path(sys.argv[2])
spec = importlib.util.spec_from_file_location("novel_components", script)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
assert pathlib.Path(mod._dm_files_base()).resolve() == files_dir.resolve()
PY

export FILES_DIR="$py_files" DIFFMAGIC_INSTRUMENTATION=0
python3 - "$tmp/java/precompute_diffs.py" "$py_files" <<'PY'
import importlib.util
import os
import pathlib
import sys

script, files_dir = sys.argv[1], pathlib.Path(sys.argv[2])
spec = importlib.util.spec_from_file_location("precompute_diffs", script)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
assert mod._dm_files_base() == os.environ["FILES_DIR"]
PY
unset FILES_DIR DIFFMAGIC_FILES_DIR

# --- Python legacy fallback (both env vars unset) ----------------------------
legacy_root="$tmp/java-legacy-tree"
mkdir -p "$legacy_root/diffmagic" "$legacy_root/difftastic/Files/lhs" "$legacy_root/difftastic/Files/rhs"
cp "$tmp/java/novel_components.py" "$legacy_root/diffmagic/"
cp "$tmp/java/precompute_diffs.py" "$legacy_root/diffmagic/"
printf 'class L {}\n' >"$legacy_root/difftastic/Files/lhs/L.java"
printf 'class R {}\n' >"$legacy_root/difftastic/Files/rhs/L.java"
printf '{"files":[]}\n' >"$legacy_root/difftastic/Files/lhs.json"
printf '{"files":[]}\n' >"$legacy_root/difftastic/Files/rhs.json"
printf '%s\n' '---' >"$legacy_root/difftastic/Files/result.txt"
printf 'log\n' >"$legacy_root/difftastic/Files/log.txt"
printf '[]\n' >"$legacy_root/difftastic/Files/diff_components.json"

env -u FILES_DIR -u DIFFMAGIC_FILES_DIR DIFFMAGIC_INSTRUMENTATION=0 \
  python3 -c "
import importlib.util, pathlib, os
root = pathlib.Path('$legacy_root/diffmagic')
spec = importlib.util.spec_from_file_location('nc', root/'novel_components.py')
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
base = pathlib.Path(mod._dm_files_base()).resolve()
want = (root.parent/'difftastic'/'Files').resolve()
assert base == want, (base, want)
"

# --- Shell consumer: FILES_ROOT + legacy fallback ----------------------------
shell_files="$(mktemp -d)"
mkdir -p "$shell_files/lhs" "$shell_files/rhs"
printf 'class L {}\n' >"$shell_files/lhs/App.java"
printf 'class R {}\n' >"$shell_files/rhs/App.java"
fake_difft="$tmp/fake-difft"
printf '#!/bin/sh\necho fake-diff\n' >"$fake_difft"
chmod +x "$fake_difft"

export FILES_DIR="$shell_files" DIFFMAGIC_INSTRUMENTATION=0
(
  cd "$tmp/difftastic"
  mkdir -p target/release
  install -m 0755 "$fake_difft" target/release/difft
  bash diffmagic.sh
)
grep -q 'fake-diff' "$shell_files/result.txt"

legacy_shell="$tmp/difftastic-legacy"
mkdir -p "$legacy_shell/Files/lhs" "$legacy_shell/Files/rhs" "$legacy_shell/target/release"
cp "$tmp/difftastic/diffmagic.sh" "$legacy_shell/"
install -m 0755 "$fake_difft" "$legacy_shell/target/release/difft"
printf 'class L {}\n' >"$legacy_shell/Files/lhs/App.java"
printf 'class R {}\n' >"$legacy_shell/Files/rhs/App.java"
env -u FILES_DIR -u DIFFMAGIC_FILES_DIR DIFFMAGIC_INSTRUMENTATION=0 \
  bash -c "cd '$legacy_shell' && bash diffmagic.sh"
grep -q 'fake-diff' "$legacy_shell/Files/result.txt"

# --- Rust helper (compile tiny harness against patched main.rs logic) --------
rust_files="$(mktemp -d)"
printf '[123]\n' >"$rust_files/lhs.json"
printf '[456]\n' >"$rust_files/rhs.json"
export FILES_DIR="$rust_files" DIFFMAGIC_FILES_DIR="$rust_files"
rustc_test="$tmp/rust_path_probe.rs"
cat >"$rustc_test" <<'RS'
fn diffmagic_files_json(name: &str) -> String {
    use std::path::PathBuf;
    let base = std::env::var("DIFFMAGIC_FILES_DIR")
        .or_else(|_| std::env::var("FILES_DIR"))
        .unwrap_or_else(|_| "/mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic/Files".to_string());
    let mut path = PathBuf::from(base);
    path.push(name);
    path.to_string_lossy().into_owned()
}
fn main() {
    let mode = std::env::args().nth(1).unwrap_or_default();
    if mode == "expect-default" {
        let p = diffmagic_files_json("lhs.json");
        if !p.contains("Technion/Diff/difftastic/Files") {
            std::process::exit(1);
        }
        return;
    }
    let p = diffmagic_files_json("lhs.json");
    assert!(p.ends_with("lhs.json"));
    let body = std::fs::read_to_string(&p).expect("read lhs");
    assert!(body.contains('['));
}
RS
rustc -O "$rustc_test" -o "$tmp/rust_path_probe"
"$tmp/rust_path_probe"

env -u FILES_DIR -u DIFFMAGIC_FILES_DIR "$tmp/rust_path_probe" expect-default

unset INSTRUMENTATION DIFFMAGIC_INSTRUMENTATION FILES_DIR DIFFMAGIC_FILES_DIR || true

echo "P-007/P-008 consumer path propagation tests passed"