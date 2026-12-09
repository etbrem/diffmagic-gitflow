# Decisions and open questions

Statuses are deliberate: **ACCEPTED FACT** is a verified current-state observation; **PROPOSED** is a recommendation not yet approved; **OPEN** requires user/product or technical resolution.

## Accepted facts

### F-001 — Current reload problem is loss of in-memory token

**Status:** ACCEPTED FACT.

The deployed Pages callback passes the GitHub user token into browser JavaScript and initializes the viewer. The token is not persisted. A reload discards the token and the root page has no restoration path. The defect is missing session persistence, not a broken OAuth exchange.

### F-002 — Existing Worker is an OAuth exchange broker only

**Status:** ACCEPTED FACT.

The configured `EXCHANGE_URL` is `https://diffmagic-exchange-poc.etbrem3.workers.dev/exchange`. Existing docs and frontend show a fixed callback/code exchange and return of token data to the browser. It is not a GitHub API proxy or BFF. Inspect deployed Worker source before changing this boundary.

### F-003 — PR #21 is an unmerged browser-storage alternative

**Status:** ACCEPTED FACT (state observed 2026-12-09).

PR #21 is OPEN and DRAFT, base `gh-pages`, branch `fix/auth-session-persistence`. It proposes `sessionStorage` for the access token and expiry, with startup `GET /user` validation. It has local tests but no live OAuth/reload or visual review. It has not been merged or deployed.

### F-004 — GitHub OAuth identity and Cloudflare Access identity are separate

**Status:** ACCEPTED FACT.

GitHub App user authorization authenticates the human to GitHub and limits API access to the intersection of user and App permissions. Cloudflare Access is a separate upstream identity/access gate. Do not assume the T3 VPS Access configuration should be applied wholesale to the public Diffmagic viewer.

### F-005 — VPS-1 Gate HMAC is a server-to-server pattern

**Status:** ACCEPTED FACT.

The VPS Worker-to-Gate HMAC pattern is useful for authenticating trusted service requests, but its shared secret must never be embedded in public browser JavaScript. Current nonce storage is in-memory and is not durable across process restarts.

## Proposals

### P-001 — Prefer Worker-managed opaque sessions (BFF)

**Status:** PROPOSED; user approval required.

Keep GitHub tokens server-side and issue an opaque HttpOnly session cookie. Worker validates session and proxies a narrow allowlisted GitHub API surface. Durable Objects hold per-session state and serialize token refresh.

Rationale: solves reload persistence without exposing GitHub bearer tokens to browser JavaScript; enables server-side logout/revocation and consistent token rotation. Costs: custom domain/same-origin deployment, backend/API proxy implementation, Durable Object state, CSRF handling and more operational complexity.

### P-002 — Do not implement browser-decryptable token re-wrapping

**Status:** PROPOSED.

The browser's decryption private key cannot be kept secret if delivered in public JS. If Cloudflare retains the private key, browser cannot decrypt. Returning plaintext token to browser reintroduces the original XSS/token-theft exposure. Encryption envelopes and salt do not make a bearer token non-replayable after decryption.

### P-003 — Use AES-GCM for server-side token encryption at rest

**Status:** PROPOSED.

Use a high-entropy server-held key, fresh unique 96-bit IV per encryption, authenticated AAD and key version. Salt is not the AES-GCM nonce and is not replay protection.

### P-004 — Baseline cookie + CSRF before DPoP

**Status:** PROPOSED.

Start with Secure + HttpOnly + SameSite=Lax cookie, strict Origin checks, synchronizer CSRF token, short idle/absolute expiry, rotation and server-side revocation. Consider browser-generated DPoP-like request proof only if the threat model warrants the complexity.

### P-005 — Use Durable Objects for atomic state

**Status:** PROPOSED.

Use transactional strongly consistent storage for OAuth state consumption, session state, nonce replay tracking and serialized refresh-token rotation. Avoid the in-memory nonce-store limitation found in the VPS Gate.

### P-006 — Use a custom Cloudflare-managed hostname for same-origin BFF

**Status:** PROPOSED.

A custom domain is needed to route the browser frontend and BFF under the same site/origin. Prefer Worker route in front of Pages if preserving GH Pages is straightforward; otherwise evaluate Workers Static Assets. Do not assume `github.io` can be routed through the user's Cloudflare zone.

## Open decisions

1. Does the user own/control a domain and Cloudflare DNS zone suitable for the viewer?
2. Is persistent login across browser restarts required, or is reload/tab persistence enough?
3. Should sessions survive browser closure? This determines whether GitHub `offline_access` and refresh tokens are needed.
4. What idle timeout and absolute session lifetime are acceptable?
5. Should the app remain GitHub Pages-hosted behind a Worker route, or move static assets to Workers Static Assets?
6. What exact GitHub REST operations does the viewer require today? Confirm from source rather than assuming all listed routes are needed.
7. Should artifact ZIP bytes be streamed through the Worker, or should the Worker return a short-lived validated redirect capability?
8. Is the existing deployed Worker source available in a connected Cloudflare account, and what are its current bindings/routes/Access policies?
9. Is DPoP-like proof-of-possession justified after baseline cookie/CSRF controls?
10. How should refresh failure after GitHub rotates the token but before durable persistence be handled and tested?
11. Should GitHub App authorization revocation be invoked explicitly on logout, or should logout only revoke the local BFF session?
12. What custom hostname should be used, if any? Do not invent or configure one without confirmation.

## Not decided

- No BFF, Durable Object, API proxy, custom domain, Worker route, DNS, Access policy, or frontend-host migration has been approved.
- PR #21 has not been accepted as the permanent solution or merged.
- No additional Cloudflare Access login is required by the current design.
