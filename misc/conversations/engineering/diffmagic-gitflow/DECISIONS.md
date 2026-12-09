# Decisions

## D-001 — Preserve the established Diffmagic pipeline

**Status:** Accepted.

The Gitflow runs the existing Diffmagic pipeline. This is an execution/distribution project, not a modernization of Diffmagic's algorithms. Preserve the semantic pipeline based on explicit JDT node tagging/identities, Difftastic matching and downstream Python processing. The experimental structural-export adapter is not the POC execution path.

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

The workflow artifact is run-scoped and includes result/provenance data. Current raw pipeline outputs can contain source-derived node content and identifiers. They must not be deployed to public Pages or another unauthenticated host. The viewer-facing report is a separate, versioned, allowlisted projection; its schema is proposed in REPORT_SCHEMA.md.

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

Repository owners manually add a small caller workflow under .github/workflows/. The caller triggers on pull-request events and invokes the central reusable workflow at a pinned immutable SHA. No automatic setup PR, App-driven repository file mutation, or repository Contents: write permission for onboarding in the first release.

## D-013 — GitHub Pages as preferred static viewer host

**Status:** Accepted; Pages live as an auth/artifact-access POC. Browser retrieval is VERIFIED; the report viewer is DESIGN-ONLY.

Host the generic static viewer application on GitHub Pages. Pages is only frontend hosting; it does not authorize access to private repository source or Actions artifacts. The browser must authenticate the human user and retrieve the exact artifact and immutable source files directly from GitHub. Pages assets are public; never publish report/source payloads there.

## D-014 — No report backend or source proxy in first release

**Status:** Accepted target architecture; direct-browser feasibility VERIFIED for artifact/ZIP/Contents retrieval.

Do not build a report database, external artifact store, source proxy or general-purpose API backend. Prove browser-side private artifact access (CORS, redirect and ZIP handling) first. A minimal auth-only callback may still be needed because GitHub App web authorization requires a client secret for code exchange. It must not receive or proxy report/source payloads.

## D-015 — Human GitHub authorization is the viewer access boundary

**Status:** Accepted.

Use a GitHub App user authorization for the viewer. The effective access must be the intersection of the user's own repository permissions and the App's granted permissions. Do not use an installation token to bypass a human viewer's access. Keep tokens out of URLs and Pages assets.

## D-016 — Browser retrieval uses GitHub REST directly

**Status:** VERIFIED end-to-end for artifact/ZIP/Contents retrieval; multi-user denial/revocation deferred.

GitHub documents CORS for REST requests from any origin, and the artifact API supports fine-grained GitHub App user tokens with Actions: read. The download endpoint returns a 302 to a temporary URL that expires after one minute. The docs alone did not establish the final storage host's CORS or browser ZIP readability, but both were subsequently VERIFIED from the real Pages origin. No data proxy was added. See GITHUB_PAGES.md and LIVE_TESTS.md.

## D-017 — Viewer projection is source-free and versioned

**Status:** Accepted schema/security boundary; projection mapper and viewer are DESIGN-ONLY.

The raw execution artifact is not the viewer contract. A separate report.json projection uses a strict allowlist, versioning and bounds. It contains identity, summary counts, enumerated component kinds/change classes and file/line navigation only. It excludes source text, symbol names, literals, raw pipeline JSON, raw node IDs and diff hunks. GitHub artifact metadata supplies the post-upload artifact ID/digest/created/expiry fields. See REPORT_SCHEMA.md.

## D-018 — GitHub App web auth with an exchange-only Worker

**Status:** Implemented and live-verified (App + exchange-only Worker + Pages auth); scoped to one Worker hostname.

Use a GitHub App user access token with Actions: read and Contents: read. GitHub's browser web authorization flow uses state and PKCE S256, but the code exchange requires the App client secret. Keep that secret in a minimal Worker that only exchanges authorization codes and returns the user token; it must not proxy or store report/source data. Keep the token in browser memory and do not request offline_access. Device Flow is not the default for a normal website; GitHub documents it for headless clients.

## D-019 — Skip fork PRs in the first consumer release

**Status:** Accepted first-release policy (skip fork PRs); not yet exercised live.

The current reusable workflow accepts one source_repository for both before/after SHAs. Fork PRs can have base and head commits in different repositories, and fork-triggered pull_request workflows receive read-only GITHUB_TOKEN permissions by default. Skip fork PRs until a two-repository source contract and explicit permission model are designed. Do not use pull_request_target to run untrusted fork code with privileged credentials.

