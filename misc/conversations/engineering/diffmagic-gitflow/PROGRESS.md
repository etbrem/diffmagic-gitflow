# Progress

**Status:** The pre-artifact installation workflow completed successfully in run `48115315642`. Artifact implementation was then tested in run `48123925390` (#12): the staging tests, builds and Kafka pipeline passed, but staging correctly failed closed because the helper incorrectly required an unrelated file. That requirement has now been removed. PR #2 remains open, draft and unmerged; the corrected artifact staging/upload passed in run `48129469327`; the uploaded artifact was downloaded and inspected. That run was a cold build-cache miss (except Maven dependency cache); a subsequent run is required to verify compiled-product cache hits.

## Completed

- [x] Public umbrella checkout at `cd663e03084108d6290bf93d6c46629e6d3d5b60`.
- [x] Selectively initialized only `diffmagic` and `difftastic_for_diffmagic`; the umbrella `change_viewer` gitlink remained uninitialized.
- [x] Fetched only `Bitroix1/change_viewer/diff-files/` at `e726e9a64ebe5a889d9015d28ce3e6665394c279`; the three fixtures are `0-kafka`, `1-maven-scm`, and `2-flink`.
- [x] Checked out the public Difftastic `diffmagic` branch. The user explicitly accepts the branch as the selector; the workflow records its resolved HEAD for provenance and does not pin a separate SHA.
- [x] User's Cargo release build completed; the binary reported Difftastic 0.65.0 and Rust 1.75.0.
- [x] User's Maven package/classpath build and `mvn compile exec:java` completed after copying a POM from another local checkout.
- [x] User confirms the Kafka output was acceptable. Ignore the incidental `Prog.java` log line; the repeated `lhs/` prefix in the RHS listing is a transcript anomaly.
- [x] Added [LOCAL_VALIDATION.md](LOCAL_VALIDATION.md) with the observed commands and qualifications.
- [x] PR #3 merged the root `pom.xml` into `main` (Maven compiler release 21, compiler plugin 3.13.0, exec plugin 3.5.0, JDT/Gson/org.json dependencies).
- [x] Corrected `validate-installation.yml`: checks out this Gitflow repo, copies its root POM into the upstream Maven project, aligns Java with release 21, installs NetworkX, follows the public Difftastic `diffmagic` branch, uses Rust 1.75.0, and checks expected pipeline outputs.
- [x] The validation workflow records source/toolchain provenance and includes a Kafka smoke run using the same temporary absolute-path compatibility symlink as the successful local run.
- [x] Kept issue-comment parsing and the reusable workflow input contract. Actual input staging, execution and result publication remain deliberately gated.

## Current implementation boundaries

- Installation validation passed in run `48115315642`. The artifact changes added after that run have not yet been exercised.
- Artifact staging requires exactly seven non-empty root-level outputs: `lhs.json`, `rhs.json`, `result.txt`, `log.txt`, `diff_components.json`, `diff_nodes.json`, and `precomputed_diffs.json`. Run #12 confirmed these are produced by the real Kafka pipeline; run `48129469327` successfully staged and uploaded all seven. Validation is exact-root only.

- The artifact helper stages exactly the seven required root-level outputs, the deterministic input diff, provenance, and a manifest. The run #12 artifact upload was skipped after the obsolete validation check; the corrected contract and upload still need a fresh run.
- The smoke workflow still creates the legacy `/mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic` symlink on the ephemeral runner because upstream Rust code hardcodes that path. This reproduces the known local workaround; it is not the portable runtime fix.
- The root POM is now committed, but the exact POM copied during the user's earlier local run was not captured. CI will test the committed root POM; do not claim that it is byte-identical to the previously copied local file.

## Open validation issues

- [x] Run `Validate public Diffmagic installation` successfully in Actions run `48115315642` (pre-artifact implementation).
- [x] Confirm all eight output files and their exact root-level locations from run `48115315642` logs.
- [x] [x] Implement curated artifact staging, manifest/checksums, deterministic diff hash, and `actions/upload-artifact@v4` with 30-day retention. Run #12 exercised staging but exposed the obsolete output requirement; corrected validation and upload are pending.
- [ ] Replace the hardcoded Windows/WSL absolute JSON path with a portable upstream/runtime implementation.
- [ ] Record OS, JDK, Maven and Python versions from the successful CI run.
- [ ] Verify output contents and failure propagation; test added/deleted/empty-side cases.
- [ ] Build, inspect and execute the minimal multi-stage runtime image.

## Gates

- **G1 — public source checkout:** USER-VALIDATED locally; CI reproduction pending.
- **G2 — clean install:** PARTIALLY VALIDATED locally; automated workflow not yet run against the committed root POM.
- **G3 — minimal runtime image:** NOT PASSED.
- **G4 — pipeline correctness:** USER-CONFIRMED for the Kafka example; broader semantic and edge-case assertions remain open.
- **G5 — Actions installation validation:** PASSED in run `48115315642` for the pre-artifact workflow revision.
- **G6 — issue-comment execution:** BOOTSTRAPPED BUT DELIBERATELY GATED.
- **G7 — result artifact publication:** IMPLEMENTED ON PR BRANCH; post-change Actions validation pending.
- **G8 — reusable runtime package:** DEFERRED.

## Immediate next actions

1. Run the corrected installation workflow and validate default/prefixed naming, deterministic identity, checksums, exact seven-output staging, upload, and cache-hit behavior on a subsequent run.
2. Exercise the reusable workflow's issue-comment path end to end once its runtime execution gate is legitimately removed; do not claim comment delivery before that test.
3. Fix the hardcoded absolute path and validate failure propagation/edge cases.
4. Build and inspect the minimal runtime image; only then remove the reusable workflow's execution gate.

## Scope boundary

Use GitHub-hosted ephemeral Linux runners; do not provision a persistent VPS. Preserve the Java/JDT -> customized Difftastic -> Python semantic pipeline. Do not initialize the `change_viewer` submodule or build its application. Do not redesign the matching algorithm or introduce the structural-export adapter.
