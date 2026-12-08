# Decisions

## D-001 — Preserve the established Diffmagic pipeline

**Status:** Accepted.

The Gitflow runs the existing Diffmagic pipeline. It is an execution/distribution project, not a modernization of Diffmagic's algorithms. Preserve the semantic pipeline based on explicit JDT node tagging/identities, Difftastic matching and the downstream Python processing. The experimental structural-export adapter is not the POC execution path.

## D-002 — Build once, execute many times

**Status:** Accepted.

Do not clone and compile the three source repositories on every run. An installation workflow builds a reusable runtime image, which is persisted in a registry (initial target: GHCR). Run workflows pull that image and execute it.

The final image must contain runtime artifacts only: compiled Java classes/JAR dependencies, the compiled Difftastic executable, required Python runtime modules/scripts, and orchestration scripts. It must not contain the source repositories, Git metadata, Maven/Rust build directories or test/source leftovers.

## D-003 — GitHub issue comments are the initial trigger

**Status:** Accepted.

The POC uses an `issue_comment` event and a narrowly defined command. The command chooses two commits; it does not provide shell commands or arbitrary workflow expressions. Validation happens before checkout or execution.

The existing xMix convention is the precedent: exact command matching, open issue/PR validation, trusted author-association allowlist (`OWNER`, `MEMBER`, `COLLABORATOR`), least-privilege permissions, pinned commit SHA and no secret exposure to the execution job. Adapt rather than copy its PR-specific checks blindly: this POC is issue-based and needs an explicit source repository plus two revisions.

## D-004 — Missing counterpart files are synthesized as empty files

**Status:** Accepted as a temporary POC workaround.

For every changed path, create the same relative path on both sides. If a path exists at one revision but not the other, materialize an empty file on the missing side. This avoids the current Diffmagic missing-file bug without changing that bug in the POC.

A future Diffmagic fix should make this workaround unnecessary. Track it as technical debt and keep it isolated in input staging.

## D-005 — Reusable workflow plus thin consumer trigger

**Status:** Proposed architecture, not yet implemented.

A workflow listening for `issue_comment` runs only in the repository receiving the comment. A central reusable workflow cannot independently receive issue-comment events from arbitrary consumer repositories. Therefore the intended reusable model is:
- a small trigger workflow installed/copied into the consumer repository, listening to `issue_comment`;
- a central reusable workflow in this repository, invoked with `workflow_call`;
- optionally a starter template/repository that supplies the consumer-side trigger and configuration.

This keeps the privileged event listener in the target repository while centralizing implementation.

## D-006 — Runtime image is an artifact, not a source checkout cache

**Status:** Accepted.

The persistent runtime is a versioned container image. Build caches may accelerate image construction, but the published image itself must not embed repository checkouts. Pin the image by immutable digest for runs; human-readable tags are aliases only.

## D-007 — Artifact contains pipeline results and run provenance

**Status:** Accepted.

Each run uploads a downloadable artifact containing the produced Diffmagic outputs, sanitized logs, input manifest and provenance (source repository, base/head SHAs, changed paths, tool/image versions). Do not upload the full source repository by default.


## D-008 — Distribution access is unresolved

**Status:** Open.

The umbrella, Java/Python and Difftastic source repositories are currently private, and `etbrem/diffmagic-gitflow` is also private. Before implementing cross-repository installation/adoption, decide how the installation workflow receives read access to all source repos, how consumer repositories are authorized to call the reusable workflow, and whether the published GHCR runtime image is private or public. Prefer a narrowly scoped GitHub App installation token or fine-grained read-only token for the build-only stage; do not expose it to analysis jobs. If the image is private, consumers need package-read access; if public, confirm that publishing the compiled runtime is intended.
