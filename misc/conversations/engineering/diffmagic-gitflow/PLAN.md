# Implementation plan

## Phase 0 — Reconstruct public installation and source audit

**Goal:** understand the exact current end-to-end pipeline before writing the container or workflow.

Tasks:
- Fresh-clone the public umbrella with recursive submodules and no credentials configured.
- Verify the public .gitmodules remotes and pinned gitlinks.
- Apply the documented difftastic symlink and Difftastic diffmagic branch switch; record exact resulting SHAs.
- Pin the umbrella, Java/Python and Difftastic repository revisions.
- Trace Java entry point, working-directory assumptions, hardcoded paths, Python subprocess calls, Difftastic binary invocation and output generation.
- Identify required runtime dependencies and distinguish runtime files from build/test sources.
- Run or reproduce the pipeline in a clean environment only within the authorized scope; record failures precisely.

Acceptance:
- Exact build and run commands documented.
- Input/output contract is explicit.
- All path assumptions and compatibility problems are identified.
- No speculative source edits.

## Phase 1 — Headless runtime and image

Tasks:
- Create a stable run wrapper for prepared `lhs/` and `rhs/` inputs.
- Fix only integration/build/runtime blockers; preserve algorithmic behavior.
- Compile Java and Difftastic in a multi-stage build.
- Package the minimal runtime stage.
- Inspect image filesystem and SBOM/provenance for unwanted source/build leftovers.

Acceptance:
- Clean build from pinned commits succeeds.
- Final image contains required executables, runtime dependencies and scripts only.
- A fresh container can run the pipeline without Maven/Cargo builds or source clones.
- Pipeline failures propagate as nonzero exit codes.
- Required outputs are validated.

## Phase 2 — Issue-comment POC (deferred until installation is validated)

Tasks:
- Add an issue-comment listener and exact command parser.
- Validate actor, issue state, source repository and both SHAs.
- Fetch the two commits and stage changed paths only.
- Synthesize empty counterpart files for additions/deletions.
- Run the immutable image and upload output artifacts.

Acceptance:
- Modified/added/deleted/renamed fixtures behave as specified.
- Invalid and unauthorized comments do not start the execution job.
- Artifacts contain expected outputs and provenance, no source checkout or secrets.
- Failure status is meaningful and observable.

## Phase 3 — Reusable workflow and adoption package

Tasks:
- Extract run logic into a `workflow_call` reusable workflow.
- Provide a consumer-side issue-comment trigger template and configuration.
- Document permissions, required package access, image pinning and upgrade process.
- Add a starter repository or template if it materially simplifies adoption.

Acceptance:
- A second test repository can install the trigger template and call the reusable workflow with no duplicated runtime implementation.
- Inputs/outputs are versioned and documented.
- Consumer repositories can pin a workflow release/ref and image digest independently.

## Phase 4 — Installation UX and maintenance

Tasks:
- Provide a manual install workflow that builds/publishes a new runtime image.
- Provide a stable install/run command interface if needed outside Actions.
- Add release/version policy and source pin update process.
- Track the empty-counterpart workaround until the Diffmagic bug is fixed.

Acceptance:
- Maintainer can reproduce a versioned image from pinned source commits.
- Run workflow can select a supported image digest without rebuilding.
- Upgrade/rollback instructions are documented.
