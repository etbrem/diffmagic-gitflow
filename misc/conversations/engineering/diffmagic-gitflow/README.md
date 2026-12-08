# Diffmagic GitHub Actions Gitflow

## Purpose

Build a reusable, GitHub-native way to execute the Diffmagic pipeline between two source trees. Inputs may be two explicitly selected GitHub directories (useful for curated examples) or the before/after commits of a repository. GitHub Actions provides an ephemeral Linux VM for input preparation and execution; outputs are eventually published as a workflow artifact.

The longer-term deliverable is a centrally maintained reusable workflow that consumer repositories invoke through a small, manually installed caller workflow, plus a static viewer for generated reports.

## Scope

- Build from the public Diffmagic umbrella, Java/JDT + Python submodule and customized Difftastic submodule.
- Use only the diff-files/ examples from public Bitroix1/change_viewer, combined with Difftastic's Files/ examples for validation. Do not initialize/build/package the change_viewer application.
- Fix integration/build/runtime defects that prevent clean headless installation and execution. Preserve the legacy semantic pipeline; do not substitute the experimental structural-export adapter.
- Produce a persistent runtime image containing compiled binaries, required runtime dependencies and scripts, but not source repositories, Git metadata, build trees or example fixtures.
- Support two input modes: explicit lhs/rhs GitHub directory URLs, or before/after commit SHAs with changed-file-only staging.
- Run from consumer repositories through a central reusable workflow and publish run-scoped artifacts.
- Present reports through a static browser viewer, with GitHub remaining the authority for source, report and user access.

## First-release onboarding decision

**Manual workflow installation is accepted for the first release.** Repository owners add a small caller workflow under `.github/workflows/` themselves. No automatic setup PR, App-driven file write, or repository Contents: write permission is required for onboarding. See [DISTRIBUTION.md](DISTRIBUTION.md).

**GitHub Pages is the preferred static viewer host.** The page should retrieve report artifacts and source directly from GitHub under the current user's authorization. Pages is only static hosting; it does not grant access to private repository data. Direct browser artifact retrieval and the minimal auth flow remain proof gates. See [GITHUB_PAGES.md](GITHUB_PAGES.md).

**The viewer report is a separate, versioned, source-free projection.** See [REPORT_SCHEMA.md](REPORT_SCHEMA.md); do not publish raw pipeline outputs or input diffs to Pages. The projection field audit, bounds and source-free example are refined there.

**Browser, PR-status and self-checkout proofs are documented but unproven.** See [BROWSER_PROOF.md](BROWSER_PROOF.md) (with the not-deployed harness at [proof/artifact-proof.html](proof/artifact-proof.html)), [CHECK_RUN_PUBLISHER.md](CHECK_RUN_PUBLISHER.md) and [SELF_CHECKOUT_PROPOSAL.md](SELF_CHECKOUT_PROPOSAL.md). No browser proof, Check Run integration test or workflow self-checkout fix has been executed.

## Non-goals for the first release

- Redesigning Diffmagic algorithms or identity propagation.
- Building a report database, source proxy, long-lived execution server or external report store.
- Provisioning a persistent VPS; the intended compute is GitHub-hosted ephemeral runners.
- Automatic repository workflow installation.
- Running arbitrary commands supplied in issue comments.
- Publishing raw source-bearing pipeline outputs to GitHub Pages or another public host.
- Including full source checkouts or validation fixtures in the runtime image.

## Current status

PR #2 remains open, draft and unmerged. The cache-backed reusable execution and input materialization implementation is validated by Actions run [#31](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48148415560); the Kafka reusable smoke run [#8](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48146617863) passed with both compiled-product caches restored and the artifact independently inspected. These runs validate the documented smoke paths, not arbitrary semantic inputs or the complete consumer installation/viewer lifecycle.

The exact transcript-derived installation flow and caveats are in [LOCAL_VALIDATION.md](LOCAL_VALIDATION.md). See [INDEX.md](INDEX.md), [PROGRESS.md](PROGRESS.md), [INSTALLATION.md](INSTALLATION.md), [EVIDENCE.md](EVIDENCE.md), [DISTRIBUTION.md](DISTRIBUTION.md), [GITHUB_PAGES.md](GITHUB_PAGES.md), [REPORT_SCHEMA.md](REPORT_SCHEMA.md), [BROWSER_PROOF.md](BROWSER_PROOF.md), [CHECK_RUN_PUBLISHER.md](CHECK_RUN_PUBLISHER.md), [SELF_CHECKOUT_PROPOSAL.md](SELF_CHECKOUT_PROPOSAL.md) and [NEXT_PROMPT](NEXT_PROMPT).

## Current execution design (PR #2)

The reusable workflow accepts independent selectors: lhs and rhs are GitHub tree-directory URLs; before and after are full commit SHAs. Exactly one selector is required for each side. before always materializes LHS and after always materializes RHS. Directory inputs are recursively materialized with relative paths preserved. A before/after commit pair uses GitHub's compare API and retrieves only changed files, including old/new rename paths.

The reusable workflow restores the exact compiled Difftastic and Maven caches populated by install-diffmagic.yml; a cache miss fails early and directs an operator to run the installation workflow. It does not clone/build upstream source in response to a request. See PROGRESS.md for implementation and validation status.

Known upstream semantic limitations remain: empty Java sides, added/deleted files and duplicate basenames are not reliably supported by the current Java/Difftastic pipeline. Materialization does not claim to solve those algorithmic issues.
