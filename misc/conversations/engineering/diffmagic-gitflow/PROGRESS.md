# Progress

**Current status (2026-12-09):** PR #2 and PR #4 remain open, draft and unmerged. PR #4 remains stacked on PR #2. The user has paused execution-pipeline work and is focusing on arbitrary-repository consumption and report viewing.

## Repository and PR state

- Repository: `etbrem/diffmagic-gitflow`, private; default branch `main`.
- PR #2: `gitflow/issue-comment-bootstrap`, open, draft, unmerged, reported mergeable; base `main`.
- PR #4: `docs/manual-install-github-pages`, open, draft, unmerged, reported mergeable; base `gitflow/issue-comment-bootstrap`.
- Branch head SHAs are intentionally not recorded here; they go stale. Re-check branches, PRs and checks at the start of each session.
- At the 2026-12-08 inspection, PR #2 changed 15 files and PR #4 changed 8 documentation files.
- No issue comments, PR conversation comments, submitted reviews or inline review threads were returned for either PR.
- The head commits had zero Check Runs and no workflow runs returned by the commit/event lookup.
- The only open issue returned was #1, “Bootstrap Diffmagic installation and issue-comment Gitflow”.

Do not merge either PR or change PR #4's base.

## Existing execution implementation (read-only reference)

PR #2 contains the current cache-backed reusable workflow, input materializer and artifact staging. It exposes `lhs`, `rhs`, `before`, `after`, required `source_repository`, optional `artifact_prefix`, and outputs `artifact_name`, `artifact_path`, `artifact_run_url`.

The existing artifact has seven raw pipeline outputs, `input-diff.patch`, `provenance.txt` and `manifest.json`. The raw outputs are not a viewer payload. Do not modify the execution workflow, materializer, staging script, Java, Difftastic, Python or shell pipeline during the current design phase.

## Consumer integration findings

- [x] Manual caller workflow remains the accepted first-release installation model.
- [x] The central reusable workflow must be hosted in a public repository for public consumers; the current repository remains private unless explicitly approved otherwise.
- [x] A concrete caller template is documented in DISTRIBUTION.md using the inspected workflow_call input contract.
- [x] Same-repository PRs are the only proposed first-release scope. Fork PRs are skipped because the current input contract uses one source_repository for both SHAs and fork PR tokens are read-only by default.
- [x] A significant integration blocker was found by inspection: the reusable workflow's default checkout is caller-context, but subsequent steps expect central scripts and POM. It must explicitly fetch its own support files at the pinned release revision before arbitrary consumer use. No workflow was changed.
- [x] Exact artifact discovery is run-scoped and name/attempt-bound, not “latest artifact for PR”.
- [x] Check Runs are supported in principle by the documented GitHub App installation token + Checks: write model; an actual publisher-job test remains pending.
- [ ] Designate/approve a public release host and SHA pinning process.

## Consumer integration proof/design work added (2026-12-09)

- [x] Added [BROWSER_PROOF.md](BROWSER_PROOF.md): an executable, isolated Pages-origin proof plan for a private harmless artifact, two authorized users, one unauthorized user, redirect/CORS/ZIP extraction, immutable Contents reads, expiry, deletion and revocation. Every evidence row is `UNPROVEN`; no browser proof was run.
- [x] Added [proof/artifact-proof.html](proof/artifact-proof.html): a dependency-free static harness that calls `api.github.com` directly, holds a pasted token in memory only, follows the browser redirect, parses the ZIP in memory and logs observable status/headers. It is **not deployed** and has not been executed. The exchange-only auth flow is a TODO.
- [x] Refined [REPORT_SCHEMA.md](REPORT_SCHEMA.md) after read-only inspection of the sample shapes: field-level audit of source-bearing raw fields (`content`, `component_name`, `edge_label`, `edge_label_full`, `java_id`, `type`), a versioned allowlist with bounds, the empty-output case, and a source-free projected example derived from `funcRename`. No mapper was implemented.
- [x] Added [CHECK_RUN_PUBLISHER.md](CHECK_RUN_PUBLISHER.md): caller-owned publisher job design using `artifact_name` + exact run ID/attempt, `actions: read` + `checks: write`, exact viewer `details_url`, job-summary/comment fallback and fork skipping. Integration test is `UNPROVEN`.
- [x] Added [SELF_CHECKOUT_PROPOSAL.md](SELF_CHECKOUT_PROPOSAL.md): separately scoped proposal for finding 10 using `job.workflow_repository`/`job.workflow_sha` (with a validated explicit-pin fallback), the private-host constraint, options and test plan. Not implemented; requires I B authorization to modify `run-diffmagic.yml`.
- [ ] Execute the browser proof when a Pages origin, disposable private repository, test App and three test users exist.
- [ ] Implement and test the source-free projection mapper and its canary/limits tests.
- [ ] Run the Check Run publisher integration test in a disposable consumer repository.
- [ ] Obtain authorization for, then implement and test, the self-checkout fix.

## Review-fix pass (2026-12-09, second pass)

- [x] Browser proof no longer logs source text: `TextDecoder` previews removed from ZIP extraction and Contents reads; logs carry only names, byte counts and SHA-256 hashes. Verified with `grep -nE "TextDecoder|preview" artifact-proof.html` (no matches).
- [x] ZIP parsing/limits moved to `proof/zip-guard.mjs`: duplicate entry names rejected; actual compressed/decompressed bytes counted while streaming; downloaded ZIP capped before/while buffering. `BROWSER_PROOF.md` lists each limit and value.
- [x] Added local Node checks `proof/test-zip-guard.mjs` (built-ins only) covering valid ZIP, duplicate names, forged small declared size that inflates past the limit, and oversized download. All checks pass locally; this is **not** a browser or GitHub test.
- [x] `REPORT_SCHEMA.md` now separates `empty_analysis` (input changed, no components) from `empty_input` (verified zero changed files) and derives changed-file metadata from trusted base/head name-status data, with `changed_files: null` when unavailable.
- [x] `CHECK_RUN_PUBLISHER.md` writes the job summary in a resolve step before any Checks call, adds a safety net and explicit failure capture, and makes publishing idempotent via list/PATCH-before-POST.
- [x] `SELF_CHECKOUT_PROPOSAL.md` now requires `job.workflow_repository`/`job.workflow_sha`, fails closed when unavailable, and no longer treats caller inputs as an equivalent pin.

