# Source audit and installation evidence

**Audit date:** 2026-12-08  
**Status:** Public GitHub metadata and static source audit verified. A user-run Linux session has now verified a public clone, selective submodule initialization, examples-only sparse checkout, Difftastic release build and Maven-driven headless pipeline execution. The POM contents remain pending user input; the public Difftastic `diffmagic` branch is the accepted source selector, and the user confirms the Kafka output was acceptable. Image inspection is not verified.

## Public repositories and immutable revisions

| Role | Public repository | Revision / use | Evidence |
|---|---|---|---|
| Umbrella | [Diffmagic/Diffmagic](https://github.com/Diffmagic/Diffmagic) | `cd663e03084108d6290bf93d6c46629e6d3d5b60` | Commit and tree inspected through GitHub API |
| Java/JDT + Python | [Bitroix1/diffmagic](https://github.com/Bitroix1/diffmagic) | Umbrella gitlink `aa35f2546c879a247102c7b7365a818cab32f572` | Commit and recursive tree inspected |
| Customized Difftastic | [peleghila/difftastic_for_diffmagic](https://github.com/peleghila/difftastic_for_diffmagic) | Parent gitlink `5db893726257c79ead436867f4d2e9ec4fbef06d`; use public `diffmagic` branch and record resolved HEAD | User confirms branch selector is sufficient; installation workflow records resolved HEAD |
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

The root `pom.xml` in this Gitflow repository is now the explicit Maven build input (merged via PR #3). The installation workflow copies it into `Diffmagic/diffmagic/diffmagicmaven/pom.xml` before building. It sets compiler release 21, compiler plugin 3.13.0, exec plugin 3.5.0/main class `Main`, and dependencies JDT Core 3.44.0, Gson 2.8.9 and org.json 20231013. This differs from the unmodified upstream submodule POM; the CI workflow must test the committed root POM rather than assume the submodule POM works unchanged.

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

## Output inventory (runtime-verified)

Run #28 completed the Kafka pipeline and exact-root artifact validation. The seven required non-empty outputs are:

- `lhs.json`, `rhs.json` — Java syntax and name-resolution output;
- `log.txt` — Java entry-point log;
- `result.txt` — customized Difftastic semantic diff text;
- `diff_components.json`, `diff_nodes.json` — Python semantic post-processing;
- `precomputed_diffs.json` — Python file-level diff output.

The workflow deliberately does not require `output.json`; it is not a real output of this pipeline. Run #28 artifact inspection confirmed all seven files are present directly under the staged `outputs/` directory and non-empty.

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

## User-run local validation (2026-12-08)

The complete command sequence and observed output are transcribed in [LOCAL_VALIDATION.md](LOCAL_VALIDATION.md).

Verified by the user-run log:
- Public umbrella clone succeeded at `cd663e03084108d6290bf93d6c46629e6d3d5b60`.
- Only `diffmagic` and `difftastic_for_diffmagic` were initialized; their observed SHAs match the umbrella gitlinks.
- The `change_viewer` gitlink remained uninitialized.
- A separate filtered sparse checkout fetched only `diff-files/` at `e726e9a64ebe5a889d9015d28ce3e6665394c279`; all three example project directories were listed.
- The Difftastic release build completed and `difft --version` ran.
- Maven package/classpath and `compile exec:java` commands completed without a reported command failure.
- The Java -> shell/Difftastic -> Python execution chain ran and reported generated output files.

Not established by the log:
- Exact immutable SHA of the checked-out Difftastic `diffmagic` branch. The binary reported revision `5db893726`, conflicting with the previously audited candidate SHA `c83b1885c57b4fa3ff568e78a789f1ec072904dd`.
- The copied POM's contents and diff are pending user input. Leave a placeholder until the user supplies it; do not infer the changes.
- The user confirms the Kafka output was acceptable and explicitly instructs us to ignore the incidental `Prog.java` log line. The repeated `lhs/` prefix in the RHS listing is treated as a transcript anomaly, not an unresolved fixture failure.
- Semantic correctness of generated results. The log reports zero components but includes no expected-output comparison or output inspection.
- A portable solution to the hardcoded Windows/WSL JSON path. The run used a host-specific symlink under `/mnt/c/Users/Bitroix/...`.
- Any Docker build, image inspection or execution from the final image.

## Remaining validation

- [x] User-run public umbrella clone succeeded.
- [x] Initialize only the two code submodules; recorded SHAs match and the change_viewer gitlink remained uninitialized.
- [x] Fetch only the pinned change_viewer `diff-files/` subtree.
- [ ] Record the post-checkout Difftastic `diffmagic` branch SHA and reconcile it with the binary's reported revision.
- [ ] Inspect the copied POM diff against the public POM; reproduce the Maven build from a fresh checkout without importing files from another workspace.
- [ ] Resolve the mismatch between the staged Kafka paths and the `Prog.java` execution log; prove the exact input files read by Java.
- [ ] Record JDK, Maven, Python and OS versions.
- [ ] Replace the host-specific absolute-path symlink with a portable runtime fix.
- [ ] Validate output contents and expected semantics, including added/deleted/empty-side cases and failure propagation.
- [ ] Build and inspect the multi-stage image; prove it contains no source/build leftovers or change_viewer application code.
- [ ] Prove the final image runs without source cloning or compilation.

The assistant execution environment's earlier clone attempt still failed at DNS resolution; the user's separate Linux machine subsequently cloned successfully. The earlier failure does not negate the user-run result.

## Existing issue-comment Gitflow precedent (future phase)

The xMix workflow is a future precedent for exact commands, actor validation, immutable SHA pinning and least-privilege permissions. Reuse generic principles later; do not bring private xMix dependencies into Diffmagic installation.


## Actions validation status

Run [48115315642](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48115315642) completed the pre-artifact installation workflow. Run [48123925390](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48123925390) (#12) subsequently passed the staging-helper tests, customized Difftastic build, Maven build, and Kafka semantic pipeline, but failed at artifact staging. Its log shows the helper demanded an unrelated file not emitted by the pipeline; upload was skipped and GitHub listed zero artifacts. This is a validation defect, not a pipeline/build failure.

The run log is also evidence of a defect in that old verification step: recursive `find` selected stale files under `Files/Examples/` for some names. The actual current-run products relevant to the artifact contract were present directly under `Diffmagic/difftastic_for_diffmagic/Files/`:

- `lhs.json`, `rhs.json`;
- `result.txt`, `log.txt`;
- `diff_components.json`, `diff_nodes.json`;
- `precomputed_diffs.json`.

The PR branch now replaces recursive discovery with exact root-level checks and adds `.github/scripts/stage-diffmagic-artifact.sh`. It hashes the GNU diff representation of `Files/lhs` and `Files/rhs` (recursive, unified context of 3 lines, new-file handling, text mode, C locale, UTC). A normalization pass removes only unified-header filesystem timestamps while retaining relative file paths, so identical content produces the same hash even when mtimes differ. Exit statuses 0 and 1 are valid comparisons; other statuses fail. The artifact name is `diffmagic-<16-hex>` by default, or `<prefix>-<16-hex>`; the optional prefix is validated and lowercased. The manifest retains the full SHA-256, input references, source revisions, provenance and checksums.

The intended artifact contains the seven required generated outputs under `outputs/`, the hashed `input-diff.patch`, `provenance.txt`, and `manifest.json`. Upload uses `actions/upload-artifact@v4` with 30-day retention. The local staging directory is runner-local; the stable access link is the workflow run page. Run #12 exercised the helper and pipeline but produced no artifact because validation stopped before staging. Run [48129469327](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48129469327) succeeded end to end. All seven required outputs were validated and the artifact uploaded as `diffmagic-f7874c544ec8fefc` (artifact ID `16198607876`). Downloaded ZIP inspection confirmed exactly 10 files (seven outputs, input diff, provenance, manifest), nine of nine manifest checksums correct, and no source checkout, `.git`, unrelated files or `output.json`. This was a cold Difftastic and Maven compiled-output cache miss; both cache entries were saved. The Maven dependency cache was a hit. The next run must verify compiled-product cache hits and actual build skipping.

The issue-comment workflow includes a guarded follow-up comment step. Its end-to-end behavior was subsequently verified on the default branch: issue #11 triggered run [48190662130](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48190662130), which completed the validation, dispatch and result-posting jobs successfully; artifact `diffmagic-f7874c544ec8fefc` was uploaded and the result comment was posted to the triggering issue. See `LIVE_TESTS.md` for the full run and artifact evidence. The earlier statement that the workflow was gated and untested is historical and superseded.

The temporary WSL absolute-path symlink remains a validation workaround. A portable path fix, runtime-image validation, and execution for arbitrary user-provided directory/commit inputs remain separate outstanding work.


## Build-cache design (PR #2 current implementation)

The workflow uses native GitHub Actions caches, not persistent runner disks. The cache contents are limited to the customized Difftastic executable and Maven `target/classes` plus `cp.txt`. Maven dependencies are cached separately by setup-java. No source trees, `.git`, workspaces, fixtures, generated outputs or final artifacts are cached.

Cache restores now occur before upstream source checkout. The Difftastic cache is keyed by OS/architecture, Rust 1.75.0 and the exact public `diffmagic` branch SHA. For the audited SHA `c83b1885c57b4fa3ff568e78a789f1ec072904dd`, the existing v1 cache fingerprint is retained to reuse the previously saved binary; other source SHAs get distinct keys. The Maven compiled-output cache key includes OS, Java 21, root POM hash, exact Java source SHA and Maven version. There are no broad restore-key fallbacks.

On a cache hit, Difftastic and Java source checkouts are skipped, as are `cargo build --release` and `mvn package`. The workflow still downloads the three small runtime scripts at the exact recorded source revisions and sparse-checks out only the pinned `change_viewer/diff-files/` fixture subtree. Run #28 verified both compiled-product cache hits, skipped source/build steps, executed the Kafka pipeline, and uploaded the artifact.


## Final cache-first workflow validation — run #28

[GitHub Actions run 48134729264](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48134729264), commit `559f0aa7b647af66feee2b1a77b04b88bb73ce76`, completed successfully.

The logs establish:

- Maven dependency cache hit: `setup-java-Linux-x64-maven-242103ba1cbec3b9ba399171296431bdb8ca45d3a9e9f81bb5c0770e39b5897b`.
- Difftastic executable cache hit: `Linux-X64-difftastic-release-v1-rust-1.75.0-c83b1885c57b4fa3ff568e78a789f1ec072904dd-24bcd2baceadf646e19b0120ea9efe62b6a62676e7c1913addbc1cd5c030c394`.
- Maven compiled-output cache hit: `Linux-maven-build-v1-java-21-242103ba1cbec3b9ba399171296431bdb8ca45d3a9e9f81bb5c0770e39b5897b-242103ba1cbec3b9ba399171296431bdb8ca45d3a9e9f81bb5c0770e39b5897b-537c593de0d0445b8209e0d117db79f6dbcf4dcaf9ccc11d5aa6fcb7cb4f2dde-242103ba1cbec3b9ba399171296431bdb8ca45d3a9e9f81bb5c0770e39b5897b--aa35f2546c879a247102c7b7365a818cab32f572--1mApache-Maven-3.8.7-m-`.
- Both source checkout steps and both build steps were `skipped`.
- The only repository clone was the filtered sparse checkout of `Bitroix1/change_viewer` for the pinned fixture. The Difftastic and Java runtime scripts were fetched individually at their recorded commits.
- Provenance recorded `Difftastic cache hit: true` and `Maven compiled-output cache hit: true`.

Artifact `diffmagic-f7874c544ec8fefc` (ID `16201971698`) was uploaded. Its downloaded ZIP contains exactly 10 files: seven required outputs, `input-diff.patch`, `provenance.txt` and `manifest.json`. All nine manifest checksums match; `output.json`, source trees, `.git` and unrelated files are absent. The artifact's full input-diff hash is `f7874c544ec8fefc919af841b4f4f4f848cce367ed88273b4e0013f8ef0000dd`.


## Arbitrary-input execution implementation evidence (2026-12-08)

PR #2 now contains an initial implementation of cache-backed execution and materialization. The following are implementation facts from the branch, not yet new Actions validation results:

- run-diffmagic.yml accepts independent lhs, rhs, before, after, source_repository and artifact_prefix inputs.
- The Difftastic cache key/path and Maven compiled-output cache key/path are copied from install-diffmagic.yml; exact keys only, no fallback. Cache misses stop before upstream source checkout/build.
- Runtime scripts are fetched at the Difftastic branch SHA and Java source SHA. The root POM is copied into the Maven project, and the known WSL path symlink is recreated.
- materialize.py uses GitHub tree traversal for directories and compare metadata plus raw-file retrieval for before/after commits. File downloads are bounded to six concurrent workers. It skips Git symlinks and preserves nested paths.
- stage-diffmagic-artifact.sh no longer requires full Diffmagic or fixture Git checkouts. It consumes explicit materialization JSON and source SHA environment variables. The seven-output contract and GNU-diff-based artifact name remain.
- The issue command is now /diffmagic lhs=URL rhs=URL, /diffmagic before=SHA after=SHA, or either mixed pair. Authorization and issue checks remain in place.

### Prior validated cache/artifact baseline

Run 48134729264 (#28), commit 559f0aa7b647af66feee2b1a77b04b88bb73ce76, remains the last validated installation baseline. The job logs show Difftastic and Maven compiled-output cache hits; both source-checkout steps and both build steps were skipped. Artifact diffmagic-f7874c544ec8fefc (ID 16201971698) was downloaded again during this session. Its ZIP contains exactly 10 files (seven outputs, input-diff.patch, provenance.txt, manifest.json); all nine manifest SHA-256 entries match. The manifest still records the historical Kafka fixture for that historical artifact, as expected.

No Actions run on the newly modified execution/materializer code has yet been inspected. The current implementation is not yet certified for execution or artifact correctness.

### Explicit downstream limitations

The upstream pipeline remains unchanged: Java assumes Java files exist on both sides, maps syntax by basename (collision risk), and has fragile added/deleted ID assignment; diffmagic.sh only compares LHS files that have matching RHS paths; Java/shell subprocess failure propagation is weak. The materializer's ability to stage an addition/deletion does not establish that the semantic pipeline handles it correctly.


## Final validation evidence for cache-backed execution (2026-12-08)

### Materializer and staging tests

Run [48146673762](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48146673762) (#26) completed successfully. The materializer test script reported 14 tests passed. The staging-helper test passed with explicit arbitrary input provenance. The live before/after check used the same exact commit SHA for both sides and verified an empty compare result, zero changed paths, zero materialized files and empty LHS/RHS directories.

Earlier test run [48144852836](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48144852836) (#12) exposed a regression after changed-path symlink filtering: empty diffs still attempted a Git tree lookup and failed with 404. The materializer was corrected to short-circuit empty path lists; the later #26 run passed. The reusable smoke run [48144999121](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48144999121) (#1) also exposed the missing directory subtree prefix when constructing raw file URLs; that was fixed and retested successfully.

### Cache-backed reusable execution

Run [48146617863](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48146617863) (#8) completed successfully using the reusable workflow and the two pinned Kafka directory URLs. Logs show exact-key hits for:
- Difftastic release cache: Linux/X64, Rust 1.75.0, Difftastic SHA c83b1885c57b4fa3ff568e78a789f1ec072904dd and the preserved audited fingerprint.
- Maven compiled outputs: Java 21, root-POM hash, source SHA aa35f2546c879a247102c7b7365a818cab32f572 and Maven 3.8.7.
- The Maven classpath validation confirmed all 21 entries exist. The workflow did not check out Difftastic or Java source trees and did not rebuild either compiled product.

Materialization reported two files / 53,755 bytes on LHS and two files / 55,891 bytes on RHS, both at the exact e726e9a64ebe5a889d9015d28ce3e6665394c279 revision under diff-files/0-kafka/lhs and rhs. The Java/JDT → customized Difftastic → Python pipeline succeeded; all seven outputs passed non-empty validation and the artifact uploaded.

Artifact ID 16207523765, name cache-smoke-f7874c544ec8fefc, was downloaded and inspected. The archive has exactly 10 entries: seven required outputs, input-diff.patch, provenance.txt and manifest.json. All nine SHA-256 entries validate. No output.json, source tree, .git directory or unrelated file is present. The manifest records both supplied directory URLs, source repository, resolved commit, per-side file/byte counts, Gitflow commit/ref and both source SHAs.

### Validation boundaries

The live execution test covers directory+directory mode and the successful Kafka fixture. The live commit test covers only an empty before/after diff. Non-empty commit changes (modified, added, deleted and renamed), mixed directory/commit combinations, and symlink handling are covered by mocked/offline unit tests, not yet by a live GitHub non-empty commit comparison. The issue_comment listener and follow-up comment were subsequently exercised end to end on the default branch (run 48190662130); PR #2 is merged, not draft. See `LIVE_TESTS.md` for the current evidence.

A separate local-shell test run was not performed; the scripts were run by the Actions test job on GitHub-hosted Ubuntu 24.04.
## Final live changed-path and slash-ref evidence (2026-12-08)

Run [48148415560](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48148415560) (#31) completed successfully. In addition to the 14 offline materializer tests and staging tests, it exercised:

- Empty commit comparison: same exact SHA on both sides, zero changed paths, zero file downloads.
- Non-empty commit comparison: exact base 5ab9e75d20fa1fe26bf6e1245e67b093408482fc and head 04a7dc85b080938edd577fe30be27f1ecc0a1858. GitHub compare returned one modified file and one added file. Materialization produced the modified path on both sides and the added path only on RHS; the test asserted no unchanged paths were present.
- Slash-containing branch ref: the live URL used branch gitflow/issue-comment-bootstrap and subtree .github/scripts. Five files were retrieved per side at exact commit dc3dccaa9ebd05faaecdac615e5e554af4282eb0. This also exercised authenticated raw-content retrieval from the private repository.
- Cache contract test: exact cache-key formulas/paths matched install-diffmagic.yml, no restore-key fallback was present, both simulated cache-miss states failed early with the expected diagnostics, and the simulated cache-hit validation passed.

The same run restored both real compiled-product caches; Difftastic and Java source checkouts/builds were skipped. The Kafka installation smoke pipeline and artifact staging/upload also succeeded.

The earlier #29 and #30 failures were test-fixture expectation errors, not materializer failures: #29 supplied the two live-test commits in reverse order and correctly received an empty comparison; #30's chosen range contained one addition plus one modification, but its assertion expected only one modification. The corrected fixture and assertions passed in #31.
