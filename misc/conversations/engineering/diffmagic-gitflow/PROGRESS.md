# Progress

**Status:** Public upstream installation procedure documented; clean checkout, build and runtime validation pending.

## Completed

- [x] Read and copied the shared conversation playbooks.
- [x] Reviewed the existing xMix issue-comment workflow as a future POC precedent.
- [x] Verified public umbrella main commit `cd663e03084108d6290bf93d6c46629e6d3d5b60`.
- [x] Verified umbrella `.gitmodules` entries and public HTTPS remotes.
- [x] Verified gitlinks for Java, Difftastic and change_viewer.
- [x] Verified Difftastic's `diffmagic` branch exists and contains `diffmagic.sh`, while the parent-pinned commit does not.
- [x] Documented the Difftastic compatibility symlink and branch switch.
- [x] Recorded public-only source requirement with no PAT/private credentials.
- [x] Updated installation design: initialize only the two code submodules; use change_viewer solely as a pinned examples source under `diff-files/`.

## Not yet done

- [ ] Perform a fresh public umbrella clone without recursive submodules or configured GitHub credentials.
- [ ] Verify only the two required code submodules initialize; confirm change_viewer remains uninitialized.
- [ ] Sparse-checkout only change_viewer's `diff-files/` at the pinned commit.
- [ ] Inventory and combine both examples corpora without collisions.
- [ ] Apply the symlink and Difftastic branch switch; record exact resulting SHAs.
- [ ] Build and run the complete pipeline headlessly in a clean environment.
- [ ] Implement and inspect the minimal multi-stage runtime image.
- [ ] Verify output inventory and failure propagation.
- [ ] Implement GitHub Actions installation/run workflows and issue-comment POC (deferred).

## Immediate next actions

1. Reconstruct the public checkout with only `diffmagic` and `difftastic_for_diffmagic` initialized.
2. Fetch only the pinned `change_viewer/diff-files/` examples and inventory them alongside Difftastic's `Files/`.
3. Trace the legacy Java/JDT -> Difftastic -> Python pipeline and determine its real runtime contract.
4. Build the smallest reliable headless runtime, documenting every compatibility fix.
5. Run the combined example corpus and inspect outputs.
6. Build and inspect the final image; only then move to Actions workflows.

## Gates

- **G1 — public source checkout:** no credentials; only required code submodules initialized; examples-only sparse checkout works.
- **G2 — clean install:** pinned public sources compile in a clean builder.
- **G3 — minimal runtime:** container executes without source repositories, Maven/Cargo builds or network source downloads.
- **G4 — pipeline correctness:** combined examples are exercised, outputs verified and failures propagate.
- **G5 — Actions POC:** validated comment command produces a downloadable artifact.
- **G6 — reusable package:** an external repository can adopt the workflow and image.

No gate has passed yet. Repository metadata and source layout have been inspected, but no clean clone/build/run has been completed.
