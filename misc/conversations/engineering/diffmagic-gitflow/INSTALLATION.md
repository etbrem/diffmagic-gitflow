# Installation and runtime image

## Objective

Build the Diffmagic toolchain once from public upstream sources and publish a reusable runtime image. A normal analysis run should pull/use this image rather than cloning and compiling all repositories.

**Public-only requirement:** installation must not use private development forks, private repositories, personal access tokens or other GitHub credentials. The source clone/build must be reproducible by an ordinary user.

The execution target is a GitHub-hosted ephemeral Linux runner. A separate persistent VM/VPS is not required by the current architecture; the reusable, persistent component is the runtime image in GHCR.

## Public source inputs

| Role | Public repository | Revision / use |
|---|---|---|
| Umbrella | `https://github.com/Diffmagic/Diffmagic.git` | `main` at `cd663e03084108d6290bf93d6c46629e6d3d5b60` |
| Java/JDT + Python | `https://github.com/Bitroix1/diffmagic.git` | Umbrella gitlink `aa35f2546c879a247102c7b7365a818cab32f572` |
| Customized Difftastic | `https://github.com/peleghila/difftastic_for_diffmagic.git` | Start from the umbrella gitlink, then fetch and check out the public `diffmagic` branch; record the resolved HEAD as build provenance (no separate immutable SHA requirement) |
| Change-viewer examples only | `https://github.com/Bitroix1/change_viewer.git` | Read only `diff-files/` at `e726e9a64ebe5a889d9015d28ce3e6665394c279`; do not initialize or build the repository |

The umbrella's pinned `main` commit has public HTTPS mappings in `.gitmodules`. The three gitlinks match the SHAs above.

### Why the submodule repair matters

A gitlink records a commit SHA, not a remote URL. The umbrella repair commit `cd663e0...` added `.gitmodules` mappings for `diffmagic`, `difftastic_for_diffmagic` and `change_viewer`, retaining the pinned gitlinks.

## Reconstructing the required checkout

Do **not** use `--recurse-submodules` or `git submodule update --init --recursive`: `change_viewer` is not a runtime dependency. Initialize only the two code submodules:

```bash
git clone https://github.com/Diffmagic/Diffmagic.git
cd Diffmagic
git checkout --detach cd663e03084108d6290bf93d6c46629e6d3d5b60
git submodule sync
git submodule update --init -- diffmagic difftastic_for_diffmagic
```

Verify:
- `diffmagic` is at `aa35f2546c879a247102c7b7365a818cab32f572`;
- `difftastic_for_diffmagic` initially resolves to the parent gitlink `5db893726257c79ead436867f4d2e9ec4fbef06d`;
- both origins are the public HTTPS URLs above;
- the `change_viewer` gitlink remains uninitialized.

Do not run destructive cleanup against populated submodule directories or user changes.

## Example fixture sources

The validation corpus has two independent sources:

1. Difftastic examples: `difftastic_for_diffmagic/Files/` from the public `diffmagic` branch.
2. Change-viewer examples: only `diff-files/` from `Bitroix1/change_viewer` at the pinned commit.

Fetch only the change-viewer subtree. A filtered sparse checkout is one supported method:

```bash
git clone --filter=blob:none --no-checkout https://github.com/Bitroix1/change_viewer.git change_viewer-examples
git -C change_viewer-examples sparse-checkout init --cone
git -C change_viewer-examples sparse-checkout set diff-files
git -C change_viewer-examples checkout --detach e726e9a64ebe5a889d9015d28ce3e6665394c279
```

A narrow Git-tree retrieval is also acceptable. Do not initialize the umbrella `change_viewer` submodule, fetch its other application files or build the application.

### Verified tree inventory

The GitHub Git Trees API was inspected at the pinned commits:

| Source | Layout | Blob files | Java | JSON | Other |
|---|---|---:|---:|---:|---|
| change-viewer `diff-files/` | `0-kafka`, `1-maven-scm`, `2-flink` | 215 | 206 | 9 | — |
| Difftastic `Files/` | `Examples/`, root `lhs/`, root `rhs/` | 117 | 38 | 32 | 41 `.txt`, 6 `.syntax` |

