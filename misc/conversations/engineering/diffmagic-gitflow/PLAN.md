# Implementation plan

## Phase 0 — Reconstruct public installation and source audit

**Goal:** understand the exact current end-to-end pipeline before writing the container or workflow.

Tasks:
- Fresh-clone the public umbrella without recursive submodule initialization.
- Verify public `.gitmodules` remotes and pinned gitlinks.
- Initialize only `diffmagic` and `difftastic_for_diffmagic`; leave `change_viewer` uninitialized.
- Fetch only `change_viewer/diff-files/` at its pinned commit and combine its fixtures with `difftastic_for_diffmagic/Files/`.
- Apply the Difftastic symlink and `diffmagic` branch switch; record exact resulting SHAs.
- Trace Java entry point, working-directory assumptions, hardcoded paths, Python subprocess calls, Difftastic invocation and output generation.
- Identify runtime dependencies and distinguish runtime files from build/test sources.
- Run/reproduce the pipeline in a clean environment only within authorized scope; record failures precisely.

Acceptance:
- Exact checkout, example-fetch, build and run commands documented.
- Input/output contract is explicit.
- Both fixture sources are inventoried and collision-safe.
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
- Clean build from pinned public commits succeeds.
- Final image contains required executables, runtime dependencies and scripts only; no change_viewer application or example fixtures.
- A fresh container runs without Maven/Cargo builds or source clones.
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
- Invalid and unauthorized comments do not start execution.
- Artifacts contain expected outputs and provenance, no source checkout or secrets.

## Phase 3 — Reusable workflow and adoption package

Tasks:
- Extract run logic into a `workflow_call` reusable workflow.
- Provide a consumer-side issue-comment trigger template and configuration.
- Document permissions, package access, image pinning and upgrade process.

## Phase 4 — Installation UX and maintenance

Tasks:
- Provide a manual install workflow that builds/publishes a new runtime image.
- Provide a stable install/run command interface if needed.
- Add release/version policy and source pin update process.
- Track the empty-counterpart workaround until the Diffmagic bug is fixed.