## Live test status

Live GitHub testing is blocked. There is no bot-owned GitHub account or disposable test repository, and the only credential on this machine belongs to the repo owner's personal account, which must not be used. No repository was created, no workflow was triggered, no Pages site was enabled and no repository settings or visibility were changed.

| Required live test | Status | Blocker |
|---|---|---|
| Manual install in an arbitrary repo | UNPROVEN | no bot-owned GitHub account/disposable repo available; owner's personal account must not be used |
| Reusable workflow invocation + cached-component reuse | UNPROVEN | no bot-owned GitHub account/disposable repo available; owner's personal account must not be used |
| Artifact creation / discoverability / download / browser validation | UNPROVEN | no bot-owned GitHub account/disposable repo available; owner's personal account must not be used |
| Check Run publication + job-summary fallback (incl. deliberate failure path) | UNPROVEN | no bot-owned GitHub account/disposable repo available; owner's personal account must not be used |
| GitHub Pages hosting/access | UNPROVEN | no bot-owned GitHub account/disposable repo available; owner's personal account must not be used |

## Browser retrieval and authentication findings

- [x] GitHub REST API documents CORS for AJAX requests from any origin, including Authorization in the preflight example.
- [x] Actions artifact list/get/download endpoints support GitHub App user access tokens with Actions: read.
- [x] Artifact download returns HTTP 302 to a temporary URL that expires after one minute.
- [x] Contents API supports immutable ref selection and Contents: read for source files.
- [ ] CORS on the redirected artifact-storage host and browser ZIP extraction are unproven.
- [x] Wrote an executable isolated proof plan and a not-deployed harness. It has not been run; all evidence rows remain `UNPROVEN`.
- [ ] No isolated Pages-origin browser proof was run; no browser, disposable repository, test App or set of test users was available.
- [x] GitHub App user access tokens are the right user-boundary model: resource access/permissions are the intersection of the app's and user's grants.
- [x] Browser web auth requires the App client secret for code exchange; recommended design is a minimal exchange-only Worker.
- [x] Default user access token lifetime is 8 hours; do not request offline_access or persist refresh tokens for the initial viewer.
- [ ] Implement/test the auth exchange and token handoff.
- [ ] Verify the private artifact redirect and immutable source retrieval using two authorized users and one unauthorized user.

## Viewer projection

- [x] Added proposed `REPORT_SCHEMA.md` version 1.0.0.
- [x] Defined an allowlist of repository/PR/run/revision identity, summary counts, component enums and file/line navigation.
- [x] Artifact ID, digest, size, created_at and expires_at are joined from GitHub API metadata after upload; the artifact ID is not self-embedded in report.json.
- [x] Explicitly excluded source text, symbol names, literals, raw outputs, raw node identifiers, diff hunks and logs.
- [x] Audited the representative raw shapes (`funcRename`, `classRename`, `intersectingChanges`, `0-kafka`, `complexArgument`) read-only and refined the allowlist, bounds, empty-output case and source-free example in REPORT_SCHEMA.md.
- [ ] Implement the deterministic projection mapper, JSON Schema and canary/limits tests. This is a separate report-projection task; do not alter the semantic pipeline.

## Existing execution validation (not reopened)

- [x] Cache-backed reusable execution and independent lhs/rhs/before/after materialization are implemented in PR #2.
- [x] Actions run #31 passed materializer, cache-contract and artifact-staging validation.
- [x] Reusable workflow smoke run #8 passed with compiled caches restored and the artifact independently inspected.
- [ ] Issue-comment delivery and follow-up artifact comment have not been verified end to end.
- [ ] Existing semantic limitations remain documented. Do not work on them now.

## Next design/proof sequence

1. Approve a public release host (without changing visibility of this repository).
2. Obtain authorization for, then resolve, the reusable-workflow self-checkout/support-file issue in a separately authorized workflow change (proposal in SELF_CHECKOUT_PROPOSAL.md).
3. Provision the browser-proof prerequisites and run the isolated Pages-origin private artifact CORS/redirect/ZIP proof (plan in BROWSER_PROOF.md; currently all `UNPROVEN`).
4. Run immutable source retrieval at base/head SHAs and verify unauthorized denial.
5. Implement/test the auth-only code-exchange Worker after the App registration and callback model are approved.
6. Implement the report projection mapper, schema and canary/limits tests from the refined REPORT_SCHEMA.md contract.
7. Run the separate caller publisher integration test using `GITHUB_TOKEN`, `checks: write`, and `actions: read` (design in CHECK_RUN_PUBLISHER.md).
8. Finalize retention, rerun, missing-artifact and stale-link UX.

## Scope boundary

No execution workflow, `materialize.py`, artifact staging script, Java, Difftastic, Python or shell pipeline code was modified. No pipeline tests, browser proofs, GitHub API calls, Check Run integrations or workflow self-checkout changes were run. Only local Node checks (`proof/test-zip-guard.mjs`) were executed; they are not browser or GitHub tests. The proof harness was not deployed. No PR was merged, no GitHub API was called and no repository visibility was changed. All work in this session was documentation and the static proof harness under `misc/conversations/engineering/diffmagic-gitflow/`.