The change-viewer corpus has 103 Java files per side across the three projects. The Difftastic `Files/Examples/` directory contains multiple independent fixtures, many of which reuse names such as `Prog.java`.

Keep fixtures isolated by source and example. Do not flatten the trees into a single `lhs/` or `rhs/` directory. Preserve source provenance in the validation manifest. The change-viewer Java files had no duplicate basenames within each side of each of the three individual projects in the inspected tree; that observation does not establish that arbitrary user directories are collision-free.

These examples are validation inputs, not production runtime dependencies. Do not include them in the final image.

## Difftastic compatibility pin and layout

The umbrella expects a directory named `difftastic`, while the submodule path is `difftastic_for_diffmagic`. Create the compatibility symlink:

```bash
ln -sfn difftastic_for_diffmagic difftastic
```

The parent-pinned Difftastic commit does not contain `diffmagic.sh`. The public `diffmagic` branch does. At this audit, the branch resolved to:

```text
c83b1885c57b4fa3ff568e78a789f1ec072904dd
```

Resolve and pin the exact SHA during the clean checkout; do not rely on a moving branch name:

```bash
git -C difftastic_for_diffmagic fetch origin diffmagic
git -C difftastic_for_diffmagic checkout --detach c83b1885c57b4fa3ff568e78a789f1ec072904dd
git -C difftastic_for_diffmagic rev-parse HEAD
test -f difftastic_for_diffmagic/diffmagic.sh
```

The customized Difftastic source has a second, more consequential path assumption described below: `src/main.rs` opens Java JSON files through a hardcoded Windows/WSL path.

## Actual pipeline call graph and compatibility constraints

The following are source-level observations from the pinned public source trees. They are not yet successful runtime tests.

### Java/JDT entry point

The Java entry point is `diffmagic/diffmagicmaven/src/main/java/Main.java`. It uses Eclipse JDT's `ASTParser` directly; no Eclipse IDE launch is present in this entry point. This is consistent with a headless Java process, but a successful headless run is still required.

The process assumes its current working directory is `Diffmagic/diffmagicmaven`:
- `BASE_DIR` is `../../difftastic/Files/`;
- it reads `Files/lhs/` and `Files/rhs/`;
- it invokes `../../difftastic/diffmagic.sh`;
- it invokes `../../diffmagic/novel_components.py` and `../../diffmagic/precompute_diffs.py`.

A runtime wrapper must establish this working directory and the expected `difftastic` path or replace the path assumptions through individually documented compatibility changes.

### Java syntax identity and path limitations

The Java code recursively enumerates Java files, but stores syntax trees in maps keyed by `new File(filePath).getName()` (basename), not repository-relative path. Two files named `Foo.java` in different packages can overwrite one another. The customized Difftastic parser also looks up JSON syntax by basename.

The ID assignment loop interleaves sorted LHS and RHS entries and contains a TODO noting that ordering breaks when files are added. It stops when either iterator is exhausted. This is not a correct generic added/deleted-file strategy.

`processFiles()` reads `javaFiles.get(0)` to choose a source path. An empty Java side therefore fails before parsing. A wrapper or compatibility patch must handle empty sides and added/deleted files explicitly without silently changing the semantic algorithm.

### Difftastic binary and hardcoded JSON path

At `c83b1885c57b4fa3ff568e78a789f1ec072904dd`, `diffmagic.sh`:
- clears `Files/result.txt`;
- enumerates Java files under `Files/lhs/`;
- invokes `target/release/difft --width 200 lhs-file rhs-file` only when the corresponding RHS file exists;
- appends output to `Files/result.txt`.

It does not process RHS-only additions, and it does not use `set -e`/strict pipeline failure handling. A failed `difft` invocation may not prevent the script from printing its success message or returning success.

In the Rust source, the semantic comparison path reads:

```text
/mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic/Files/lhs.json
/mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic/Files/rhs.json
```