## D-020 — Check Run publishing via caller GITHUB_TOKEN

**Status:** INCOMPLETE; created/updated live with a placeholder viewer URL, never with a real viewer URL.

GitHub's Checks API requires a GitHub App token with Checks: write. GitHub documents GITHUB_TOKEN as an installation access token for the Actions GitHub App, and the Checks endpoint accepts installation access tokens. Use a separate caller-owned publisher job with checks: write and actions: read; the current reusable workflow's contents: read ceiling cannot elevate itself. If the API call fails in the real consumer test, use an Actions job summary and optional PR comment. See DISTRIBUTION.md.

## D-021 — Reusable workflow must explicitly check out its own support files

**Status:** Implemented in PR #9 and merged; live-verified.

The reusable workflow previously checked out without an explicit repository/ref and then read central scripts and the root POM from that checkout. GitHub documents that the github context in a called reusable workflow is associated with the caller. The merged fix checks out `job.workflow_repository` at `job.workflow_sha` into `.diffmagic-central` with a fail-closed identity gate. GHES remains unsupported; empty/malformed identities are covered by a contract test only. See SELF_CHECKOUT_PROPOSAL.md.

## D-022 — Projection allowlist is derived from a raw-field audit, not raw copying

**Status:** Proposed schema; mapper DESIGN-ONLY.

The viewer `report.json` allowlist is refined from read-only inspection of representative `diff_components.json` and `summary.json` shapes. Raw `content`, `component_name`, `edge_label`, `edge_label_full`, `java_id` and raw node `type` are source-bearing or source-derived and must never be serialized. `position` is parsed into bounded integers; `file` is retained only as validated relative navigation metadata. Component refs are report-local (`cmp-NNNNNN`), not raw `component_id`. The projection is bounded (2 MiB, 5,000 files, 20,000 components, 2,000 changes/component, 50,000 total changes) and has an explicit empty-output state. See REPORT_SCHEMA.md.

## D-023 — Check Run publishing is a separate caller-owned job

**Status:** INCOMPLETE; design exercised live with a placeholder viewer URL.

The consumer caller workflow adds a `publish-check` job after the reusable run job. It requests only `actions: read` and `checks: write`, discovers the artifact by the reusable workflow's exact `artifact_name` output plus the exact `github.run_id`/`github.run_attempt`, verifies artifact metadata and head SHA, and creates a Check Run on the PR head SHA with `details_url` pointing at the exact viewer URL. The always-on fallback is the Actions job summary; an optional PR comment needs `pull-requests: write`. Fork PRs are skipped. See CHECK_RUN_PUBLISHER.md.

## D-024 — Reusable workflow checks out its own support files at the pinned release commit

**Status:** Implemented in PR #9 and merged; live-verified.

Resolve finding 10 by checking out the callee repository at `job.workflow_sha` (repository `job.workflow_repository`) into a separate `.diffmagic-central` path and failing closed when the identity is unavailable. Caller-associated `github.workflow_sha` and `github.job_workflow_sha` are not used, and caller-supplied pins are not treated as an equivalent fallback. Source materialization remains scoped to `source_repository`. The repository is now public; a dedicated release repo/tag/SHA-pin policy remains open. See SELF_CHECKOUT_PROPOSAL.md.

## D-025 — Browser artifact proof must be executed without a proxy

**Status:** Core gate VERIFIED; multi-user/revocation rows deferred.

Direct browser retrieval from a Pages origin was verified end-to-end for preflight, redirect following, final storage-host CORS/readability, in-browser ZIP extraction, immutable Contents reads, invalid-token and deleted-artifact negatives. No backend/proxy/relay participated. Still unproven: two authorized users, one unauthorized user, access revocation and one-minute expiry. The harness is deployed on `gh-pages`. See BROWSER_PROOF.md and LIVE_TESTS.md.

## Release constraint

`etbrem/diffmagic-gitflow` is now public (made public 2026-12-09 after a full-history secret scan and an `author_association` gate check), so public consumer repositories can call its reusable workflow. A dedicated release repo/tag/SHA-pin policy for third-party consumers is still undecided. Changing repository visibility is a separate explicit action; do not change visibility without approval.
