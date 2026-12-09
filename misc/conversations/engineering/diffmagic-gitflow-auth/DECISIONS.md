# Decisions and open questions

Statuses: **VERIFIED FACT**, **PROPOSED**, **OPEN**. A proposal is not an accepted product decision.

## Verified facts

### F-001 — Reload defect is in-memory token loss

The deployed callback initializes the viewer with a JavaScript-held GitHub user access token. It does not persist the token or restore it on root-page load. Reload loses the token and triggers sign-in again.

### F-002 — Deployed exchange Worker is not a BFF

The live Worker source/configuration was inspected in Cloudflare on 2026-12-09. It exchanges an authorization code + PKCE verifier with GitHub and returns access/refresh token fields to the browser. It has no session, token storage, refresh endpoint, GitHub API proxy or DO. Details are in [EVIDENCE.md](EVIDENCE.md).

### F-003 — Worker Origin/CORS and Access are not authentication

Worker checks exact Origin equality for `https://etbrem.github.io`, but CORS is not a server authentication mechanism and can be bypassed by non-browser clients. The Cloudflare Access application scoped to the Worker hostname has a bypass-everyone policy. GitHub OAuth/PKCE is the actual human authorization path.

### F-004 — Worker currently returns refresh token to browser

The deployed Worker returns access_token, expires_in, refresh_token and refresh_token_expires_in. The current callback uses access_token and ignores the refresh fields, but the refresh token is still present in the browser-visible JSON response. A BFF must stop returning both tokens.

### F-005 — Cloudflare account has no custom domain/zone

Read-only inspection found zero active zones, no Worker custom domains and no custom-domain binding for this Worker. The account has a workers.dev subdomain. This does not rule out user-owned domains or zones in another account.

### F-006 — Deployed frontend has write operations

The live `gh-pages` modules perform Actions workflow dispatch and repository setup/install writes (Git refs, blobs, trees, commits, Contents PUT and pull-request creation). `viewer-setup.mjs` declares Actions/Contents/Pull requests/Workflows write plus Metadata read. This conflicts with the parent `GITHUB_PAGES.md` read-only description. Actual GitHub App registration permissions were not inspected. The exact API inventory is in [API_CONTRACT.md](API_CONTRACT.md).

### F-007 — GitHub user-token refresh rotates both tokens

GitHub documents eight-hour access tokens and six-month refresh tokens by default for expiring GitHub App user tokens. Refreshing returns a new pair and invalidates the old pair. A failure after provider rotation but before durable storage commit can require reauthorization. See [GitHub refresh docs](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/refreshing-user-access-tokens).

### F-008 — PR #21 is an unmerged tab-storage alternative

PR #21 is OPEN/DRAFT, base `gh-pages`, head `17e9ef422858745a139bdb7da388ed287ea24ef0` when checked. It stores the access token in sessionStorage, validates via `GET /user`, has eight reported local checks and no live OAuth/reload verification. It is not equivalent to HttpOnly and does not persist across normal tab closure. Leave it untouched.

### F-009 — GitHub authorization remains the access boundary

Use GitHub App user access tokens on behalf of the actual user. Effective repository access remains constrained by the intersection of the user's access and App permissions. Never replace it with a broad installation token for the viewer.

## Proposals

### P-001 — Same-origin Cloudflare BFF

**Status:** PROPOSED; user approval required.

Cloudflare holds GitHub tokens server-side, issues a random opaque HttpOnly cookie and exposes a narrow API contract. Durable Objects coordinate transaction consumption, sessions, idempotency and refresh rotation.

### P-002 — No browser-decryptable token relay

**Status:** PROPOSED.

Do not encrypt/re-encrypt a GitHub token only to decrypt it in browser JavaScript. Any browser-held private key or HMAC secret is extractable/invocable by same-origin code; plaintext token remains vulnerable to XSS. Salt is not replay protection.

### P-003 — AES-256-GCM token envelopes

**Status:** PROPOSED.

Use a high-entropy Worker-held key, fresh random 96-bit IV per encryption, AAD bound to session/user/token type, key versioning and fail-closed decryption. Never put encryption keys in browser code.

### P-004 — Baseline cookie + CSRF; defer DPoP

