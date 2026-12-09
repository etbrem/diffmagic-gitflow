# Workspace index

## Bootstrap

1. [README.md](README.md) — objective, scope and non-goals.
2. [PROGRESS.md](PROGRESS.md) — current state, gates and next actions.
3. [NEXT_PROMPT](NEXT_PROMPT) — bounded next-session task.

## Task profiles

| Task | Read |
|---|---|
| Understand the complete design | README, ARCHITECTURE, DECISIONS |
| Implement issue-comment POC | POC, SECURITY, ARCHITECTURE |
| Reproduce installation and execution | LOCAL_VALIDATION, INSTALLATION, EVIDENCE |
| Build the runtime image | INSTALLATION, SECURITY, EVIDENCE |
| Design first-release distribution | DISTRIBUTION, DECISIONS, SECURITY |
| Design/implement the static viewer | GITHUB_PAGES, REPORT_SCHEMA, DISTRIBUTION, plus the ws-diffmagic PR-viewer workspace |
| Run the browser artifact proof | BROWSER_PROOF, GITHUB_PAGES, proof/artifact-proof.html, LIVE_TESTS |
| Verify PR status publishing | CHECK_RUN_PUBLISHER, DISTRIBUTION, REPORT_SCHEMA, LIVE_TESTS |
| Review the reusable-workflow self-checkout fix | SELF_CHECKOUT_PROPOSAL, DISTRIBUTION, SECURITY, LIVE_TESTS |
| Fix upstream Diffmagic execution | EVIDENCE, INSTALLATION, then inspect current source at pinned commits |
| Review safety | SECURITY, DISTRIBUTION, GITHUB_PAGES, REPORT_SCHEMA |
| Continue project planning | PLAN, PROGRESS, DECISIONS |

## Canonical ownership

- Overall objective and scope: [README.md](README.md)
- System boundaries and data flow: [ARCHITECTURE.md](ARCHITECTURE.md)
- Accepted choices and open decisions: [DECISIONS.md](DECISIONS.md)
- POC command and execution contract: [POC.md](POC.md)
- Image build/install design: [INSTALLATION.md](INSTALLATION.md)
- Trigger and execution security: [SECURITY.md](SECURITY.md)
- Stages and acceptance criteria: [PLAN.md](PLAN.md)
- Audited source facts and limitations: [EVIDENCE.md](EVIDENCE.md)
- User-run installation/execution transcript and follow-ups: [LOCAL_VALIDATION.md](LOCAL_VALIDATION.md)
- First-release user onboarding, manual workflow setup, reusable workflow and report lifecycle: [DISTRIBUTION.md](DISTRIBUTION.md)
- GitHub Pages hosting, browser API access and authentication boundary: [GITHUB_PAGES.md](GITHUB_PAGES.md)
- Versioned source-free report projection: [REPORT_SCHEMA.md](REPORT_SCHEMA.md)
- Browser artifact-download proof (retrieval/redirect/ZIP/Contents VERIFIED; multi-user/revocation rows UNPROVEN): [BROWSER_PROOF.md](BROWSER_PROOF.md)
- Deployed static proof harness: [proof/artifact-proof.html](proof/artifact-proof.html) with shared limits in [proof/zip-guard.mjs](proof/zip-guard.mjs), auth mirrors in [proof/auth/](proof/auth/), and local Node checks in [proof/test-zip-guard.mjs](proof/test-zip-guard.mjs) and [proof/test-auth-static.mjs](proof/test-auth-static.mjs)
- Caller-owned Check Run publisher (INCOMPLETE; live with placeholder viewer URL): [CHECK_RUN_PUBLISHER.md](CHECK_RUN_PUBLISHER.md)
- Reusable-workflow self-checkout fix (IMPLEMENTED, PR #9 merged): [SELF_CHECKOUT_PROPOSAL.md](SELF_CHECKOUT_PROPOSAL.md)
- Live test evidence, SHA mapping and deferred tests: [LIVE_TESTS.md](LIVE_TESTS.md)
- Current status: [PROGRESS.md](PROGRESS.md)

The related viewer exploration in `personal34/ws-diffmagic` is documented in its `misc/conversations/distribution/github-pr-viewer/` workspace, especially PR #11. This Gitflow workspace records the execution/distribution decisions specific to this repository.

The repository's shared working conventions are in [../../../playbooks/conversations.md](../../../playbooks/conversations.md) and [../../../playbooks/plan.md](../../../playbooks/plan.md).


## Authentication/session architecture workstream

The separate authentication/session design investigation is documented in [`misc/conversations/engineering/diffmagic-gitflow-auth/`](../diffmagic-gitflow-auth/README.md). Use it for the reload sign-in issue, PR #21 assessment, Cloudflare BFF proposal, token custody, replay/CSRF design and VPS-1 Gate security-pattern research. This does not replace the existing Pages/artifact/viewer documentation above.
