# Progress

**Status:** PR #2 remains open, draft and unmerged. The cache-first workflow is implemented and validated in GitHub Actions run [48134729264](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48134729264) (#28). Both compiled-product caches were restored; both source-checkout steps and both build steps were skipped. The Kafka pipeline, exact-output validation, artifact staging and upload all succeeded.

## Completed

- [x] Public installation inputs are identified: Java/Python source revision `aa35f2546c879a247102c7b7365a818cab32f572`, customized Difftastic `diffmagic` branch revision `c83b1885c57b4fa3ff568e78a789f1ec072904dd`, and pinned change_viewer fixture `e726e9a64ebe5a889d9015d28ce3e6665394c279`.
- [x] Only the required `change_viewer/diff-files/` fixture subtree is fetched; no change_viewer application or submodules are built.
- [x] Artifact validation requires exactly seven non-empty files directly under `Diffmagic/difftastic_for_diffmagic/Files/`: `lhs.json`, `rhs.json`, `result.txt`, `log.txt`, `diff_components.json`, `diff_nodes.json`, and `precomputed_diffs.json`. The unrelated `output.json` is not required.
- [x] Pre-run cleanup removes those seven products so stale files cannot satisfy validation.
- [x] Artifact staging includes only the seven outputs, `input-diff.patch`, `provenance.txt`, and `manifest.json`. The identity is based on normalized GNU `diff lhs rhs` output; the full SHA-256 and nine file checksums are recorded in the manifest.
- [x] Run [48129469327](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48129469327) (#21) passed and its artifact was downloaded and inspected: exactly 10 files, all nine manifest checksums correct, no `output.json`, source trees or `.git`.
- [x] Added persistent GitHub Actions caches for the customized Difftastic executable and Maven compiled outputs. Maven dependencies are cached separately by setup-java.
- [x] Reordered the workflow to resolve source revisions and restore build caches before any upstream source checkout. On a cache hit, it does not clone/checkout Java or Difftastic source and skips both builds. It downloads only the three small runtime scripts at the exact source revisions and still checks out the pinned fixture subtree.
- [x] Preserved the existing exact cache keys so previously saved cache entries remain reusable; no broad restore-key fallback is used.
- [x] Fixed workflow expression escaping, the Maven project/POM path, and shell command-substitution in the artifact summary.
- [x] Run [48134729264](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48134729264) (#28) passed with the final workflow revision. Difftastic and Maven compiled-output caches both hit; source checkout and build steps were skipped; the Kafka pipeline and artifact upload succeeded.
- [x] Downloaded and inspected the run #28 artifact: exactly 10 files (seven outputs, patch, provenance, manifest), nine of nine checksums correct, no `output.json`, no source trees or `.git`. The artifact name was `diffmagic-f7874c544ec8fefc`.
- [x] The workflow summary now prints the artifact name, staging directory and run URL correctly.

## Cache-first workflow behavior

1. Check out this Gitflow repository for the workflow, tests and authoritative root `pom.xml`.
2. Install runtime/build prerequisites and set up Java 21 and Rust 1.75.0.
3. Resolve the current public Difftastic `diffmagic` branch SHA with `git ls-remote`; use the pinned Java source SHA.
4. Restore the Difftastic executable and Maven compiled-output caches.
5. On cache misses only, fetch the exact upstream source commit and build it. On hits, source checkout and build steps are skipped.
6. Assemble the minimal runtime by downloading `diffmagic.sh`, `novel_components.py` and `precompute_diffs.py` at the exact recorded SHAs. Install the root POM and recreate the known WSL absolute-path compatibility symlink.
7. Sparse-check out only the pinned `change_viewer/diff-files/` fixture subtree, run the Kafka pipeline, validate exact outputs and upload the curated artifact.

Run #28 logs show:
- Difftastic cache restored from the existing `difftastic-release-v1` key.
- Maven compiled outputs restored from the existing `maven-build-v1` key.
- `Checkout Difftastic source on cache miss`, `Build customized Difftastic`, `Checkout Java source on cache miss`, and `Build Java/Maven project` were all skipped.
- The only upstream repository clone was the sparse `change_viewer` fixture checkout; the three runtime scripts were fetched individually.
- Provenance records both cache-hit booleans as `true`.

## Remaining work (outside this artifact/cache task)

- [ ] Replace the customized Difftastic Rust code's hardcoded Windows/WSL absolute JSON path with a portable path.
- [ ] Improve failure propagation: Java currently logs subprocess failures as warnings and may return success; the shell wrapper does not reliably propagate individual `difft` failures. The artifact validator catches missing/empty products but does not prove semantic correctness.
- [ ] Test added/deleted/empty-side cases and compare semantic outputs against expected results.
- [ ] Build and inspect the minimal multi-stage runtime image; prove it contains no source/build leftovers and runs without cloning or compilation.
- [ ] Exercise the issue-comment workflow end to end only after its production runtime gate is legitimately removed. Comment delivery is not yet verified.

## Gates

- **G1 — public source inputs:** USER-VALIDATED locally and reproduced in CI using pinned public revisions.
- **G2 — build and Kafka smoke pipeline:** PASSED in run #28 using restored build caches.
- **G3 — curated artifact publication:** PASSED in runs #21 and #28; run #28 artifact independently downloaded and inspected.
- **G4 — portable runtime path:** NOT PASSED; the existing WSL absolute-path workaround remains.
- **G5 — failure propagation and broader semantic edge cases:** NOT PASSED.
- **G6 — runtime image:** DEFERRED.
- **G7 — issue-comment execution:** BOOTSTRAPPED BUT DELIBERATELY GATED.

## Scope boundary

Use GitHub-hosted ephemeral Linux runners; do not provision a persistent VPS. Preserve the Java/JDT -> customized Difftastic -> Python semantic pipeline. Do not initialize the umbrella `change_viewer` submodule or build its application. Do not redesign the matching algorithm or introduce the structural-export adapter. Do not merge PR #2.


## Cache-backed arbitrary-input execution — PR #2

**Implementation status (2026-12-08):** The current branch contains the first implementation of reusable cache-backed execution and input materialization. This is implementation-in-progress, not yet validated by a new Actions run. PR #2 remains open, draft and unmerged.

- [x] Added .github/scripts/materialize.py with independent --lhs, --rhs, --before, --after selectors and required --source-repository.
- [x] Added directory URL resolution that tries slash-containing ref prefixes, Git-tree traversal, bounded file downloads, path validation and symlink exclusion.
- [x] Added changed-only commit comparison: modified files on both sides, additions RHS-only, deletions LHS-only, renames old path on LHS/new path on RHS. Empty diffs do not download blobs.
- [x] Replaced the runtime-image hard gate with cache restoration and early cache-miss failures. The Difftastic and Maven cache-key formulas, cache paths, source pins, runner and toolchain assumptions are retained from the installation workflow.
- [x] Runtime scripts are fetched individually at the exact pinned source revisions. The authoritative root POM is copied into the Maven project. The /mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic compatibility symlink is retained.
- [x] Updated issue-comment parsing to accept independent key=value selectors and preserve the existing author-association check, issue guard, concurrency and guarded follow-up comment.
- [x] Refactored artifact staging to accept materialization provenance instead of requiring source checkouts or inventing Kafka fixture metadata.
- [x] Added offline materializer tests and extended staging tests for arbitrary input provenance.
- [ ] Run the local test suite and fix any failures.
- [ ] Trigger Actions validation; inspect test logs, cache-hit/miss behavior, materialized files and artifact contents.
- [ ] Exercise issue-comment command delivery end to end; until then, comment delivery is not verified.

### Input contract

| Selector | Side | Meaning |
|---|---|---|
| lhs | LHS | GitHub /tree/REF/PATH directory URL |
| before | LHS | Full 40-character commit SHA in source_repository |
| rhs | RHS | GitHub /tree/REF/PATH directory URL |
| after | RHS | Full 40-character commit SHA in source_repository |

Valid combinations: lhs+rhs, before+after, lhs+after, and before+rhs. Each side must have exactly one selector. Mixed commit/directory inputs materialize a full recursive snapshot for the commit-selected side. Only the paired before+after case uses changed-path-only retrieval.

### Remaining downstream constraints

The materializer can represent added/deleted files and preserve nested paths, but the existing Java entry point assumes Java files exist on both sides and uses basename-keyed syntax maps. The current shell wrapper compares LHS paths only with matching RHS paths, so RHS-only additions are not processed. Java and shell subprocess failures are not propagated reliably. These are explicit limitations; the workflow must not report semantic correctness for arbitrary added/deleted/empty-side inputs merely because materialization succeeded.

The input-diff hash remains the normalized GNU diff --recursive --unified=3 --new-file --text lhs rhs representation, so it identifies the materialized comparison deterministically. The manifest records the exact selectors, resolved revisions, per-side file/byte statistics, Gitflow commit/ref, Difftastic SHA, Java SHA and checksums.


### Validation update (2026-12-08)

- [x] The 14-test materializer suite passed in Actions run [#26](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48146673762). Coverage includes all four selector pairings, recursive nested trees, duplicate basenames, modified/added/deleted/renamed paths, empty diffs, unchanged-file exclusion, symlink/gitlink exclusion, Git blob SHA verification, malformed/unsafe paths, API/network failure handling and destination cleanup.
- [x] The artifact-staging test suite passed in the same run, including arbitrary materialization provenance.
- [x] A live before=after GitHub commit comparison passed in run #26: zero changed paths, zero LHS/RHS file downloads.
- [x] The cache-backed Kafka directory smoke test passed in run [#8](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48146617863). Both compiled-product caches hit; the cached Maven classpath's 21 dependency paths validated; the pipeline, seven-output validation, staging and upload all succeeded.
- [x] Downloaded artifact [cache-smoke-f7874c544ec8fefc](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48146617863) (ID 16207523765): exactly 10 files, exactly seven outputs, nine manifest checksum entries all valid, no output.json, source trees or .git data. The manifest identifies the supplied change_viewer tree URLs and their resolved SHA, not a fabricated fixture label.
- [ ] A separate local-shell test run was not performed; the test scripts were executed on fresh GitHub-hosted Ubuntu 24.04 runners. The Actions test results are real CI execution, not a claim of local execution.
- [ ] Issue-comment event delivery is not tested end to end. The PR remains draft and the listener workflow is not yet on the default branch.
- [ ] A live non-empty before/after comparison has not yet been run. Its modified/add/delete/rename semantics and unchanged-blob exclusion are covered by offline mocked tests.

The latest successful reusable smoke run used branch commit 6fb619c1e5bd9dec7345fcb728b335207f5cbf69; subsequent issue-parser-only changes do not alter the materializer or execution workflow. The current PR head also contains the latest documentation and parser updates.
### Validation update (2026-12-08)

- [x] The 14-test materializer suite passed in Actions run [#31](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48148415560). Coverage includes all four selector pairings, recursive nested trees, duplicate basenames, modified/added/deleted/renamed paths, empty diffs, unchanged-file exclusion, symlink/gitlink exclusion, Git blob SHA verification, malformed/unsafe paths, API/network failure handling and destination cleanup.
- [x] The cache-contract test passed in run #31: it compares the exact cache-key formulas and paths against the installation workflow, checks there are no restore-key fallbacks, executes both cache-miss guards with simulated miss states, and verifies the cache-hit validation path.
- [x] The artifact-staging tests passed with explicit arbitrary input provenance.
- [x] Live before=after same-SHA materialization passed in run #31: zero changed paths and zero blob downloads.
- [x] Live non-empty commit comparison passed in run #31: one modified file on both sides and one added file only on RHS; the test verified that no unchanged files were materialized.
- [x] Live directory materialization from a slash-containing branch ref passed in run #31, retrieving five files per side from the private Gitflow repository and verifying the exact branch commit SHA.
- [x] The reusable Kafka directory smoke test passed in run [#8](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48146617863). Both compiled-product caches hit; the cached Maven classpath's 21 dependency paths validated; the pipeline, seven-output validation, staging and upload all succeeded.
- [x] Downloaded artifact [cache-smoke-f7874c544ec8fefc](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48146617863) (ID 16207523765): exactly 10 files, exactly seven outputs, nine manifest checksum entries all valid, no output.json, source trees or .git data. The manifest identifies the supplied change_viewer tree URLs and their resolved SHA, not a fabricated fixture label.
- [ ] A separate local-shell test run was not performed; the test scripts were executed on fresh GitHub-hosted Ubuntu 24.04 runners.
- [ ] Issue-comment event delivery is not tested end to end. The PR remains draft and the listener workflow is not yet on the default branch.
- [ ] Live delete and rename commit comparisons have not been run. Their behavior is covered by mocked unit tests.

Earlier live-test harness corrections: run #29 used the two commit SHAs in reverse order, so GitHub correctly returned an empty diff; run #30's two-commit range contained both an addition and a modification, while the assertion expected only a modification. The SHA order and expected statuses were corrected; run #31 passed all live materialization checks.
