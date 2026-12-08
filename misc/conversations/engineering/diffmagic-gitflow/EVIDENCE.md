# Source audit and installation evidence

**Audit date:** 2026-12-08  
**Status:** Public GitHub metadata, pinned revisions, source trees, fixture inventory and static pipeline call graph verified. Clean checkout, build, headless execution and image inspection are NOT verified. A local clone attempt was blocked by DNS resolution.

## Public repositories and immutable revisions

| Role | Public repository | Revision / use | Evidence |
|---|---|---|---|
| Umbrella | [Diffmagic/Diffmagic](https://github.com/Diffmagic/Diffmagic) | `cd663e03084108d6290bf93d6c46629e6d3d5b60` | Commit and tree inspected through GitHub API |
| Java/JDT + Python | [Bitroix1/diffmagic](https://github.com/Bitroix1/diffmagic) | Umbrella gitlink `aa35f2546c879a247102c7b7365a818cab32f572` | Commit and recursive tree inspected |
| Customized Difftastic | [peleghila/difftastic_for_diffmagic](https://github.com/peleghila/difftastic_for_diffmagic) | Parent gitlink `5db893726257c79ead436867f4d2e9ec4fbef06d`; public `diffmagic` branch at `c83b1885c57b4fa3ff568e78a789f1ec072904dd` | Branch/commit inspected; `diffmagic.sh` exists at branch SHA |
| Example fixtures only | [Bitroix1/change_viewer](https://github.com/Bitroix1/change_viewer) | `diff-files/` at `e726e9a64ebe5a889d9015d28ce3e6665394c279` | Commit and recursive tree inspected |

### Umbrella commit and gitlinks

Umbrella commit:
- SHA: `cd663e03084108d6290bf93d6c46629e6d3d5b60`
- Message: `added submodules`
- Tree: `999eb6967171555233db126295df8823920522c0`

The tree contains:
- `.gitmodules` blob `ba12c76bbb8cad9f4a3fecd79aae1bc45cd60b5e`;
- `change_viewer` gitlink `e726e9a64ebe5a889d9015d28ce3e6665394c279`;
- `diffmagic` gitlink `aa35f2546c879a247102c7b7365a818cab32f572`;
- `difftastic_for_diffmagic` gitlink `5db893726257c79ead436867f4d2e9ec4fbef06d`.

The `.gitmodules` content maps to these public HTTPS URLs:
- `https://github.com/Bitroix1/diffmagic`
- `https://github.com/peleghila/difftastic_for_diffmagic`
- `https://github.com/Bitroix1/change_viewer`

This confirms public metadata and gitlinks, not a successful local submodule initialization.

## Required checkout procedure (no recursive submodules)

Do not run `git clone --recurse-submodules` or `git submodule update --init --recursive`. Only `diffmagic` and `difftastic_for_diffmagic` are code dependencies. The `change_viewer` gitlink must remain uninitialized.

```bash
git clone https://github.com/Diffmagic/Diffmagic.git
cd Diffmagic
git checkout --detach cd663e03084108d6290bf93d6c46629e6d3d5b60
git submodule sync
git submodule update --init -- diffmagic difftastic_for_diffmagic
```

Expected initial gitlinks:
- `diffmagic`: `aa35f2546c879a247102c7b7365a818cab32f572`
- `difftastic_for_diffmagic`: `5db893726257c79ead436867f4d2e9ec4fbef06d`

Then create `ln -sfn difftastic_for_diffmagic difftastic`, switch Difftastic to the exact branch commit below, and verify origins, clean trees and the uninitialized change_viewer gitlink.

## Difftastic compatibility pin

The public `diffmagic` branch resolved to:
- branch: `diffmagic`;
- commit: `c83b1885c57b4fa3ff568e78a789f1ec072904dd`;
- tree: `22dc20d6adc2dfc00f68e776246422466e6ddd08`.

The commit modifies `diffmagic.sh` to invoke `target/release/difft` rather than `difft_debug`. The script exists at this commit. The parent-pinned commit `5db8937...` is not the required branch version for this integration.

```bash
git -C difftastic_for_diffmagic fetch origin diffmagic
git -C difftastic_for_diffmagic checkout --detach c83b1885c57b4fa3ff568e78a789f1ec072904dd
git -C difftastic_for_diffmagic rev-parse HEAD
test -f difftastic_for_diffmagic/diffmagic.sh
```

The branch name is mutable; use the immutable SHA for the build.

## Example fixture inventory

The change-viewer commit `e726e9a64ebe5a889d9015d28ce3e6665394c279` has tree `acbb03227ce2325102660dbfd841af205e4f9f8e`. Its `diff-files/` subtree contains exactly three top-level fixture projects:
- `0-kafka`
- `1-maven-scm`
- `2-flink`

Tree inventory for `diff-files/`:
- 668 tree entries including directories;
- 215 blob files;
- 206 Java files;
- 9 JSON files.
The three projects contain 2, 95 and 6 Java files per side respectively (103 Java files on each side overall). No duplicate Java basenames were found within either side of each individual project in this inventory.

The Difftastic `diffmagic` branch has `Files/` tree `3ee0f2c508105466cbbb12a556be713f1a0ed826`. It contains:
- 162 tree entries including directories;
- 117 blob files;
- 38 Java files;
- 32 JSON files;
- 41 `.txt` files;
- 6 `.syntax` files.
Its layout includes root `Files/lhs/`, `Files/rhs/` and a collection of independent fixtures under `Files/Examples/`. Many examples reuse basenames such as `Prog.java`; keep each example isolated.

**Combination rule:** maintain source-specific roots and per-example subdirectories. Never flatten all examples into one global pair of directories. Preserve fixture provenance and detect collisions before copying. These fixtures are validation-only and must not enter the final runtime image.

## Java/JDT -> Difftastic -> Python call graph

### Java/JDT

Pinned Java/Python repository tree:
- commit: `aa35f2546c879a247102c7b7365a818cab32f572`;
- tree: `762218d240ea643cd0949164a7e9309b77cbfa2c`.

Entry point: `diffmagicmaven/src/main/java/Main.java`.

Source inspection establishes:
- Uses Eclipse JDT `ASTParser` directly; this entry point does not launch Eclipse IDE.
- Assumes current working directory `Diffmagic/diffmagicmaven`.
- Sets `BASE_DIR` to `../../difftastic/Files/`.
- Reads Java files recursively from `Files/lhs/` and `Files/rhs/`.
- Writes `lhs.json` and `rhs.json`.
- Invokes `../../difftastic/diffmagic.sh`, then `../../diffmagic/novel_components.py` and `../../diffmagic/precompute_diffs.py`.

Source-level limitations:
- Syntax maps use basename keys (`new File(filePath).getName()`), so same-named files in different directories can overwrite each other.
- LHS/RHS syntax IDs are assigned by interleaving sorted map entries; a source comment explicitly notes that added files break this ordering. The loop stops when either side's iterator is exhausted.
- `processFiles()` accesses `javaFiles.get(0)`; an empty Java side fails.
- The parser uses the first Java file's parent as its sourcepath.
- JDT compiler options set source, compliance and target platform to `24`.
- It constructs a classpath entry at `$JAVA_HOME/lib/rt.jar`, which is a legacy JDK layout assumption that must be tested with the selected JDK.

The POM declares JDT Core 3.44.0, Gson 2.8.9 and org.json 20231013. It does not declare an explicit Maven compiler-plugin configuration or Java release. The previous note claiming an explicit Java 17 release was incorrect.

### Difftastic

At the selected branch SHA, `Cargo.toml` declares package version `0.64.0`, Rust edition `2021`, minimum Rust version `1.74.1`, and binary `difft` at `src/main.rs`. The previous note claiming version `0.16.0` and edition `2018` was stale.

The shell wrapper:
- truncates `Files/result.txt`;
- enumerates Java files under `Files/lhs/`;
- compares a file only if the same relative path exists under `Files/rhs/`;
- runs `target/release/difft --width 200` and appends stdout/stderr to `result.txt`.

It does not process RHS-only additions. It also lacks strict shell error handling and can print its success message even if an individual `difft` invocation fails.

The Rust semantic comparison path reads the Java syntax JSON from these hardcoded absolute paths:

```text
/mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic/Files/lhs.json
/mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic/Files/rhs.json
```

This is a developer-machine path assumption. The supplied local setup creates a symlink under `/mnt/c/Users/Bitroix/Desktop/Technion/Diff`; a portable container solution is still required. A working-directory change alone cannot resolve this absolute path.

### Python

`novel_components.py`:
- reads `lhs.json`, `rhs.json`, `result.txt`;
- imports and uses `networkx`;
- writes `diff_components.json` and `diff_nodes.json`.

`precompute_diffs.py`:
- enumerates all files recursively under `lhs/` and `rhs/`;
- computes per-file text diffs;
- writes `precomputed_diffs.json`.
Its missing-input error branch uses `sys.stderr` and `sys.exit` without importing `sys`.

The structural-export adapter is not part of the required execution path.

### Failure propagation

`Main.executeScript()` records nonzero subprocess exits as warnings, catches process-start errors and continues. The outer `main()` catches exceptions and prints a stack trace without setting a nonzero process exit code. The shell wrapper likewise does not reliably propagate individual `difft` failures. A run wrapper must validate required outputs and propagate failure explicitly.

## Output inventory (source-derived, not runtime-verified)

The code paths indicate these files:
- `lhs.json`, `rhs.json` — Java syntax and name-resolution output;
- `log.txt` — Java entry-point log;
- `result.txt` — Difftastic semantic diff text;
- `diff_components.json`, `diff_nodes.json` — Python semantic post-processing;
- `precomputed_diffs.json` — Python file-level diff output.

The exact required/optional contract, formats, non-empty expectations and failure behavior must be established by a successful run. Do not report these as verified generated outputs yet.

## Local clean-clone attempt and blocker

A public clone was attempted from the current execution container:

```bash
git clone https://github.com/Diffmagic/Diffmagic.git
```

Observed result:
- exit status: `128`;
- error: `fatal: unable to access 'https://github.com/Diffmagic/Diffmagic.git/': Could not resolve host: github.com`.

The failure occurred at DNS resolution before Git connected to GitHub. No credential was supplied in the command. This does not establish whether the container has any ambient Git credential helper configured, and it does not validate the no-credential clone requirement.

The GitHub API connector did permit read-only inspection of the public repositories and files. It does not substitute for a local checkout/build/run.

## Remaining validation

- [ ] Fresh public clone in a network-enabled environment with no GitHub credentials configured.
- [ ] Initialize only the two code submodules; verify origins, exact SHAs, clean working trees and uninitialized change_viewer gitlink.
- [ ] Fetch only the pinned change_viewer `diff-files/` subtree; combine fixture roots with provenance and collision checks.
- [ ] Create the Difftastic symlink; checkout and record exact `diffmagic` branch SHA.
- [ ] Resolve the absolute JSON path and working-directory assumptions with minimal documented compatibility changes.
- [ ] Select and verify JDK/Maven/Rust/Python versions; build the Java and Rust components.
- [ ] Run the full semantic pipeline headlessly on representative fixtures, including added/deleted/empty-side cases.
- [ ] Verify outputs, error propagation and runtime command contract.
- [ ] Build and inspect the multi-stage image; prove it contains no source/build leftovers or change_viewer application code.
- [ ] Prove the final image runs without source cloning or compilation.

No installation gate has passed yet.

## Existing issue-comment Gitflow precedent (future phase)

The xMix workflow is a future precedent for exact commands, actor validation, immutable SHA pinning and least-privilege permissions. Reuse generic principles later; do not bring private xMix dependencies into Diffmagic installation.
