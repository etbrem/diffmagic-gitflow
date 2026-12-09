# Diffmagic viewer authentication and session architecture

## Purpose

Produce an implementation-ready security and hosting specification for the Diffmagic GitHub Pages viewer's authentication/session model. The central issue is that a full reload loses the in-memory GitHub token. This workspace evaluates the browser-storage workaround and the longer-term Cloudflare Backend-for-Frontend (BFF).

## Current status

**Core architecture direction selected; implementation details and authorization remain pending.** The BFF remains PROPOSED, not approved or implemented.

- PR #22 is the open draft documentation PR for this workspace.
- PR #21 remains an open draft proposing tab-scoped `sessionStorage` persistence. It has not been merged or deployed.
- The live exchange Worker has now been inspected through the connected Cloudflare account. It is exchange-only, returns access and refresh token fields to browser JavaScript, and has no session store or API proxy.
- The deployed frontend API inventory is complete enough to define a concrete BFF contract. It includes workflow dispatch and repository-install write operations, contrary to the parent documentation's read-only description.
- User direction: use the existing `etbrem3.workers.dev` namespace (as with `vps1.etbrem3.workers.dev` and `omb.etbrem3.workers.dev`) as the viewer/BFF origin; no user-owned custom domain is required. The Worker will proxy static requests to GitHub Pages.
- User prefers persistent login across browser restarts, wants all existing write features retained initially, and prefers GitHub Pages as the static publishing origin. Exact session lifetimes and logout/staging decisions remain open.

## Leading direction

A same-origin Cloudflare BFF served from a dedicated `workers.dev` hostname that keeps GitHub access/refresh tokens server-side and gives the browser only an opaque, revocable Secure + HttpOnly session cookie. The Worker proxies static requests to GitHub Pages so Git pushes continue to publish the frontend. Durable Objects coordinate OAuth transaction consumption, session state, mutation idempotency and refresh-token rotation. AES-256-GCM protects token envelopes at rest. GitHub user authorization remains the repository-access boundary; do not substitute a broad installation token.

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

No code, Worker, Durable Object, DNS, custom-domain, Cloudflare Access, GitHub App registration or deployment changes are authorized by this research. No PR merge or production change is authorized. Preserve the existing working Pages viewer and exchange Worker until a separately approved migration is verified.
