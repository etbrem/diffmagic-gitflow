# Diffmagic Hosted Service: Anonymous Public + Authenticated Private Repositories

## Purpose
Design optional multi-user support for the Docker-hosted Diffmagic API, viewer and MCP service while preserving anonymous use of public GitHub repositories.

## Core requirement
**Anyone can use Diffmagic on a public GitHub repository without signing in.** GitHub authentication is optional, not a prerequisite. Anonymous visitors can submit and inspect their own public-repository runs. Sign-in and GitHub App installation are required only for private-repository access and account-scoped features.

A signed-in user's public-repository request may still use the unauthenticated public path. Do not force public requests through OAuth merely because the service supports accounts.

## Scope
- Phase A: anonymous public-repository execution and per-principal run/artifact/source/MCP isolation.
- Phase A: server-side public-repository admission and ambient Git credential isolation in multi mode.
- Preserve compatibility with local and single-operator deployments.
- Later phase (not Phase A): GitHub App sign-in and repository authorization for private repositories.
- Quotas, cache isolation and retention as required by the serving-layer security model.

## Out of scope
No semantic-pipeline changes, no requirement for distributed execution, no authentication wall for public repositories, and no implementation in this documentation task.

## Entry points
- [INDEX.md](INDEX.md), [PROGRESS.md](PROGRESS.md), [NEXT_PROMPT](NEXT_PROMPT)
- [DECISIONS.md](DECISIONS.md), [ARCHITECTURE.md](ARCHITECTURE.md), [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md)
- [TRACKING.md](TRACKING.md) — Linear parent and phase issues
- Existing Docker workspace: [../diffmagic-docker/README.md](../diffmagic-docker/README.md)
- Existing GitHub App/browser POC: [../../engineering/diffmagic-gitflow/README.md](../../engineering/diffmagic-gitflow/README.md)
- [Conversation workspace playbook](../../../playbooks/conversations.md)

## Status
**Audit** complete on `main` ([AUDIT.md](AUDIT.md), E-001). **Phase A1 (LIN-21)** principal identity and run ownership are implemented on branch `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` (review base `54175651691e33ecaeedb831a350b38d1443195e`); verification through E-009 — **owner acceptance pending**, not merged. **A2** public admission / credential isolation and **private GitHub App auth** are not implemented. Design: [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md). Tracking: [TRACKING.md](TRACKING.md). Gate: [NEXT_PROMPT](NEXT_PROMPT), [A1_CUMULATIVE_REVIEW.md](A1_CUMULATIVE_REVIEW.md).
