# Progress

**Current status (2026-12-09):** The repository is public. PR #2 (issue-comment bootstrap), PR #9 (self-checkout fix) and PR #10 (slash-ref smoke fix) are merged into `main` (head `421cb0a`). PR #4 (this documentation PR) is open as a draft with its base retargeted to `main`; it is no longer based on PR #2. Pages is a working auth/artifact-access POC, not a finished report viewer: sign-in, artifact download and ZIP/Contents retrieval are proven, while the projection mapper and report viewer are design-only.

Labels used below and throughout these docs: VERIFIED (live evidence exists), INCOMPLETE (partly verified), DESIGN-ONLY (not implemented).

## Repository and PR state

- Repository: `etbrem/diffmagic-gitflow`, public; default branch `main`.
- PR #2: `gitflow/issue-comment-bootstrap`, merged into `main`.
- PR #9: `fix/self-checkout-central`, merged into `main`.
- PR #10: `fix/install-smoke-main-safe`, merged into `main`.
- PR #4: `docs/manual-install-github-pages`, open draft; base `main`, not stacked.
- Branch head SHAs go stale; re-check branches, PRs and checks at the start of each session. `main` was rewritten once (no tree changes) to replace an author email on three merge commits; see the mapping note in [LIVE_TESTS.md](LIVE_TESTS.md). `main` head is `421cb0a`.
- At the 2026-12-08 inspection, PR #2 changed 15 files and PR #4 changed 8 documentation files.
- No issue comments, PR conversation comments, submitted reviews or inline review threads were returned for either PR at that time.
- The head commits had zero Check Runs and no workflow runs returned by the commit/event lookup at that time.
- The only open issue returned at that time was #1, “Bootstrap Diffmagic installation and issue-comment Gitflow”.

Do not merge PR #4 or change its base away from `main`.

## Existing execution implementation (read-only reference)

PR #2 (merged) contains the current cache-backed reusable workflow, input materializer and artifact staging. It exposes `lhs`, `rhs`, `before`, `after`, required `source_repository`, optional `artifact_prefix`, and outputs `artifact_name`, `artifact_path`, `artifact_run_url`.

The existing artifact has seven raw pipeline outputs, `input-diff.patch`, `provenance.txt` and `manifest.json`. The raw outputs are not a viewer payload. Do not modify the execution workflow, materializer, staging script, Java, Difftastic, Python or shell pipeline during the current design phase.

## Consumer integration findings

- [x] Manual caller workflow remains the accepted first-release installation model.
- [x] The central reusable workflow must be hosted in a public repository for public consumers; this repository is now public. A dedicated release repo/tag/SHA-pin policy is still undecided.
- [x] A concrete caller template is documented in DISTRIBUTION.md using the inspected workflow_call input contract.
- [x] Same-repository PRs are the only proposed first-release scope. Fork PRs are skipped because the current input contract uses one source_repository for both SHAs and fork PR tokens are read-only by default.
- [x] The caller-context support-file blocker was resolved by the self-checkout fix in PR #9 (merged): `job.workflow_repository`/`job.workflow_sha` are checked out into `.diffmagic-central` with a fail-closed identity gate. VERIFIED by the positive/negative runs in [LIVE_TESTS.md](LIVE_TESTS.md); the empty/malformed gate is covered by a contract test only, and GHES is unsupported.
- [x] Exact artifact discovery is run-scoped and name/attempt-bound, not “latest artifact for PR”.
- [x] Check Run creation/update is INCOMPLETE: created and updated live with a placeholder viewer URL; never yet published with a real viewer URL. See [LIVE_TESTS.md](LIVE_TESTS.md).
- [ ] Decide a dedicated release repo/tag/SHA-pin policy for third-party consumers (simpler now that the repo is public).

## Consumer integration proof/design work added (2026-12-09)

