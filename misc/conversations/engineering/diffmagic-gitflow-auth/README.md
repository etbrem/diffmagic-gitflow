# Diffmagic viewer authentication and session architecture

## Purpose

Produce an implementation-ready security and hosting specification for the Diffmagic GitHub Pages viewer's authentication/session model. The central issue is that a full reload loses the in-memory GitHub token. This workspace evaluates the browser-storage workaround and the longer-term Cloudflare Backend-for-Frontend (BFF).

## Current status

**Implementation authorized and underway.** Draft implementation PR #23 now contains the Worker BFF, Durable Object session/OAuth state, typed GitHub API façade, GitHub Pages reverse proxy and browser bootstrap. It is not deployed; staging and production cutover remain unauthorized.

- PR #22 is the open draft documentation PR for this workspace; it records the decisions and test gates.
- PR #23 is the open draft implementation PR against `gh-pages`; review its latest CI before staging.
- PR #21 remains an open draft proposing tab-scoped `sessionStorage` persistence. It has not been merged or deployed.
- The live exchange Worker has now been inspected through the connected Cloudflare account. It is exchange-only, returns access and refresh token fields to browser JavaScript, and has no session store or API proxy.
- The deployed frontend API inventory is complete enough to define a concrete BFF contract. It includes workflow dispatch and repository-install write operations, contrary to the parent documentation's read-only description.
- User direction: use the existing `etbrem3.workers.dev` namespace (as with `vps1.etbrem3.workers.dev` and `omb.etbrem3.workers.dev`) as the viewer/BFF origin; no user-owned custom domain is required. The Worker will proxy static requests to GitHub Pages.
- User authorized implementation. Finalized session policy: 30-day idle timeout, 180-day absolute lifetime, capped by GitHub refresh-token expiry. The persistent `__Host-dm_session` cookie is Secure/HttpOnly/SameSite=Lax and host-only.
- Normal logout revokes only the local BFF session; GitHub App authorization remains connected. A future App disconnect is a separate explicit action.
- Preserve all current write features. GitHub Pages remains the static publishing origin behind the Worker.

## Leading direction

A same-origin Cloudflare BFF served from a dedicated `workers.dev` hostname. The implementation keeps GitHub access/refresh tokens server-side in AES-256-GCM envelopes, gives the browser only an opaque persistent HttpOnly cookie, and uses Durable Objects for one-time OAuth state, session expiry/revocation, refresh coordination and mutation idempotency. A fixed-path Worker reverse proxy serves GitHub Pages static assets, preserving Git-push publishing. GitHub user authorization remains the repository-access boundary; do not substitute a broad installation token.

## Read first

1. [PROGRESS.md](PROGRESS.md) — current state and gates.
2. [INDEX.md](INDEX.md) — task-specific reading paths.
3. [ARCHITECTURE.md](ARCHITECTURE.md) — implementation-ready proposed protocol, hosting and rollback.
4. [API_CONTRACT.md](API_CONTRACT.md) — exact source-derived frontend GitHub API inventory and proposed BFF contract.
5. [SECURITY_TESTS.md](SECURITY_TESTS.md) — security and acceptance test matrix.
6. [DECISIONS.md](DECISIONS.md) — facts, proposals and unresolved user choices.
7. [EVIDENCE.md](EVIDENCE.md) — deployed Worker/frontend evidence and external references.
8. [NEXT_PROMPT](NEXT_PROMPT) — current session handoff.

Related canonical material:
- [Main Diffmagic Gitflow workspace](../diffmagic-gitflow/README.md)
- [Existing Pages architecture](../diffmagic-gitflow/GITHUB_PAGES.md)
- [Existing security model](../diffmagic-gitflow/SECURITY.md)
- [Conversation workspace playbook](../../../playbooks/conversations.md)

## Scope and restrictions

This workspace owns authentication/session architecture only. It does not change the Diffmagic execution pipeline, report schema or artifact producer.

Code implementation is authorized in PR #23. Deployment, Durable Object provisioning, secrets, GitHub App callback/permission changes, DNS, Cloudflare Access changes, PR merge and production cutover are not authorized. Preserve the existing working Pages viewer and exchange Worker until staging acceptance and a separate cutover approval.
