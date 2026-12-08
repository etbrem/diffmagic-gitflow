# Decisions

## D-001 — Preserve the established Diffmagic pipeline

**Status:** Accepted.

The Gitflow runs the existing Diffmagic pipeline. It is an execution/distribution project, not a modernization of Diffmagic's algorithms. Preserve the semantic pipeline based on explicit JDT node tagging/identities, Difftastic matching and downstream Python processing. The experimental structural-export adapter is not the POC execution path.

## D-002 — Build once, execute many times

**Status:** Accepted.

Do not clone and compile source repositories on every run. An installation workflow builds a reusable runtime image, persisted in a registry (initial target: GHCR). Run workflows pull that image.

The final image contains runtime artifacts only: compiled Java classes/JAR dependencies, compiled Difftastic executable, required Python runtime modules/scripts and orchestration scripts. It must not contain source repositories, Git metadata, Maven/Rust build directories or test/example fixtures.

## D-003 — GitHub issue comments are the initial trigger

**Status:** Accepted, but deferred until installation is validated.

The POC uses an issue_comment event and a narrowly defined command. The command selects one of the two documented input modes; it does not provide shell commands or arbitrary workflow expressions. Validate before checkout or execution.

Use exact command matching, trusted author associations (OWNER, MEMBER, COLLABORATOR), least-privilege permissions and immutable source references. Adapt the existing xMix pattern rather than copying PR-specific checks.

## D-004 — Missing counterpart files are synthesized as empty files

**Status:** Accepted as a temporary input-preparation workaround.

In commit mode, for every changed path, create the same relative path on both sides. If a path exists at one revision but not the other, materialize an empty file on the missing side. This avoids the current Diffmagic missing-file behavior without changing the semantic algorithm. Empty-side runtime limitations still need to be handled and tested.

## D-005 — Reusable workflow plus thin consumer trigger

**Status:** Proposed architecture, deferred.

An issue_comment event is received by the repository where the comment is posted. A small consumer-side listener should call a centralized workflow_call workflow. Do not implement until runtime is stable.

## D-006 — Runtime image is an artifact, not a source checkout cache

**Status:** Accepted.

The persistent runtime is a versioned container image. Build caches may accelerate construction, but the image must not embed source checkouts. Pin image digests in future run workflows; tags are aliases only.

## D-007 — Artifact contains pipeline results and run provenance

**Status:** Accepted.

Each run uploads pipeline outputs, sanitized logs, input manifest and provenance (source repository, resolved commits, selected/changed paths, tool/image versions). Do not upload full source repositories by default.

## D-008 — Installation uses public upstream repositories only

**Status:** Accepted.

The installation uses public upstream sources only:
- https://github.com/Diffmagic/Diffmagic.git
- https://github.com/Bitroix1/diffmagic.git
- https://github.com/peleghila/difftastic_for_diffmagic.git

Do not depend on personal34/* development forks or private repository credentials. A clean public checkout/build must work without a PAT.

## D-009 — change_viewer is an examples-only source, not a runtime dependency

**Status:** Accepted.

Do not recursively initialize umbrella submodules. Initialize only diffmagic and difftastic_for_diffmagic. The umbrella's change_viewer gitlink remains uninitialized; fetch only diff-files/ from public Bitroix1/change_viewer at e726e9a64ebe5a889d9015d28ce3e6665394c279.

Combine those fixtures with difftastic_for_diffmagic/Files/ from the Difftastic diffmagic branch for validation. Preserve provenance and prevent accidental fixture overwrites. Do not build or package the change_viewer application.

## D-010 — Use GitHub-hosted ephemeral runners, not a persistent VM

**Status:** Accepted for the current architecture.

The runtime executes on GitHub-hosted ephemeral Linux runners. A runner VM is provisioned per workflow run and discarded afterward. The persistent deployable component is the minimal runtime image in GHCR; do not introduce a separate VPS or long-lived execution host for this design.

## D-011 — Support directory-pair and commit-pair inputs

**Status:** Accepted requirement; command/workflow implementation deferred.

The future command must accept exactly one of:
- lhs and rhs GitHub directory URLs, resolved to immutable commits and scoped directory paths; retrieve only blobs under the selected subtrees. This mode is intended for curated examples.
- before and after commit SHAs in a source repository; compute changed paths with rename detection disabled and retrieve only those paths from both commits, synthesizing empty counterparts for missing paths.

Directory mode consumes the two selected subtrees as-is; it does not calculate a changed-file set. Commit mode stages only the changed path set. Preserve relative paths and record the selected/retrieved files in a manifest. The exact command grammar and cross-repository directory URL policy remain open for the deferred workflow-design phase.

## Release constraint

The etbrem/diffmagic-gitflow repository is currently private, despite the goal of public adoption. Its visibility and the runtime package's visibility are release blockers for external consumers. Changing repository visibility is a separate explicit action.
