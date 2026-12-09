# Progress

**Status as of 2026-12-09:** Investigation and architecture brainstorming completed; BFF is the leading proposal. No BFF implementation or Cloudflare configuration changes have been made.

## Current repository and production state

- Repository: `etbrem/diffmagic-gitflow`; default branch `main`.
- Pages URL: https://etbrem.github.io/diffmagic-gitflow/
- Reported deployed `gh-pages` head: `6f0be001e3c966eba7b13c5492b898370f4b6fed`; this was checked during the investigation and matched the supplied production state.
- Existing App configuration in `misc/conversations/engineering/diffmagic-gitflow/proof/auth/auth-config.js`:
  - GitHub App client ID: `Iv23liffgOVpWvJfex2o` (public identifier, not a secret).
  - Callback: `https://etbrem.github.io/diffmagic-gitflow/auth/callback`.
  - Exchange endpoint: `https://diffmagic-exchange-poc.etbrem3.workers.dev/exchange`.
- Existing deployed flow: GitHub App web authorization with state and PKCE S256; callback posts one-time code and verifier to the exchange Worker; Worker uses its server-side App client secret to exchange with GitHub; browser receives the user access token and calls GitHub APIs directly.
- The current deployed callback uses the token in memory and does not persist it. Root entry page does not restore a session. Reload therefore loses the token and restarts sign-in.
- Existing GitHub token behavior documented in the parent workspace: 8-hour access token; expiring tokens enabled. The browser design does not request `offline_access` and does not persist refresh tokens.

## Browser persistence PR (alternative, not selected)

[PR #21](https://github.com/etbrem/diffmagic-gitflow/pull/21) — “Persist GitHub sign-in across page reloads”:
- State: OPEN, DRAFT, mergeable; base `gh-pages`; head branch `fix/auth-session-persistence`.
- Head SHA observed: `17e9ef422858745a139bdb7da388ed287ea24ef0`.
- Proposes storing the access token and expiry in tab-scoped `sessionStorage`, validating with `GET /user` on startup, preserving sessions on transient network errors and clearing invalid/expired sessions.
- Reported local validation: 8 session tests plus JavaScript syntax checks pass.
- Live OAuth/reload browser testing and visual review remain outstanding according to the PR.
- This is not equivalent to an HttpOnly cookie: same-origin JavaScript and XSS can read the token. It also keeps the direct-browser-to-GitHub API architecture.
- Do not merge, close or deploy PR #21 without explicit direction. Evaluate it as a lower-complexity interim option only.

## Leading architecture proposal

A Worker-managed BFF should keep GitHub access and refresh tokens server-side and give the browser only an opaque, revocable, Secure + HttpOnly session cookie. Durable Objects are the leading per-session coordination/storage primitive. See [ARCHITECTURE.md](ARCHITECTURE.md).

## VPS-1 Gate patterns reviewed

The `personal34/bots-backup` VPS-1 Gate implementation provides useful service-to-service patterns:
- Cloudflare Access JWT verification at the Worker boundary.
- Separate hop HMAC and identity assertion secrets.
- HMAC request signatures bind method, path/query, timestamp, nonce and body digest.
- Gate enforces a narrow timestamp window and nonce uniqueness, failing closed.
- Worker strips caller-supplied identity headers and attaches a verified assertion.
- Loopback-only Gate/T3 upstream and purpose-separated secrets.

Important caveat: the current Gate nonce store is in-memory and bounded; replay history is lost on process restart. Do not copy this weakness into a durable browser session protocol. Full references and limitations are in [EVIDENCE.md](EVIDENCE.md).

## Constraints and safety gates

- No implementation, configuration, OAuth registration or deployment work was authorized in the brainstorming phase.
- No merge/deploy is authorized by this documentation task.
- Keep GitHub App access read-only: Actions: read, Contents: read and required Metadata: read.
- Never put a shared HMAC secret, private decryption key or GitHub token in public Pages JavaScript.
- Do not confuse Cloudflare Access identity with the human's GitHub OAuth identity.
- The existing Worker is an exchange-only broker, not yet a BFF/API proxy. Inspect its deployed source and configuration before proposing a migration.
- Keep the browser's access to artifact ZIPs and source files authorized as the actual GitHub user. Do not replace the user token with a broad installation token that bypasses their permissions.

## Next actions

1. Inspect the deployed exchange Worker's actual source, bindings, secrets, routes and current Cloudflare Access policy. Do not expose secret values.
2. Confirm whether the user controls a Cloudflare-managed domain suitable for a same-origin custom hostname; do not assume one.
3. Inventory all GitHub REST operations used by the current viewer and the exact redirect/download behavior for Actions artifacts.
4. Produce a concrete BFF protocol specification: OAuth transaction, session cookie, CSRF, Durable Object state, AES-GCM envelope, refresh rotation, logout/revocation and failure recovery.
5. Compare a Worker route in front of the existing Pages origin with migrating static assets to Workers Static Assets.
6. Evaluate PR #21 as an optional interim fix separately from the BFF decision.
7. Define security tests and staged migration/rollback before requesting implementation approval.

## Explicitly not authorized

Do not implement the Worker, Durable Object, cookie/session protocol, GitHub API proxy, custom-domain routing, DNS, Cloudflare Access changes or frontend migration. Do not merge PR #21 or deploy. Ask for explicit approval before any of these actions.
