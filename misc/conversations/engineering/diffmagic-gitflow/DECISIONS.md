# Decisions

## D-001 — Preserve the established Diffmagic pipeline

**Status:** Accepted.

The Gitflow runs the existing Diffmagic pipeline. It is an execution/distribution project, not a modernization of Diffmagic's algorithms. Preserve the semantic pipeline based on explicit JDT node tagging/identities, Difftastic matching and downstream Python processing. The experimental structural-export adapter is not the POC execution path.

## D-002 — Build once, execute many times

**Status:** Accepted.

Do not clone and compile source repositories on every run. An installation workflow builds a reusable runtime image, persisted in a registry (initial target: GHCR). Run workflows pull that image.

The final image contains runtime artifacts only: compiled Java classes/JAR dependencies, compiled Difftastic executable, required Python runtime modules/scripts and orchestration scripts. It must not contain source repositories, Git metadata, Maven/Rust build directories or test/example fixtures.

## D-003 — GitHub issue comments are the initial trigger

**Status:** Accepted for the original single-repository POC; not the first-release cross-repository adoption mechanism.

The issue_comment POC remains a narrow, separately scoped control path. The first-release consumer integration is the manually installed pull_request caller workflow described in DISTRIBUTION.md.

## D-004 — Missing counterpart files are synthesized as empty files

**Status:** Accepted as a temporary input-preparation workaround.

In commit mode, for every changed path, create the same relative path on both sides. If a path exists at one revision but not the other, materialize an empty file on the missing side. This avoids the current Diffmagic missing-file behavior without changing the semantic algorithm. Empty-side runtime limitations still need to be handled and tested.

## D-005 — Reusable workflow plus thin consumer trigger

**Status:** Accepted architecture; first-release caller workflow is manually installed.

An issue_comment event is received by the repository where the comment is posted. For PR automation, the consumer repository owns the pull_request trigger and calls a centralized workflow_call workflow. The reusable workflow is pinned to an immutable commit SHA. It runs in the caller context and publishes the artifact to the caller repository.

## D-006 — Runtime image is an artifact, not a source checkout cache

**Status:** Accepted.

The persistent runtime is a versioned container image. Build caches may accelerate construction, but the image must not embed source checkouts. Pin image digests in future run workflows; tags are aliases only.

## D-007 — Artifact contains pipeline results and run provenance

**Status:** Accepted with a viewer projection boundary.

The workflow artifact is run-scoped and includes result/provenance data. Current raw pipeline outputs can contain source-derived node content and identifiers. They must not be deployed to public Pages or another unauthenticated host. The viewer-facing report is a separate, versioned, allowlisted projection; its exact schema remains to be defined.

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

**Status:** Accepted requirement; implemented in the current Gitflow reusable workflow.

The workflow accepts exactly one selector per side:
- lhs/rhs: GitHub tree-directory URLs, resolved to immutable commits and scoped directory paths.
- before/after: full commit SHAs in a source repository; the pair materializes changed regular files only.

Valid mixed pairings are also supported. Preserve relative paths and record selected/retrieved files and revisions in the manifest. Materialization support is not a claim that the current semantic pipeline correctly handles all add/delete/empty-side cases.

## D-012 — Manual workflow installation for first release

**Status:** Accepted.

Repository owners manually add a small caller workflow under `.github/workflows/`. The caller triggers on pull-request events and invokes the central reusable workflow at a pinned immutable SHA. No automatic setup PR, App-driven workflow installation, or repository Contents: write permission for onboarding in the first release.

## D-013 — GitHub Pages as preferred static viewer host

**Status:** Accepted direction; technical proof pending.

Host the generic static viewer application on GitHub Pages. Pages is only frontend hosting; it does not authorize access to private repository source or Actions artifacts. The browser must authenticate the human user and retrieve the exact artifact and immutable source files directly from GitHub. Pages assets are public; never publish report/source payloads there.

## D-014 — No report backend or source proxy in first release

**Status:** Accepted target architecture; direct-browser feasibility pending.

Do not build a report database, external artifact store, source proxy or general-purpose API backend. Prove browser-side private artifact access (CORS, redirect and ZIP handling) first. A minimal auth-only callback may still be needed because GitHub App web authorization requires a client secret for code exchange. It must not receive or proxy report/source payloads.

## D-015 — Human GitHub authorization is the viewer access boundary

**Status:** Accepted.

Use a GitHub App user authorization for the viewer. The effective access must be the intersection of the user's own repository permissions and the App's granted permissions. Do not use an installation token to bypass a human viewer's access. Keep tokens out of URLs and Pages assets.

## Release constraint

The current `etbrem/diffmagic-gitflow` repository is private. External public consumer repositories cannot call a private reusable workflow. Before first public release, host the reusable workflow in a repository accessible to public callers (likely a public release repository) and pin its SHA. Changing repository visibility is a separate explicit action; do not change visibility without approval.
