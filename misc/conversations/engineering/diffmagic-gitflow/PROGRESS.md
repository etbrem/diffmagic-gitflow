# Progress

**Status:** Public source metadata, source trees, fixture inventory and static pipeline audit verified. Clean clone/build/headless runtime validation is blocked in this execution environment by DNS failure. No installation gate has passed.

## Completed

- [x] Read the project documents and shared conversation/plan playbooks.
- [x] Verified public umbrella commit cd663e03084108d6290bf93d6c46629e6d3d5b60, its .gitmodules mappings and all three gitlinks through GitHub's API.
- [x] Verified the Java/Python gitlink aa35f2546c879a247102c7b7365a818cab32f572.
- [x] Verified Difftastic's public diffmagic branch resolves to c83b1885c57b4fa3ff568e78a789f1ec072904dd and contains diffmagic.sh.
- [x] Verified the change_viewer examples-only commit and enumerated only the diff-files/ tree.
- [x] Counted both fixture corpora and documented their layouts/provenance requirements.
- [x] Traced Java/JDT -> Difftastic -> Python call graph from the pinned public source.
- [x] Identified hardcoded paths, basename collisions, empty-side/add-delete limitations, JDK/Maven assumptions and failure-propagation defects.
- [x] Corrected stale source metadata in INSTALLATION/EVIDENCE (Difftastic version/edition and Maven Java release claims).
- [x] Documented the requested future dual input modes: GitHub directory URLs or before/after commits. No workflow/command implementation was started.
- [x] Created branch runtime/installation-validation from main at 2150ab9e7ad4a4edf5a601d4d7101c01f9171b95 and updated project documentation on that branch.

## Blocked / not yet done

- [ ] Fresh public clone without configured GitHub credentials.
- [ ] Initialize only diffmagic and difftastic_for_diffmagic; verify exact local origins/SHAs and that change_viewer remains uninitialized.
- [ ] Sparse-checkout (or equivalent narrow retrieval) of only change_viewer/diff-files/ and physically combine/inventory the fixture corpus.
- [ ] Apply the symlink and Difftastic branch checkout in a clean working tree; record actual rev-parse HEAD.
- [ ] Resolve hardcoded Windows JSON paths and other runtime assumptions with individually documented compatibility changes.
- [ ] Build Java/Difftastic, run the semantic pipeline headlessly and verify actual outputs.
- [ ] Build and inspect the minimal multi-stage runtime image.

The attempted git clone https://github.com/Diffmagic/Diffmagic.git failed with exit status 128 because this container could not resolve github.com. GitHub API source inspection succeeded, but that is not a substitute for a local clone or build.

## Immediate next actions

1. Resume in a network-enabled environment; repeat the clean public clone with no GitHub credentials configured.
2. Initialize only the two code submodules and verify local checkout state.
3. Fetch only the pinned change_viewer examples and create a source-namespaced, collision-safe validation corpus.
4. Fix only the proven integration/runtime blockers; preserve semantic algorithms and record every patch.
5. Build and run the corpus headlessly; verify output files and nonzero failure propagation.
6. Build/inspect the runtime image and prove it runs without source checkouts or build tools.

## Gates

- **G1 — public source checkout:** NOT PASSED; API metadata verified, actual clone/submodule checkout blocked.
- **G2 — clean install:** NOT PASSED; no Maven/Cargo build.
- **G3 — minimal runtime:** NOT PASSED; no image built/inspected.
- **G4 — pipeline correctness:** NOT PASSED; no headless execution.
- **G5 — Actions POC:** DEFERRED.
- **G6 — reusable package:** DEFERRED.

## Scope boundary

The architecture uses GitHub-hosted ephemeral Linux runners; no separate persistent VM/VPS is to be provisioned for this design. Do not implement the issue-comment POC, reusable workflows, artifact upload, consumer templates or generalized installer UX until installation/runtime validation is complete and the scope is explicitly reopened.