This is a hardcoded developer-machine path, not a portable container path. The supplied local setup command creates a symlink into that path; the production runtime needs an explicit, documented compatibility solution. Do not assume changing the working directory fixes this absolute path.

### Python post-processing

The semantic post-processor is `diffmagic/novel_components.py`. It reads `lhs.json`, `rhs.json` and `result.txt`, uses `networkx`, and writes:
- `diff_components.json`;
- `diff_nodes.json`.

The separate `diffmagic/precompute_diffs.py` walks all files under `lhs/` and `rhs/` and writes `precomputed_diffs.json`. It is not the structural-export adapter. Its output should be retained only if the intended runtime/artifact contract needs it. Its error path references `sys.stderr`/ `sys.exit` without importing `sys`; this needs correction if that error path is expected to work.

### Java subprocess failure behavior

`Main.executeScript()` logs nonzero subprocess exits as warnings but does not fail the Java process. It also catches process-start errors and continues. The outer `main()` catches exceptions and prints a stack trace without setting a nonzero exit status. Consequently, a wrapper cannot trust the Java exit code as proof that all pipeline stages succeeded.

The runtime wrapper must validate each required output and ensure failures propagate. Any upstream compatibility patch must be recorded individually and must not alter the semantic matching algorithm.

### Maven and Java version findings

The pinned POM declares Eclipse JDT Core 3.44.0, Gson 2.8.9 and org.json 20231013. It does **not** declare a Maven compiler-plugin configuration or an explicit Java release. The Java source sets JDT compiler options to `24`.

`Main.java` also constructs a classpath entry at `$JAVA_HOME/lib/rt.jar`, a legacy JDK layout assumption. The build/runtime JDK must be selected and tested against the actual JDT code; do not assume Java 17 from the previous documentation. Record the exact JDK and Maven versions after a real build.

### Corrected Difftastic build metadata

The inspected Difftastic `Cargo.toml` at the selected `diffmagic` branch identifies:
- package version `0.64.0`;
- Rust edition `2021`;
- minimum Rust version `1.74.1`;
- binary target `difft` at `src/main.rs`.

The earlier evidence text describing version `0.16.0` and edition `2018` was stale and is superseded by this source inspection.



## GitHub Actions installation validation

The workflow `.github/workflows/install-diffmagic.yml` is intended to reproduce the known Kafka smoke run on a fresh `ubuntu-24.04` runner.

Its current sequence is:

1. Check out this Gitflow repository for the workflow, staging tests and authoritative root `pom.xml`.
2. Install system prerequisites, set up Temurin Java 21 with Maven dependency caching, and install Rust 1.75.0.
3. Resolve the public Difftastic `diffmagic` branch SHA using `git ls-remote`; use the pinned Java source revision `aa35f2546c879a247102c7b7365a818cab32f572`. This does not clone either repository.
4. Restore the customized Difftastic executable cache and Maven compiled-output cache before any upstream source checkout.
5. On a cache miss only, fetch the exact corresponding source commit and build. On a hit, skip both the source checkout and the build. Cache keys preserve the previously saved v1 entries and include exact source/toolchain/build-input identity.
6. Assemble the minimal runtime: restore the cached executable/classes, install the root POM, and download only `diffmagic.sh`, `novel_components.py` and `precompute_diffs.py` at their exact recorded source revisions. Recreate the known temporary WSL-path symlink on the ephemeral runner.
7. Sparse-check out only `change_viewer/diff-files/` at the pinned fixture commit, stage the Kafka pair, run Maven's `exec:java`, validate the seven required outputs and upload the curated artifact.

