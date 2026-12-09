# Diffmagic viewer authentication and session architecture

## Purpose

Investigate and design a secure authentication/session model for the static Diffmagic GitHub Pages viewer, with particular focus on the reload sign-in problem, token custody, replay resistance and whether Cloudflare should evolve from a one-purpose OAuth exchange Worker into a backend-for-frontend (BFF).

This is a distinct security/architecture workstream alongside the main [Diffmagic Gitflow workspace](../diffmagic-gitflow/README.md). It does not change the Diffmagic execution pipeline or the report-viewer data contract.

## Current problem

The deployed Pages app authenticates with a GitHub App user authorization flow. The callback exchanges the one-time OAuth code through a Cloudflare Worker, receives a GitHub user access token and gives that token to browser JavaScript. The current deployed design keeps the token in memory only. Reloading the page destroys that in-memory token, so the user must sign in again.

A draft PR, [#21 — Persist GitHub sign-in across page reloads](https://github.com/etbrem/diffmagic-gitflow/pull/21), proposes tab-scoped `sessionStorage` persistence. It is open, draft and unmerged. It is an alternative short-term browser-only fix, not the selected long-term architecture. See [PROGRESS.md](PROGRESS.md).

## Architectural direction under investigation

The recommended direction is a Cloudflare **Backend-for-Frontend (BFF)**:

- The browser receives an opaque, revocable session cookie, not a GitHub access or refresh token.
- Cloudflare owns the GitHub OAuth callback, token exchange, token refresh, encrypted token storage and narrow GitHub API proxy.
- GitHub access and refresh tokens remain server-side.
- The browser uses same-origin, allowlisted application endpoints; the Worker attaches the GitHub bearer token only on its own requests to GitHub.
- Durable Objects provide strongly consistent per-session state, atomic one-time OAuth-state consumption, replay tracking and serialized refresh-token rotation.
- A custom domain routed through Cloudflare is likely required for a reliable same-origin `HttpOnly` cookie while preserving a static frontend.

This is a recommendation for further design, not an accepted implementation decision. No code, Cloudflare configuration, OAuth App settings or deployment changes have been made for this architecture.

## Scope

- Reconstruct the current Pages OAuth and token lifecycle.
- Review the previous browser-storage PR without merging it.
- Compare browser persistence, Worker-managed sessions and sender-constrained request proofs.
- Reuse relevant security patterns from `personal34/bots-backup` VPS-1 Gate.
- Specify cookie, CSRF, OAuth state, encryption, refresh rotation, replay and revocation behavior.
- Determine the GitHub API surface needed by the viewer, including artifact ZIP downloads and redirects.
- Evaluate Cloudflare custom-domain routing in front of GitHub Pages versus Workers Static Assets.
- Define threat model, failure modes, migration path and verification criteria.

## Out of scope

- Implementing the BFF or Durable Object.
- Changing the deployed OAuth Worker or GitHub App registration.
- Creating DNS records, Worker routes, custom domains or Cloudflare Access policies.
- Merging PR #21 or deploying any frontend/Worker changes.
- Reworking the report schema, Diffmagic pipeline, reusable workflows or artifact producer.
- Introducing Cloudflare Access as a second human login without a specific requirement.

## Workspace navigation

- [INDEX.md](INDEX.md) — task-specific context loading.
- [PROGRESS.md](PROGRESS.md) — current status, constraints and next steps.
- [ARCHITECTURE.md](ARCHITECTURE.md) — proposed BFF and alternatives.
- [DECISIONS.md](DECISIONS.md) — accepted facts, proposals and open decisions.
- [EVIDENCE.md](EVIDENCE.md) — repository, VPS Gate and standards research.
- [NEXT_PROMPT](NEXT_PROMPT) — bootstrap prompt for the next session.

Related canonical material:
- [Main Gitflow workspace](../diffmagic-gitflow/README.md)
- [Existing Pages architecture](../diffmagic-gitflow/GITHUB_PAGES.md)
- [Existing security model](../diffmagic-gitflow/SECURITY.md)
- [Conversation workspace playbook](../../../playbooks/conversations.md)

## Status vocabulary

Use **VERIFIED** for directly inspected or reproduced facts, **REPORTED** for claims not independently reproduced, **PROPOSED** for candidate designs, **OPEN** for unresolved choices and **NOT IMPLEMENTED** for designs without code/deployment. Do not treat a proposal as an accepted decision.