- [x] [BROWSER_PROOF.md](BROWSER_PROOF.md): executable, isolated Pages-origin proof for a harmless artifact, redirect/CORS/ZIP extraction and immutable Contents reads. VERIFIED for the artifact/redirect/ZIP/Contents path from `http://127.0.0.1` and from the real Pages origin `https://etbrem.github.io/diffmagic-gitflow/artifact-proof.html`; the two-authorized-users, unauthorized-user and revocation rows remain UNPROVEN/DEFERRED. See [LIVE_TESTS.md](LIVE_TESTS.md).
- [x] [proof/artifact-proof.html](proof/artifact-proof.html): dependency-free static harness served from the Pages `gh-pages` branch. It calls `api.github.com` directly, keeps tokens in memory only, follows the browser redirect, parses the ZIP in memory and logs observable status/headers. The exchange-only auth flow is implemented via `proof/auth/`.
- [x] [REPORT_SCHEMA.md](REPORT_SCHEMA.md): field-level audit of source-bearing raw fields (`content`, `component_name`, `edge_label`, `edge_label_full`, `java_id`, `type`), a versioned bounded allowlist, the empty-output case and a source-free example derived from `funcRename`. The projection mapper remains DESIGN-ONLY (not implemented).
- [x] [CHECK_RUN_PUBLISHER.md](CHECK_RUN_PUBLISHER.md): caller-owned publisher design using `artifact_name` + exact run ID/attempt, `actions: read` + `checks: write`, exact viewer `details_url`, job-summary fallback and fork skipping. INCOMPLETE: created/updated live with a placeholder viewer URL only.
- [x] [SELF_CHECKOUT_PROPOSAL.md](SELF_CHECKOUT_PROPOSAL.md): IMPLEMENTED in PR #9 and merged. Uses `job.workflow_repository`/`job.workflow_sha`, fails closed when unavailable, and does not treat caller-supplied pins as equivalent. GHES remains unsupported and untested.
- [ ] Implement and test the source-free projection mapper and its canary/limits tests.
- [ ] Publish a Check Run with a real viewer URL (currently INCOMPLETE).
- [ ] Run the deferred tests tracked in [LIVE_TESTS.md](LIVE_TESTS.md): second-account access denial, fork-PR skip, deliberate publish failure, expired-artifact handling.

## Review-fix pass (2026-12-09, second pass)

- [x] Browser proof no longer logs source text: `TextDecoder` previews removed from ZIP extraction and Contents reads; logs carry only names, byte counts and SHA-256 hashes. Verified with `grep -nE "TextDecoder|preview" artifact-proof.html` (no matches).
- [x] ZIP parsing/limits moved to `proof/zip-guard.mjs`: duplicate entry names rejected; actual compressed/decompressed bytes counted while streaming; downloaded ZIP capped before/while buffering. `BROWSER_PROOF.md` lists each limit and value.
- [x] Added local Node checks `proof/test-zip-guard.mjs` (built-ins only) covering valid ZIP, duplicate names, forged small declared size that inflates past the limit, and oversized download. All checks pass locally; this is **not** a browser or GitHub test.
- [x] `REPORT_SCHEMA.md` now separates `empty_analysis` (input changed, no components) from `empty_input` (verified zero changed files) and derives changed-file metadata from trusted base/head name-status data, with `changed_files: null` when unavailable.
- [x] `CHECK_RUN_PUBLISHER.md` writes the job summary in a resolve step before any Checks call, adds a safety net and explicit failure capture, and makes publishing idempotent via list/PATCH-before-POST.
- [x] `SELF_CHECKOUT_PROPOSAL.md` now requires `job.workflow_repository`/`job.workflow_sha`, fails closed when unavailable, and no longer treats caller inputs as an equivalent pin.

## Live test status

Live testing has run on `etbrem/diffmagic-gitflow`. Evidence (runs, artifacts, check runs) is recorded in [LIVE_TESTS.md](LIVE_TESTS.md).

| Required live test | Status | Notes |
|---|---|---|
| Issue-comment workflow end to end on `main` | VERIFIED | issue #11 comment -> run 48190662130 (validate-command, dispatch-run, post-result all success), artifact `diffmagic-f7874c544ec8fefc` (1,215,089 bytes), result comment posted; cache miss before seeding failed closed as expected. |
| Cache reuse (Difftastic + Maven compiled outputs) | VERIFIED | seeded by push run 48189683184; later runs hit both caches. |
| Self-checkout fix + fail-closed identity gate | VERIFIED / INCOMPLETE | positive and negative live runs 48188695034 pass; empty/malformed `job.workflow_*` covered by contract test only; GHES unsupported. |
| Artifact creation / discoverability / download / browser ZIP + Contents retrieval | VERIFIED | real Pages origin browser run and Contents at immutable SHA matched. |
| GitHub App user-token sign-in + exchange Worker | VERIFIED | real browser sign-in as Untimely3078 passed; artifact and Contents reads matched. |
| Check Run publication + job-summary fallback | INCOMPLETE | created/updated live with a placeholder viewer URL; real viewer URL, deliberate failure and fork-skip not yet run. |
| GitHub Pages hosting/access | VERIFIED | `gh-pages` branch, `https://etbrem.github.io/diffmagic-gitflow/` live. |
| Manual install in an arbitrary third-party repo | UNPROVEN | no separate consumer repo tested yet. |
| Two authorized users / unauthorized user / revocation | UNPROVEN (deferred) | needs a second GitHub account; deliberately not run. |

## Browser retrieval and authentication findings