Run [48134729264](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48134729264) (#28) validated this sequence with both compiled-product caches restored. The Difftastic and Java source checkout steps and both build steps were skipped; the only upstream repository clone was the sparse fixture checkout. The three small runtime scripts were downloaded individually. The Kafka pipeline and artifact upload succeeded. The run #28 artifact was downloaded and inspected: exactly 10 files, nine of nine manifest checksums correct, and no source tree, `.git`, unrelated files or `output.json`.

The workflow is a validation harness, not the production runtime or issue-command executor. It still uses the known absolute-path workaround; this does not close the portable-path issue. Earlier runs #12 and #21 are historical evidence: #12 exposed the obsolete extra-file requirement, while #21 verified the corrected artifact contract on a cold build. Run #28 validates the final cache-first flow with warm caches.

### Output contract and future artifact

Run `48115315642` established the exact root output directory as `Diffmagic/difftastic_for_diffmagic/Files/`. Its log showed that recursive `find` could select stale fixtures under `Files/Examples/` for `rhs.json` and `log.txt`. The corrected workflow checks only these seven exact files directly under `Files/`, and fails if any is missing or empty:

- `lhs.json`, `rhs.json`;
- `result.txt`, `log.txt`;
- `diff_components.json`, `diff_nodes.json`;
- `precomputed_diffs.json`.

The artifact helper stages only those seven files under `outputs/`; it does not search the checkout recursively or include unrelated root files. It also includes `input-diff.patch` and `provenance.txt`, plus `manifest.json`.

### Build-product cache behavior

The workflow caches only these compiled products:

- `Diffmagic/difftastic_for_diffmagic/target/release/difft`;
- `Diffmagic/diffmagic/diffmagicmaven/target/classes` and generated `cp.txt`.

Maven dependencies are cached separately by `actions/setup-java`. No upstream source tree, `.git`, Cargo registry, workspace, fixture, generated pipeline output or final artifact is part of a cache.

The Difftastic cache is keyed by runner OS/architecture, Rust 1.75.0 and the exact public `diffmagic` branch commit. The existing cache fingerprint for the audited commit is retained so the workflow can reuse the already-saved v1 cache; any other branch commit produces a different key. The Maven compiled-output cache is keyed by runner, Java 21, the committed root POM hash, the exact Java source commit and Maven version. There are no broad restore-key fallbacks.

The cache restore steps precede source checkout. On an exact hit, the corresponding Java/Difftastic source checkout and build are skipped. The workflow still retrieves the Kafka fixture and the three runtime scripts required by `Main`; this is deliberately narrower than checking out either full source repository. Run #28 proves both compiled caches hit and the pipeline still executes successfully.

### Artifact identity and publication

The helper runs GNU `diff --recursive --unified=3 --new-file --text lhs rhs` from the exact `Files/` directory with `LC_ALL=C` and `TZ=UTC`. The recursive output retains relative `lhs/...` and `rhs/...` paths; a normalization pass removes only the filesystem-mtime suffixes from unified file headers, avoiding runner-specific paths and timestamp-dependent hashes. GNU diff's C-locale directory ordering and fixed three-line context make the representation stable. Exit status 0 (identical inputs) and 1 (differences found) are valid; all other statuses fail before staging/upload.

SHA-256 is calculated over the diff output. The artifact name is `diffmagic-<first-16-hex>` by default, or `<prefix>-<first-16-hex>` when a valid 1–32 character alphanumeric/hyphen prefix is supplied. Prefixes are normalized to lowercase. The manifest retains the full hash and documents that it identifies the diff representation, not complete input snapshots or filesystem metadata.

The manifest includes input references, source revisions, toolchain provenance, and SHA-256 checksums for staged files (excluding the manifest itself). The curated directory is uploaded using `actions/upload-artifact@v4` with 30-day retention. The local staging path exists only on the runner; the workflow run page is the stable access point for the uploaded artifact.

The optional prefix is exposed by `workflow_dispatch` and accepted by the reusable workflow input contract. The existing issue-comment command syntax is unchanged. Its follow-up comment is conditional on successful reusable-workflow completion and a non-empty artifact-name output. Since the reusable workflow remains gated pending a validated runtime image, comment delivery is not yet end-to-end operational.
## Runtime image design

Use a multi-stage Dockerfile.

**Builder stage**
- Install a tested JDK, Maven, Rust toolchain, C/C++ compiler and only required Python build dependencies.
- Clone/check out public sources at explicit immutable revisions.
- Initialize only the two required code submodules.
- Fetch only change-viewer's pinned `diff-files/` subtree for validation.
- Apply the symlink and Difftastic branch/pin compatibility steps.
- Compile Java classes and collect only required Maven runtime dependencies.
- Build customized `difft` using Cargo release mode.
- Prepare the exact Python scripts/modules and runtime dependencies.
- Assemble the runtime payload in a dedicated staging directory.

**Runtime stage**
- Use a compatible minimal base.
- Install only runtime libraries/runtimes needed by Java, Python and `difft`.
- Copy compiled Java classes/JAR dependencies, the `difft` executable, required Python modules/scripts and wrappers.
- Include source revision labels/provenance.
- Exclude source checkouts, `.git`, Maven `target/` trees wholesale, Cargo registry/target, compilers, package caches, validation fixtures and all change-viewer application code.

Determine the exact runtime script set from the real call graph. Runtime Python scripts are allowed where required; full source checkouts and build leftovers are not.

## Persistent image and cache

Initial registry target: GHCR. Publish a versioned image from a trusted installation workflow only after the clean build and runtime gates pass. Use immutable image digests in future run workflows; tags are aliases only.

Use BuildKit/buildx layer caching to accelerate builds. The runtime image must be independently executable and must not need source repositories or build tools at run time.

The Gitflow repository is currently private. Making it public and making the runtime package externally accessible are separate release decisions; do not change visibility as part of installation validation.

## Installation and runtime interfaces

The stable runtime interface should accept prepared `lhs/` and `rhs/` directories plus an output directory and optional provenance metadata. It should not know whether inputs came from GitHub directory URLs or commit SHAs; that distinction belongs in the future input preparer.

Do not build separate, drifting installation implementations. First stabilize the build contract; then have a future installation workflow call the same scripts. Runtime execution must not run Maven/Cargo builds or download source repositories.

## User-run local validation (2026-12-08)

A user-run Linux session has now demonstrated the following steps: public umbrella clone; detached checkout of the umbrella commit; selective initialization of only `diffmagic` and `difftastic_for_diffmagic`; sparse checkout of only `change_viewer/diff-files`; creation of the `difftastic` compatibility symlink; Difftastic release build; Maven package/classpath build; and a headless Java -> shell/Difftastic -> Python execution sequence. The complete transcript-derived commands, outputs and caveats are recorded in [LOCAL_VALIDATION.md](LOCAL_VALIDATION.md).

This is **partial validation**, not yet a clean reproducible installation:

- The user checked out the moving `diffmagic` branch but did not record its post-checkout SHA. The binary reported revision `5db893726`, which conflicts with the previously audited candidate SHA `c83b1885c57b4fa3ff568e78a789f1ec072904dd`; reconcile before pinning the build.
- The local run copied `pom.xml` from another local checkout before Maven ran; the transcript did not capture that file's contents. PR #3 has since added a root `pom.xml` to this Gitflow repository. The Actions workflow now copies this committed root POM into the upstream Maven project and builds with Java 21. This makes the CI input explicit, but does not prove the committed file is byte-identical to the POM used in the earlier local run.
- The Rust code's hardcoded `/mnt/c/Users/Bitroix/...` path was satisfied with a host-specific symlink. A portable runtime fix remains necessary.
- The user confirms the Kafka output was OK and explicitly says to ignore the incidental `Prog.java` log line. Do not treat it as a fixture failure. The RHS `find` output repeats the `lhs/` prefix in the pasted transcript; retain it as a transcript anomaly, not a blocker.
- No Docker image was built or inspected.

The earlier clone attempt from the assistant execution environment still failed at DNS resolution; the user's separate Linux machine subsequently cloned successfully. The two observations are not contradictory.

The earlier reference to `validation/run-paper-example.sh` and `setup-difft-json-paths.sh` is not present in the inspected pinned `Bitroix1/diffmagic` or umbrella trees. Do not treat those scripts as part of the verified upstream contract.

Do not mark the clean-install, semantic-correctness or image gates as passed until a fresh run uses a fully recorded immutable source state, does not copy untracked files from another workspace, processes the intended fixture, validates outputs and builds/inspects the final image.


## Cache-backed reusable execution (PR #2)

The issue-triggered execution path does not require a runtime image. It restores the two existing compiled-product caches populated by install-diffmagic.yml:

- Diffmagic/difftastic_for_diffmagic/target/release/difft;
- Diffmagic/diffmagic/diffmagicmaven/target/classes and Diffmagic/diffmagic/diffmagicmaven/cp.txt.

The Difftastic key retains the existing runner OS/architecture, Rust 1.75.0, exact public diffmagic branch SHA and audited fingerprint. The Maven key retains the installation workflow's exact Java 21, root-POM hash, source SHA and Maven-version composition. Maven dependencies remain separately cached by actions/setup-java@v4. No broad restore-key fallback is used. A cache miss fails before any upstream source checkout or compilation and instructs the operator to run install-diffmagic.yml.

On a cache hit, the reusable workflow checks out only this Gitflow repository, installs the root POM into the Maven project, downloads the three runtime scripts at the immutable source revisions, and restores the established directory/symlink layout. It does not fetch Difftastic or Java source trees. The legacy WSL absolute-path symlink is recreated on the runner and remains a known compatibility workaround.

### Input materialization

.github/scripts/materialize.py accepts independent optional selectors:

- --lhs URL populates Files/lhs/;
- --rhs URL populates Files/rhs/;
- --before SHA populates Files/lhs/;
- --after SHA populates Files/rhs/.

Exactly one selector must be supplied per side. Directory URLs resolve owner, repository, branch/tag/ref (including refs containing slashes) and subtree. The subtree is traversed via Git Trees API calls; only regular-file blobs are downloaded. Relative paths are retained, symlinks are skipped, and destinations are cleared before use.

When both before and after are supplied, the GitHub compare API determines changed paths before downloads. Modified files are materialized on both sides, additions only on RHS, deletions only on LHS, and renames at their old/new paths. Unchanged blobs are not downloaded. A mixed directory/commit request materializes a complete snapshot for the commit-selected side.

The materializer emits JSON provenance with selectors, resolved revisions, mode, per-side file counts and byte totals. The artifact manifest records that JSON, the Gitflow commit/ref, Difftastic and Java source SHAs, the normalized input-diff identity and SHA-256 checksums. Arbitrary inputs are not described as Kafka fixtures.

### Known execution limitations

Materialization correctness is separate from Diffmagic semantic correctness. The current Java entry point assumes both sides contain Java files, syntax maps are keyed by basename and can collide, and the ID-assignment logic is not robust to additions/deletions. diffmagic.sh iterates LHS files and only compares matching RHS paths, omitting RHS-only additions. Java and shell subprocess failures are not propagated reliably. Empty-side and add/delete comparisons must therefore be treated as unsupported by the existing semantic pipeline until upstream behavior is fixed and tested.


### Integrity and live validation details

Directory URLs resolve slash-containing refs by testing the longest candidate ref prefix; subtree traversal is performed through non-recursive Git tree calls and fails closed if GitHub reports a truncated tree. Raw file downloads use the resolved commit SHA and full repository path (the selected subtree prefix is not lost). Every downloaded file is checked against the Git blob object SHA from the tree before it is written. Changed commit paths are looked up in the corresponding commit trees so symlinks and gitlinks are skipped rather than dereferenced.

The cache-contract test executes the actual cache-guard shell block with simulated Difftastic and Maven cache misses, verifies both fail early, and verifies the cache-hit validation path with temporary fake compiled products. It also compares the reusable workflow's cache-key formulas and cache paths against the installation workflow and rejects restore-key fallbacks.

Latest live validation is recorded in PROGRESS.md and EVIDENCE.md: the Actions test run covered an empty commit diff, a non-empty commit diff with one modification and one addition, and a slash-containing private-repository branch ref. The full reusable Kafka smoke run validated both cache hits, the 21-entry Maven classpath, all seven outputs and artifact upload.
