# Progress

**Status:** Public upstream installation procedure documented; clean installation/build validation pending.

## Completed

- [x] Read and copied the shared conversation playbooks.
- [x] Reviewed the existing xMix issue-comment workflow as a future POC precedent.
- [x] Verified that the public Diffmagic umbrella repository is at commit \`cd663e03084108d6290bf93d6c46629e6d3d5b60\` on \`main\`.
- [x] Verified the umbrella \`.gitmodules\` entries and all three public submodule URLs.
- [x] Verified that the umbrella gitlinks match the supplied Java, Difftastic and change-viewer SHAs.
- [x] Verified that the Difftastic \`diffmagic\` branch exists and contains \`diffmagic.sh\`, while the parent-pinned Difftastic commit does not.
- [x] Documented the \`difftastic\` directory symlink and Difftastic branch switch as required compatibility steps.
- [x] Recorded that the installation must use public upstream repositories only, without private repositories or credentials.

## Not yet done

- [ ] Perform a fresh recursive clone using only public HTTPS URLs and no GitHub credentials.
- [ ] Apply the symlink and Difftastic branch switch; record exact resulting SHAs.
- [ ] Build and run the complete pipeline in a clean environment.
- [ ] Implement the multi-stage runtime image and prove it contains no source checkouts/build leftovers.
- [ ] Verify output inventory and failure propagation.
- [ ] Implement GitHub Actions installation/run workflows and the issue-comment POC.

## Immediate next actions

1. Reconstruct the documented public installation from a clean checkout. Verify submodule initialization, exact pins, symlink and Difftastic \`diffmagic\` branch.
2. Trace the actual Java entry point, Python stages, Difftastic invocation, runtime dependencies and output locations.
3. Build the smallest reliable headless runtime and record every compatibility fix.
4. Implement the multi-stage image: compile in the builder stage, copy only required runtime payload into the final stage.
5. Run a known fixture and inspect the final image filesystem.
6. Only after the install/runtime contract is stable, implement Actions workflows and issue-comment triggering.

## Gates

- **G1 — public checkout:** clean recursive clone works without credentials; submodules and compatibility steps are reproducible.
- **G2 — clean install:** pinned public sources compile in a clean builder.
- **G3 — minimal runtime:** fresh runtime image executes without source repositories, Maven/Cargo builds or network source downloads.
- **G4 — pipeline correctness:** outputs are verified and failures propagate.
- **G5 — Actions POC:** validated comment command produces a downloadable artifact.
- **G6 — reusable package:** an external repository can adopt the workflow and image.

No gate has passed yet. Repository metadata and source layout have been inspected, but that is not a substitute for a clean clone/build/run.
