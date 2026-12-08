# Decisions

## D-001 — Preserve the established Diffmagic pipeline

**Status:** Accepted.

The Gitflow runs the existing Diffmagic pipeline. It is an execution/distribution project, not a modernization of Diffmagic's algorithms. Preserve the semantic pipeline based on explicit JDT node tagging/identities, Difftastic matching and the downstream Python processing. The experimental structural-export adapter is not the POC execution path.

## D-002 — Build once, execute many times

**Status:** Accepted.

Do not clone and compile the source repositories on every run. An installation workflow builds a reusable runtime image, which is persisted in a registry (initial target: GHCR). Run workflows pull that image and execute it.

The final image must contain runtime artifacts only: compiled Java classes/JAR dependencies, the compiled Difftastic executable, required Python runtime modules/scripts, and orchestration scripts. It must not contain source repositories, Git metadata, Maven/Rust build directories or test/source leftovers.

## D-003 — GitHub issue comments are the initial trigger

**Status:** Accepted, but deferred until installation is validated.

The POC uses an \`issue_comment\` event and a narrowly defined command. The command chooses two commits; it does not provide shell commands or arbitrary workflow expressions. Validation happens before checkout or execution.

The existing xMix convention is the precedent: exact command matching, trusted author-association allowlist (\`OWNER\`, \`MEMBER\`, \`COLLABORATOR\`), least-privilege permissions and pinned commit SHAs. Adapt rather than copy its PR-specific checks blindly.

## D-004 — Missing counterpart files are synthesized as empty files

**Status:** Accepted as a temporary POC workaround.

For every changed path, create the same relative path on both sides. If a path exists at one revision but not the other, materialize an empty file on the missing side. This avoids the current Diffmagic missing-file bug without changing that bug in the POC.

A future Diffmagic fix should make this workaround unnecessary. Track it as technical debt and keep it isolated in input staging.

## D-005 — Reusable workflow plus thin consumer trigger

**Status:** Proposed architecture, deferred.

A workflow listening for \`issue_comment\` runs only in the repository receiving the comment. The intended reusable model is a small consumer-side listener calling a centralized \`workflow_call\` workflow. Do not implement until the runtime contract is stable.

## D-006 — Runtime image is an artifact, not a source checkout cache

**Status:** Accepted.

The persistent runtime is a versioned container image. Build caches may accelerate image construction, but the published image itself must not embed repository checkouts. Pin the image by immutable digest for runs; human-readable tags are aliases only.

## D-007 — Artifact contains pipeline results and run provenance

**Status:** Accepted.

Each run uploads a downloadable artifact containing produced Diffmagic outputs, sanitized logs, input manifest and provenance (source repository, base/head SHAs, changed paths, tool/image versions). Do not upload the full source repository by default.

## D-008 — Installation uses public upstream repositories only

**Status:** Accepted.

The installation must use only public upstream repositories:
- \`https://github.com/Diffmagic/Diffmagic.git\`
- \`https://github.com/Bitroix1/diffmagic.git\`
- \`https://github.com/peleghila/difftastic_for_diffmagic.git\`
- \`https://github.com/Bitroix1/change_viewer.git\` (the umbrella's public submodule; include in runtime only if needed).

Do not depend on \`personal34/*\` development forks or private repository credentials. A clean public clone and build must work without a PAT.

The \`etbrem/diffmagic-gitflow\` repository itself is currently private, despite the goal of public adoption. Its visibility and the runtime package's visibility are release blockers for external consumers. Changing repository visibility is a separate explicit action.