- [x] GitHub REST API documents CORS for AJAX requests from any origin, including Authorization in the preflight example.
- [x] Actions artifact list/get/download endpoints support GitHub App user access tokens with Actions: read.
- [x] Artifact download returns HTTP 302 to a temporary URL that expires after one minute.
- [x] Contents API supports immutable ref selection and Contents: read for source files.
- [x] CORS on the redirected artifact-storage host (Azure blob) and browser ZIP extraction are VERIFIED from the real Pages origin.
- [x] The harness is deployed on Pages and was executed in headless Chrome against the real origin.
- [x] GitHub App user access tokens are the right user-boundary model: resource access/permissions are the intersection of the app's and user's grants.
- [x] Browser web auth requires the App client secret for code exchange; used a minimal exchange-only Worker.
- [x] Default user access token lifetime is 8 hours; expiring tokens confirmed on; no `offline_access` requested for the initial viewer.
- [x] Implemented and live-verified the auth exchange and token handoff (real browser sign-in passed).
- [ ] Verify denial for an unauthorized user and revocation (deferred; needs a second account).

## Viewer projection

- [x] Added proposed `REPORT_SCHEMA.md` version 1.0.0.
- [x] Defined an allowlist of repository/PR/run/revision identity, summary counts, component enums and file/line navigation.
- [x] Artifact ID, digest, size, created_at and expires_at are joined from GitHub API metadata after upload; the artifact ID is not self-embedded in report.json.
- [x] Explicitly excluded source text, symbol names, literals, raw outputs, raw node identifiers, diff hunks and logs.
- [x] Audited the representative raw shapes (`funcRename`, `classRename`, `intersectingChanges`, `0-kafka`, `complexArgument`) read-only and refined the allowlist, bounds, empty-output case and source-free example in REPORT_SCHEMA.md.
- [ ] DESIGN-ONLY: implement the deterministic projection mapper, JSON Schema and canary/limits tests. `report.json` rendering and a production report viewer are also DESIGN-ONLY. Do not alter the semantic pipeline.

## Existing execution validation (not reopened)

- [x] Cache-backed reusable execution and independent lhs/rhs/before/after materialization are implemented and merged in PR #2.
- [x] Actions run #31 passed materializer, cache-contract and artifact-staging validation.
- [x] Reusable workflow smoke run #8 passed with compiled caches restored and the artifact independently inspected.
- [x] Issue-comment delivery and follow-up artifact comment verified end to end on `main` (run 48190662130).
- [ ] Existing semantic limitations remain documented. Do not work on them now.

## Next design/proof sequence

1. Decide a dedicated release repo/tag/SHA-pin policy now that the repository is public (no visibility change needed).
2. Browser re-verification of the updated auth callback/harness after the security fixes: DONE, PASSED 2026-12-09 ~03:00 Israel time (LIVE_TESTS.md Round 5).
3. Run the deferred negative tests: access denial for a second account, revocation, fork-PR skip, deliberate Check Run failure, expired-artifact handling.
4. Publish a Check Run with a real viewer URL to close the INCOMPLETE publisher status.
5. Deploy the minimal viewer from `viewer/minimal-report` to Pages after review, then exercise GitHub App OAuth against a real consumer-repository artifact (the old central fixture browser test does not prove this).
6. If the POC demonstrates value, consider a separate producer-side `report.json` projection/schema and canary/limits work later; it is not required by the current viewer.
7. Finalize retention, rerun, missing-artifact and stale-link UX.

## Scope boundary

The self-checkout fix (PR #9), slash-ref fix (PR #10) and issue-comment bootstrap (PR #2) were merged in earlier rounds; this documentation round did not modify `materialize.py`, the staging script or the semantic pipeline. Local tests run this round: `proof/test-zip-guard.mjs` (27 checks) and `proof/test-auth-static.mjs` (18 checks), both PASS; they are not browser or live GitHub tests. The updated callback/harness browser re-run after the security fixes PASSED (2026-12-09 ~03:00 Israel time, after the gh-pages 6168831 deploy; see LIVE_TESTS.md Round 5). See [LIVE_TESTS.md](LIVE_TESTS.md) for the full evidence and the deferred-test list.


## Minimal report viewer (2026-12-09)

The browser-only viewer implementation is on branch `viewer/minimal-report`. It adapts the existing schema-v2 artifact in memory and preserves the current consumer workflow and GitHub App exchange architecture. It is not deployed to `gh-pages`. The real `tmptest` artifact has been validated offline against its manifest, ZIP digest and all nine payload checksums, and the semantic mapping has been tested. Consumer-repository OAuth/artifact access in a browser remains unverified until the branch is deployed and exercised from the Pages origin. See [VIEWER_IMPLEMENTATION.md](VIEWER_IMPLEMENTATION.md).
