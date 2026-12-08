# Progress

**Current status (2026-12-08):** PR #2 and PR #4 remain open, draft and unmerged. PR #4 remains stacked on PR #2. The user has paused execution-pipeline work and is focusing on arbitrary-repository consumption and report viewing.

## Repository and PR state verified this session

- Repository: `etbrem/diffmagic-gitflow`, private; default branch `main`.
- `main` HEAD: `97f1f4dae787cccdcb9e1eca2ff4140d3ad6aea4`.
- PR #2: `gitflow/issue-comment-bootstrap` at `a53f2a8feb5858ba96fe84f4337df37c833757b9`, base `main` at `97f1f4d`; open, draft, unmerged, reported mergeable.
- PR #4: `docs/manual-install-github-pages` at `3609f9e04c27f9fad9f0a3ba652c3d0a061e3c24`, base `gitflow/issue-comment-bootstrap` at `a53f2a8feb5858ba96fe84f4337df37c833757b9`; open, draft, unmerged, reported mergeable.
- Branch refs matched the PR head SHAs at inspection time.
- PR #2 changes 15 files; PR #4 changes 8 documentation files.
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

## Browser retrieval and authentication findings

- [x] GitHub REST API documents CORS for AJAX requests from any origin, including Authorization in the preflight example.
- [x] Actions artifact list/get/download endpoints support GitHub App user access tokens with Actions: read.
- [x] Artifact download returns HTTP 302 to a temporary URL that expires after one minute.
- [x] Contents API supports immutable ref selection and Contents: read for source files.
- [ ] CORS on the redirected artifact-storage host and browser ZIP extraction are unproven.
- [ ] No isolated Pages-origin browser proof was run in this session; no authenticated browser session was available.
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
- [ ] Audit representative raw outputs and design a deterministic projection mapper. This is a separate report-projection task; do not alter the semantic pipeline.

## Existing execution validation (not reopened)

- [x] Cache-backed reusable execution and independent lhs/rhs/before/after materialization are implemented in PR #2.
- [x] Actions run #31 passed materializer, cache-contract and artifact-staging validation.
- [x] Reusable workflow smoke run #8 passed with compiled caches restored and the artifact independently inspected.
- [ ] Issue-comment delivery and follow-up artifact comment have not been verified end to end.
- [ ] Existing semantic limitations remain documented. Do not work on them now.

## Next design/proof sequence

1. Approve a public release host (without changing visibility of this repository).
2. Resolve the reusable-workflow self-checkout/support-file issue in a separately authorized workflow change.
3. Run the isolated Pages-origin private artifact CORS/redirect/ZIP proof.
4. Run immutable source retrieval at base/head SHAs and verify unauthorized denial.
5. Implement/test the auth-only code-exchange Worker after the App registration and callback model are approved.
6. Confirm the report projection mapping from representative raw outputs without changing the pipeline.
7. Test a separate caller publisher job using `GITHUB_TOKEN`, `checks: write`, and `actions: read`.
8. Finalize retention, rerun, missing-artifact and stale-link UX.

## Scope boundary

No execution workflow, `materialize.py`, artifact staging script, Java, Difftastic, Python or shell pipeline code was modified. No pipeline tests were run. No PR was merged and no repository visibility was changed.
