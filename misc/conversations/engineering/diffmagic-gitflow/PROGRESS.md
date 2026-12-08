# Progress

**Status:** Partial local validation now completed on the user's Linux machine. Public source checkout, selective submodule initialization, examples-only sparse checkout, Difftastic release build and a Maven-driven headless pipeline execution were observed. The exact Difftastic commit, copied POM change and fixture actually consumed remain unresolved. Clean reproducibility, semantic correctness and container validation are not passed.

## Completed

- [x] Read the project documents and shared conversation/plan playbooks.
- [x] Verified public umbrella commit `cd663e03084108d6290bf93d6c46629e6d3d5b60`, its `.gitmodules` mappings and all three gitlinks through GitHub's API.
- [x] Verified Java/Python gitlink `aa35f2546c879a247102c7b7365a818cab32f572`.
- [x] Verified the previously audited Difftastic public `diffmagic` branch candidate `c83b1885c57b4fa3ff568e78a789f1ec072904dd` contains `diffmagic.sh`.
- [x] Verified the change_viewer examples-only commit and enumerated only the `diff-files/` tree.
- [x] Counted both fixture corpora and documented their layouts/provenance requirements.
- [x] Traced Java/JDT -> Difftastic -> Python call graph and documented static limitations.
- [x] Documented both future input modes: GitHub directory URLs or before/after commits.
- [x] Created branch `runtime/installation-validation` and recorded the project design and source audit.
- [x] User successfully cloned the public umbrella repository at `cd663e03084108d6290bf93d6c46629e6d3d5b60`.
- [x] User initialized only `diffmagic` and `difftastic_for_diffmagic`; recorded SHAs match the umbrella gitlinks. `change_viewer` remained uninitialized.
- [x] User fetched only `change_viewer/diff-files/` at `e726e9a64ebe5a889d9015d28ce3e6665394c279` with filtered sparse checkout and listed the three fixture projects.
- [x] User created the expected `difftastic` symlink and the host-specific absolute-path symlink required by the current Rust code.
- [x] User's Cargo release build completed; `difft --version` reported Difftastic 0.65.0, revision `5db893726`, Rust toolchain 1.75.0, Linux x86_64.
- [x] User's Maven package/classpath command completed after copying a POM from another local checkout.
- [x] User ran `mvn -q compile exec:java`; Java, shell/Difftastic and both Python stages reported completion and output paths.
- [x] Added [LOCAL_VALIDATION.md](LOCAL_VALIDATION.md) with the transcript-derived commands, results, qualifications and follow-up evidence.

## Open validation issues

- [ ] Record the exact Difftastic branch SHA after checkout. The binary reported revision `5db893726`, while the earlier audit candidate was `c83b1885c57b4fa3ff568e78a789f1ec072904dd`. Do not pin either until reconciled.
- [ ] Inspect the POM copied from the other local workspace against the POM in the fresh public clone. Maven success after copying it does not prove the public POM builds unchanged.
- [ ] Resolve the fixture discrepancy: the logged RHS `find` output repeats `lhs/`, while the Java run reports `Prog.java` and precompute reports `Modified+Prog.java`, not the intended Kafka filenames.
- [ ] Record OS, JDK, Maven and Python versions.
- [ ] Replace the hardcoded Windows/WSL absolute path with a portable runtime implementation.
- [ ] Verify output contents, expected semantic results, empty/add/delete behavior and nonzero failure propagation.
- [ ] Build, inspect and execute the minimal multi-stage container image.

## Gates

- **G1 — public source checkout:** PARTIALLY PASSED. User clone succeeded; selective submodule state is verified. Full clean-room/no-credentials provenance and exact Difftastic branch pin still need recording.
- **G2 — clean install:** PARTIALLY PASSED. Rust and Maven commands completed, but Difftastic SHA mismatch and copied external POM prevent a reproducible clean-build claim.
- **G3 — minimal runtime image:** NOT PASSED. No image built or inspected.
- **G4 — pipeline correctness:** PARTIALLY PASSED. Headless orchestration completed, but the input/fixture identity and semantic output are not verified.
- **G5 — Actions POC:** DEFERRED.
- **G6 — reusable package:** DEFERRED.

## Immediate next actions

1. Inspect and provide the copied POM diff.
2. Record the exact Difftastic checked-out SHA and reconcile it with the binary's version output.
3. Verify the actual staged LHS/RHS files and rerun the Kafka example so Java's parsed filenames match the intended fixture.
4. Capture environment versions and inspect output files.
5. Apply minimal portable compatibility fixes, then repeat from a fresh public clone.
6. Build and inspect the final runtime image before starting issue-comment workflows.

## Scope boundary

The architecture uses GitHub-hosted ephemeral Linux runners; no separate persistent VPS is required. Issue-comment workflows, reusable workflows, artifact upload and consumer templates remain deferred until installation and runtime validation are reproducible and semantically verified.