**Status:** PROPOSED.

Use Secure/HttpOnly/SameSite=Lax cookie, exact Origin checks, synchronizer CSRF, server-side idle/absolute expiry, revocation and DO-backed one-time state. DPoP-like proof adds complexity and does not stop active same-origin XSS; do not implement initially.

### P-005 — Durable Objects for atomic state

**Status:** PROPOSED.

Use separate transaction and session DO identities. Use transactional state changes for one-time callback consume and idempotency; serialize refresh. Do not copy VPS-1 Gate's in-memory nonce-cache limitation.

### P-006 — Fail closed after ambiguous refresh rotation

**Status:** PROPOSED.

If GitHub may have consumed the old refresh token but the new pair was not durably committed, mark reauth_required and require fresh authorization. Do not retry the old token.

### P-007 — `workers.dev` origin with GitHub Pages reverse-proxy

**Status:** USER-SELECTED DIRECTION; implementation details remain to verify.

Use a dedicated Worker hostname under the existing `etbrem3.workers.dev` namespace, following the existing `vps1.etbrem3.workers.dev` and `omb.etbrem3.workers.dev` pattern. The Worker itself is the browser-facing origin: it handles `/auth/*` and `/api/*`, and proxies all static-site requests to the existing GitHub Pages project URL. This makes the cookie first-party/same-origin without a user-owned custom domain or Cloudflare zone. Continue publishing static assets by pushing to GitHub Pages. This is a Worker-hosted reverse proxy/origin facade, not a custom-domain Cloudflare Route; verify path/base-URL rewriting, caching and redirects before cutover.

### P-008 — Preserve existing write features in the initial BFF

**Status:** USER-DECIDED.

Keep workflow dispatch and repository setup/install write features in the initial BFF migration. Implement them as typed allowlisted operations with CSRF, validation, idempotency and the same user's GitHub authorization. Future product work may make these capabilities optional and reduce requested permissions, but do not remove or redesign them as part of this migration.

### P-009 — Normal logout revokes only local BFF session

**Status:** PROPOSED.

Do not automatically delete the user's entire GitHub App authorization on ordinary sign-out. GitHub grant deletion revokes all tokens for the app/user and can affect other sessions. A separate explicit disconnect action may be added after product approval.

## User decisions recorded

1. **Hosting namespace:** Use a dedicated hostname under the existing `etbrem3.workers.dev` namespace, following the existing `vps1` and `omb` Worker-host pattern. No user-owned domain/zone is required for this architecture. Exact Worker script name is not yet selected or checked for collision.
2. **Browser restart:** Persistent login across browser restarts is the preferred behavior. The BFF should retain and rotate the refresh token server-side and issue a persistent HttpOnly cookie. Exact idle and absolute lifetimes remain open.
3. **Viewer features:** Preserve existing workflow dispatch and repository setup/install writes in the initial BFF. Making them optional and reducing permissions is future work.
4. **Static hosting:** Keep GitHub Pages as the static origin and have the browser-facing Worker proxy static requests. Git pushes remain the deployment mechanism.

## Remaining decisions and implementation gates

1. **Session lifetime:** Confirm idle and absolute maximum lifetime. Suggested starting point is 30-day idle timeout and 180-day absolute lifetime, capped by GitHub refresh-token expiry. This is a proposal, not yet approved.
2. **Logout:** Confirm ordinary logout revokes only the local BFF session; GitHub App disconnect remains a separate explicit action (recommended).
3. **Staging App:** Confirm whether a separate test GitHub App is acceptable if the current App callback configuration cannot support a safe staging callback.
4. **GitHub App permissions:** Inspect the actual registered permissions before implementation. Preserve current write capabilities; do not assume UI-declared permissions equal registered App permissions.
5. **Worker hostname and proxy details:** Choose/check the exact Worker script name and verify path/base-URL rewriting, static asset paths, redirects, cache policy and Pages deployment propagation.

## Explicitly not decided

- BFF implementation or production migration.
- Exact Worker script name and any deployment configuration.
- Durable Object namespace or encryption key creation.
- GitHub App callback/permission changes.
- PR #21 acceptance or merge.
- PR #22 merge.
