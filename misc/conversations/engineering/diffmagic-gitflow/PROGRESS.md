# Progress

**Current status:** PR #2 remains open, draft and unmerged. Its cache-backed execution and materialization work has successful Actions validation; the user has paused further pipeline fixes/tests and shifted focus to arbitrary-repository adoption, artifact presentation and automation design.

## Existing execution implementation and evidence

- [x] Implemented cache-backed reusable execution and independent lhs/rhs/before/after materialization.
- [x] Added materializer, cache-contract and artifact-staging tests.
- [x] Actions run [#31](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48148415560) passed the materializer, cache-contract and artifact-staging checks, including live empty and non-empty commit comparisons and a slash-containing branch ref.
- [x] Reusable workflow smoke run [#8](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48146617863) passed with both compiled caches restored; the seven-output pipeline and artifact upload succeeded.
- [x] Artifact `cache-smoke-f7874c544ec8fefc` was downloaded and inspected: 10 files, nine manifest checksums valid, no source trees, `.git` or `output.json`.
- [ ] Issue-comment delivery and artifact follow-up comment have not been verified end to end.
- [ ] Current semantic pipeline limitations remain documented in INSTALLATION.md/EVIDENCE.md. Do not work on these now unless the user explicitly reopens that scope.

## Accepted product decisions (2026-12-08)

- [x] First release uses **manual workflow installation**: repository owners add the thin caller workflow themselves.
- [x] No automatic setup PR or App-driven repository file mutation in the first release.
- [x] A centrally maintained reusable workflow is the intended execution interface for consumer repositories.
- [x] GitHub Pages is the preferred host for a static viewer frontend.
- [x] Viewer data should be retrieved directly from GitHub under the current user's authorization; no report store, source proxy or external report host is planned.
- [x] Pages must contain generic frontend assets only. Reports and source-bearing outputs must never be deployed as Pages assets.
- [ ] Browser-side private artifact retrieval (CORS, redirects, ZIP parsing) remains unproven.
- [ ] GitHub App user-auth flow and whether an auth-only callback is needed remain unresolved.
- [ ] Check Run creation via the consumer workflow's GITHUB_TOKEN remains to be proven; use a job summary/comment fallback if needed.

## Distribution/viewer design documents

- [DISTRIBUTION.md](DISTRIBUTION.md): manual onboarding, caller/reusable workflow contract, artifact ownership/discovery, PR status, security and first-release sequence.
- [GITHUB_PAGES.md](GITHUB_PAGES.md): Pages hosting, browser-side GitHub API retrieval, authentication options, token handling and proof gates.
- Related prior exploration: [ws-diffmagic PR #11](https://github.com/personal34/ws-diffmagic/pull/11), workspace `misc/conversations/distribution/github-pr-viewer/`.

## Current architecture in one sentence

A repository owner manually installs a small caller workflow; that workflow invokes a centrally maintained reusable workflow, which runs in the caller repository's Actions context and uploads a run-bound artifact there; a GitHub Pages static viewer authenticates the human reviewer and retrieves that exact artifact and immutable source files directly from GitHub.

## Next design work (not pipeline work)

1. Confirm the public repository that will host the reusable workflow; current `etbrem/diffmagic-gitflow` is private and cannot serve external public callers while private.
2. Freeze the first-release caller workflow template, including required Actions settings, minimum permissions and immutable reusable-workflow SHA.
3. Define the viewer-facing report projection and locator manifest separately from current raw pipeline outputs. Do not publish source-bearing outputs to Pages.
4. Design a disposable private-repository browser proof with two authorized users and one unauthorized user; verify artifact API CORS, redirect handling, ZIP extraction, immutable source retrieval and denial.
5. Resolve GitHub App web authorization and the minimal callback/token handoff without adding a report/data backend.
6. Verify Check Run publishing with GITHUB_TOKEN; decide on a minimal fallback.
7. Define artifact expiry, fork-PR behavior, rerun identity and stale-link UX.

## Explicit scope boundary

Do not fix the Diffmagic pipeline or run further pipeline tests as part of the current task. Do not implement the viewer or change workflow automation until the distribution design and its proof gates are reviewed. Preserve PR #2 as draft/open/unmerged.
