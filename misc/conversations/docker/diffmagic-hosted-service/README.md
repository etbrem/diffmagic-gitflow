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
No semantic-pipeline changes, no requirement for distributed execution, and no authentication wall for public repositories.

## Entry points
- [INDEX.md](INDEX.md), [PROGRESS.md](PROGRESS.md), [NEXT_PROMPT](NEXT_PROMPT)
- [DECISIONS.md](DECISIONS.md), [ARCHITECTURE.md](ARCHITECTURE.md), [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md)
- [TRACKING.md](TRACKING.md) — Linear parent and phase issues
- Existing Docker workspace: [../diffmagic-docker/README.md](../diffmagic-docker/README.md)
- Existing GitHub App/browser POC: [../../engineering/diffmagic-gitflow/README.md](../../engineering/diffmagic-gitflow/README.md)
- [Conversation workspace playbook](../../../playbooks/conversations.md)

## Status
**Audit** complete on `main` ([AUDIT.md](AUDIT.md), E-001). **Phase A1 (LIN-21) is owner-accepted** against review base `54175651691e33ecaeedb831a350b38d1443195e`; code HEAD `7d1a7de5edaf1d0e486d557fcb758a7fd8ebe14e`, evidence E-010, and final documentation snapshot `eca239034d6e2e79d1bccf14de1b60c977f1cba9`. A1 is not merged. **Phase A2 (LIN-22)** on branch `cursor/lin-22-phase-a2-public-repository-admission-and-credential-isolation` (from the accepted A1 tip). E-012 records executable validation and follow-on credential/proxy/hook hardening; **not owner-accepted**; independent A2 security review is next. **Private GitHub App auth** remains out of scope. Design: [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md). Tracking: [TRACKING.md](TRACKING.md). Current handoff: [NEXT_PROMPT](NEXT_PROMPT).
