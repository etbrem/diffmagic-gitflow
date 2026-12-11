# Authentication and session architecture

**Status:** implementation-ready BFF proposal; NOT APPROVED and NOT IMPLEMENTED. Findings are based on the deployed `gh-pages` frontend and the live Cloudflare Worker configuration inspected on 2026-12-09.

## 1. Decision summary

The preferred target is a same-origin Cloudflare Backend-for-Frontend (BFF):

- GitHub App user authorization remains the human identity and repository-access boundary.
- Cloudflare owns OAuth callback processing, GitHub access/refresh tokens, token refresh, encrypted token storage and a narrow GitHub API façade.
- The browser receives only a random opaque `Secure; HttpOnly; SameSite=Lax` session cookie and ordinary viewer data.
- A Durable Object (DO) per OAuth transaction and per session coordinates single-use callback consumption, session revocation, idempotency and refresh-token rotation.
- The BFF exposes typed/allowlisted operations, not an arbitrary URL proxy.
- Artifact ZIPs are fetched and streamed by the BFF; signed storage URLs and GitHub credentials never reach browser JavaScript.
- A dedicated `workers.dev` hostname under the existing `etbrem3` namespace can be the same-origin first-party cookie origin. User selected this direction. The Worker will proxy static requests to the existing GitHub Pages project so publishing remains Git-push based; no custom domain or zone is required.

This is the leading recommendation, not a decision to implement. No Worker, DO, DNS, route, Access policy, GitHub App setting or frontend has been changed.

## 2. Current production architecture and defect

The production Pages site is `<existing Pages project URL>`, served from `gh-pages` (PR #21 records base SHA `6f0be001e3c966eba7b13c5492b898370f4b6fed`).

Current flow:

1. Static Pages JavaScript creates random OAuth `state` and PKCE verifier/challenge (S256), storing state/verifier in `sessionStorage`.
2. GitHub redirects to `/auth/callback`.
3. The callback validates state in the browser, removes the pending state/verifier, then POSTs `{code, code_verifier}` to the exchange Worker.
4. The Worker exchanges the code at GitHub using its server-side GitHub App client secret.
5. The Worker returns access token, expiry and refresh-token fields to the browser.
6. The callback calls GitHub `GET /user` and initializes the viewer with the access token.
7. The deployed viewer makes GitHub REST calls directly from the browser.

The deployed callback does not persist the GitHub access token. Reload destroys its JavaScript state, so another authorization is required. The current Worker also returns the refresh token to browser JavaScript even though the callback does not use it.

The current `viewer-github.mjs` uses `fetch(..., redirect: 'follow')` and attaches the GitHub bearer token to GitHub API requests. The artifact ZIP endpoint redirects to temporary object storage; the browser follows that redirect. This is an established current behavior, not a BFF implementation.

### Important source/documentation mismatch

The live `gh-pages` viewer includes **write operations**:

- workflow dispatch;
- repository branch/ref creation;
- Git Data API blob/tree/commit creation for empty-repository bootstrap;
- Contents API file writes;
- pull-request creation.

The deployed `viewer-setup.mjs` checks for Actions: write, Contents: write, Pull requests: write, Workflows: write and Metadata: read. This conflicts with the parent `GITHUB_PAGES.md` description of a read-only viewer. The exact GitHub App registration permissions were not inspected and must not be inferred from the frontend checks.

The BFF must either support these existing write features through explicit allowlisted operations, or the product owner must explicitly decide to remove/split them before implementation. Do not silently downgrade the contract to read-only.

See [API_CONTRACT.md](API_CONTRACT.md) for the complete source-derived inventory.

## 3. Target topology

```text
Browser: https://<worker-name>.etbrem3.workers.dev/
  |  same-origin HTTPS; opaque HttpOnly cookie
  |  CSRF header for unsafe methods
  v
Cloudflare Worker: Diffmagic BFF + static-origin proxy
  |-- /auth/login, /auth/callback
  |-- /api/session, /api/logout
  |-- typed GitHub API operations
  |-- token refresh and encryption/decryption
  |-- artifact redirect validation and streaming
  |
  +---- Durable Object: OAuth transaction
  |       one-time state/PKCE consumption
  |
  +---- Durable Object: session
  |       identity, expiry, revocation
  |       encrypted token envelope
  |       refresh lock/state machine
  |       mutation idempotency
  |
  +---- GitHub API and OAuth token endpoint
          api.github.com
          github.com/login/oauth/access_token

  Static fallback for non-API/auth paths:
    Worker -> <existing Pages project URL> (GitHub Pages)
```

The `workers.dev` hostname is the browser's sole origin for both static content and BFF requests. The Worker must map the viewer's path to the Pages project path, preserve query strings where appropriate, avoid forwarding cookies or authorization headers to Pages, and apply explicit cache rules (never cache `/auth/*`, `/api/*` or personalized responses). Static asset path/base-URL rewriting and redirect behavior must be verified in staging. The hostname is provisional until a non-conflicting Worker script name is selected.

No GitHub access token, refresh token, AES key, private key or shared HMAC secret is returned to the browser. Cloudflare Access is not a substitute for GitHub authorization and should not be added as a second human login without a separate product requirement.

## 4. OAuth transaction protocol

### Login

1. Browser navigates to same-origin `GET /auth/login`.
2. Worker creates:
   - 256-bit cryptographically random `state`;
   - PKCE verifier (43–128 URL-safe characters) and S256 challenge;
   - short-lived browser-binding cookie `__Host-dm_oauth_bind` if one does not already exist.
3. Worker creates a transaction DO identified by a one-way hash of state. It stores state hash, encrypted verifier, browser-binding-cookie hash, fixed callback URI, creation time and expiry (suggested 10 minutes).
4. Worker redirects to the fixed GitHub App authorization URL with fixed client ID/redirect URI, state and PKCE S256 challenge. The current App's expiring-token response already includes a refresh token. Whether the BFF retains and uses it is the persistence choice. Request `offline_access` only if needed to force expiring tokens for an App that is otherwise configured to issue non-expiring tokens.
5. The browser-binding cookie is `Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=600`, with no Domain attribute. Reuse its value for concurrent tabs while valid so starting a second tab does not invalidate the first tab's transaction.

The transaction is server-side. Browser JavaScript does not own the verifier or callback validation.

### Callback

1. GitHub navigates to the fixed same-origin `GET /auth/callback?code=…&state=…`.
2. Worker validates the exact Host/path, state syntax, browser-binding cookie and transaction expiry.
3. Transaction DO atomically checks the state/binding/status and consumes the transaction exactly once. Consumption happens **before** the upstream code exchange. A failed or ambiguous exchange requires a fresh login; the same callback is never retried.
4. Worker exchanges the code with GitHub using the fixed client ID, server-side client secret, PKCE verifier and fixed redirect URI.
5. Worker validates token response and expiry fields, then calls GitHub `GET /user` itself. It binds the new session to the immutable GitHub numeric user ID and login returned by GitHub, not to browser-supplied identity.
6. Worker creates a new random 256-bit session handle, derives a session DO identity from its hash, stores the encrypted token pair and session metadata, and sends the session cookie.
7. Worker clears the OAuth-binding cookie and redirects with 303 to a clean viewer URL. No code, state, verifier or token is placed in the redirect URL.

The callback is a top-level navigation from GitHub; do not require an `Origin` header on this GET. Validate state, PKCE and the browser-binding cookie instead. Set `Cache-Control: no-store` and `Referrer-Policy: no-referrer`; do not log query strings or callback request bodies.

### Atomic one-time consumption

A callback replay, duplicate browser tab or concurrent callback must have exactly one successful transaction consume. The DO transaction should use a storage transaction to transition `pending -> consumed` and persist that transition before returning the verifier. Missing, expired, already-consumed, wrong-binding or wrong-state transactions fail closed. The authorization code is also one-time at GitHub; PKCE and server-side state are independent controls.

## 5. Session cookie and CSRF protocol

### Session cookie

Use a random opaque 32-byte session handle, base64url encoded:

`__Host-dm_session=<opaque>`

Attributes:

- `Secure`
- `HttpOnly`
- `SameSite=Lax`
- `Path=/`
- no `Domain`
- `Max-Age` only if persistent browser-restart login is selected.

The cookie is a bearer capability, not a JWT and contains no user/token claims. The Worker hashes it to derive the DO ID; do not store the raw cookie value in durable storage. Rotate the handle on successful login and privilege transitions. Server-side revocation and expiry are authoritative. Return the same cookie name/path/security attributes when clearing it.

### CSRF

- All application endpoints are same-origin. Do not enable cross-origin credentialed CORS.
- For every unsafe method (POST/PUT/PATCH/DELETE), require exact `Origin` equality with the configured application origin; reject missing or unexpected Origin.
- Require a synchronizer token in `X-CSRF-Token`. Obtain it from same-origin `GET /api/session`; derive it from the session handle with a server-only HMAC key or store it encrypted server-side. Never put the HMAC key in frontend code.
- Check `Sec-Fetch-Site` when supplied; reject `cross-site` for unsafe methods.
- Require JSON for JSON mutation endpoints; reject unexpected content types and oversized bodies.
- GET/HEAD endpoints must be side-effect free.
- Do not rely on SameSite alone or on CORS as the only CSRF control.

A same-origin XSS can still issue requests with the live cookie and obtain a CSRF token. HttpOnly prevents token/cookie reads; it does not neutralize XSS. Retain restrictive CSP, pinned/minimal dependencies, safe DOM text rendering and no third-party script dependencies.

## 6. Durable Object state model

Use two logical DO classes (or equivalent distinct namespaces):

### OAuth transaction DO

Key: SHA-256 of the random OAuth state (or another high-entropy transaction identifier).

Record:
- schema/version;
- state hash;
- encrypted PKCE verifier;
- browser-binding-cookie hash;
- fixed redirect URI and expected callback path;
- created/expiry timestamps;
- status: pending or consumed.

The DO atomically consumes the transaction. Expired transactions are deleted or rejected. Do not put the verifier in a URL, logs or browser storage.

### Session DO

Key: SHA-256 of the random session cookie handle.

Record:
- schema/version and session generation;
- status: active, refreshing, reauth_required or revoked;
- GitHub numeric user ID and login;
- encrypted access-token envelope and expiry;
- encrypted refresh-token envelope and expiry, only when persistent login is enabled;
- created, last-used, idle-expiry and absolute-expiry timestamps;
- CSRF derivation/version metadata;
- mutation idempotency records (key, canonical request hash, state/result, expiry);
- refresh operation ID and state when refresh is in progress.

DO storage is private to the Worker binding. Keep records small; store no report ZIPs or source files. Enforce idle and absolute expiry on every request and revoke/delete expired sessions. DO alarms can clean up stale records, but correctness must not depend on cleanup running.

Use DO storage transactions for state transitions and idempotency. An in-memory promise queue alone is not durable coordination and must not be the only replay/refresh control.

## 7. AES-GCM token encryption at rest

Use WebCrypto AES-256-GCM with a random high-entropy 256-bit key stored only as a Worker secret or through a managed key service. Do not implement custom cryptography.

Envelope (conceptual):
- version and algorithm identifier (`A256GCM`);
- key ID/version;
- fresh random 96-bit IV;
- ciphertext including the GCM authentication tag.

For every encryption, generate a new IV. Never reuse an IV with the same key. Bind ciphertext with Additional Authenticated Data (AAD), for example a canonical encoding of application name, session hash, GitHub user ID, token type (access/refresh), schema version and key ID. AAD prevents ciphertext from being moved between sessions, users or token types.

Store the access and refresh tokens as separate envelopes. Encrypt the PKCE verifier while the short-lived transaction exists. Never log plaintext or ciphertext envelopes in ordinary request logs. Keep plaintext token lifetime in Worker memory as short as practical.

Key rotation:
1. Add a new key version without removing the old key.
2. On read, decrypt with the recorded key ID.
3. Re-encrypt with a fresh IV under the new key and atomically update the envelope.
4. Migrate remaining active records or let them expire.
5. Remove an old key only after no live record depends on it.
6. If a key is lost or authentication fails, invalidate the affected session and require reauthorization; never bypass GCM authentication.

A salt is not an AES-GCM IV and does not prevent replay. No password-derived key is needed.

## 8. Refresh-token rotation and crash recovery

GitHub App user access tokens expire after eight hours by default; refresh tokens expire after six months. A successful refresh returns a new access/refresh pair and invalidates the previous pair. When expiring user tokens are enabled for the GitHub App, GitHub issues refresh tokens without requiring `offline_access`. If the App is configured for non-expiring tokens, `offline_access` can force an expiring pair. Retain/use the refresh token only when persistent login is selected; otherwise discard it server-side after the initial exchange. See [GitHub refresh-token documentation](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/refreshing-user-access-tokens).

Per-session refresh state machine:

1. Before expiry (with a small safety margin), a request asks the session DO to refresh.
2. DO atomically transitions active -> refreshing with an operation ID and persisted start time. Only one refresh attempt may be in flight for a session.
3. Worker decrypts the current refresh token and calls GitHub's fixed token endpoint.
4. On a valid success response, Worker encrypts both new tokens with fresh IVs and atomically commits both envelopes, expiry values and active status.
5. Concurrent requests wait for the same refresh result or return a retryable response; they must not submit the old refresh token again.
6. If GitHub clearly returns `bad_refresh_token` or the refresh token is expired/revoked, mark reauth_required.
7. If the request times out, the Worker crashes, or persistence fails after GitHub may have consumed the old refresh token, the outcome is ambiguous. Persist/retain a refresh-in-doubt state and fail closed to reauthorization. **Do not retry the old refresh token.**

There is no atomic transaction spanning GitHub and DO storage. The crash window cannot be eliminated by a DO transaction. The safe recovery is reauthorization, not speculative retry. Test failures before request send, after provider acceptance, before storage commit and after commit.

## 9. Session lifetime, logout and revocation

### Session expiry

Check both idle and absolute expiry server-side on every request. Touch last-used only for authenticated activity, with throttling to avoid a write on every static asset. Cookie expiry is a client convenience; server expiry is authoritative.

Persistent login across browser restarts is the selected direction. The BFF must retain and rotate the GitHub refresh token and issue a persistent cookie with a bounded Max-Age. Exact idle and absolute values remain open; a suggested starting point is 30-day idle and 180-day absolute lifetime, capped by the provider refresh-token expiry. Do not silently select six-month sessions merely because GitHub refresh tokens last six months.

### Logout

Normal `POST /api/logout`:
1. Validate Origin and CSRF.
2. Mark the session revoked atomically.
3. Delete encrypted token envelopes and idempotency data according to retention policy.
4. Clear the cookie with matching attributes.
5. Return success even if the browser subsequently loses the response; repeated logout is idempotent.

Local logout should not automatically revoke the user's entire GitHub App authorization. GitHub's `DELETE /applications/{client_id}/grant` deletes the grant and all tokens for that app/user, which may affect other sessions or integrations. If desired, offer a separate, explicitly confirmed “Disconnect GitHub App” action. GitHub documents token and grant revocation at [REST API: OAuth authorizations](https://docs.github.com/en/rest/apps/oauth-applications).

If GitHub returns 401 or the user revokes the App authorization, invalidate the session and require login. A 403/404 for a repository must not be interpreted as global token revocation.

### Session recovery

- Reload: restore via cookie and `GET /api/session`; no OAuth redirect if session is active.
- New tab: same cookie is sent, so the session is shared.
- Browser restart: persistent login is the selected direction; restore the session from the persistent cookie and server-side refresh-token state, subject to idle/absolute expiry.
- Expired/revoked: clear cookie and show a sign-in prompt.
- DO unavailable: fail closed; do not fall back to a browser token or unauthenticated GitHub API.
- Logout response lost: subsequent request sees revoked/expired session and clears the cookie.

## 10. DPoP-style proof-of-possession assessment

**Recommendation: do not implement DPoP-like proof in the first BFF version.**

It is not required to protect the GitHub token because the token never leaves Cloudflare. The browser's cookie is protected by HttpOnly, Secure, SameSite, strict Origin validation, synchronizer CSRF, TLS, expiry and server-side revocation.

DPoP-style proof could reduce off-device replay if an attacker somehow obtains the opaque cookie but not the browser private key. It adds key registration, signing, canonical URI/method/body binding, nonce issuance, clock skew, durable `jti` replay storage and recovery complexity. A non-extractable WebCrypto key still can be invoked by same-origin XSS; it does not stop an active XSS from issuing requests.

Use durable idempotency for mutation semantics and one-time DO consumption for OAuth callbacks; these address concrete duplicate-operation/replay problems. Revisit DPoP only if a threat model demonstrates that stolen-cookie replay is a material residual risk or the application becomes higher impact.

## 11. Hosting decision — `workers.dev` BFF with GitHub Pages static origin

**User-selected direction:** use a dedicated Worker hostname under the existing `etbrem3.workers.dev` namespace, following the existing `vps1.etbrem3.workers.dev` and `omb.etbrem3.workers.dev` pattern. The candidate script name `diffmagic-gitflow` was checked against the connected Cloudflare account and is currently unused; the account's workers.dev subdomain is `etbrem3`, giving candidate origin `https://diffmagic-gitflow.etbrem3.workers.dev`. It is not deployed or reserved; recheck immediately before deployment. No user-owned domain, Cloudflare zone, DNS record or custom-domain route is required.

The Worker hostname is the browser's single origin. The Worker handles /auth/login, /auth/callback, /api/session, /api/logout and the typed /api/github/* façade; it explicitly proxies the static bootstrap module /auth/bootstrap.mjs and rejects other unrecognized /auth/* paths. All remaining safe static requests are reverse-proxied to the fixed Pages project origin <existing Pages project URL>. This makes the session cookie first-party to the Worker hostname while preserving GitHub Pages as the static publishing target. The user continues updating the app by pushing to Git; Pages deployment remains unchanged.

This is not a Cloudflare custom-domain Route in front of a proxied DNS record. It is a `workers.dev` Worker serving as an origin facade/reverse proxy. The Pages project URL is the static upstream. The proxy must:

- map `/` and viewer paths to the Pages project path correctly;
- preserve required query strings and safe request semantics;
- avoid forwarding browser cookies, BFF authorization or CSRF headers to Pages;
- avoid forwarding Pages-origin cookies to the browser;
- prevent open-proxy behavior by fixing the upstream host/path;
- rewrite or otherwise correctly handle absolute asset links, canonical URLs and redirects if the current app assumes the `github.io/diffmagic-gitflow/` base path;
- apply explicit cache policy: static immutable assets may be cached; HTML should have bounded/revalidation behavior; `/auth/*`, `/api/*`, callback responses and personalized content must be `no-store`;
- never cache or expose session-specific responses;
- ensure static 404/redirect responses cannot redirect users back to the `github.io` origin in a way that breaks same-origin operation.

A browser request to https://<worker-name>.etbrem3.workers.dev/ and its /api/* calls are same-origin. The cookie is host-only, Secure, HttpOnly, SameSite=Lax, Path=/, with no Domain attribute and a persistent Max-Age. This does not depend on third-party cookies.

### Finalized session and logout policy

- Idle expiry: 30 days from the last authenticated /api/* or /api/session activity. Static asset requests do not extend idle lifetime.
- Absolute expiry: 180 days from session creation. Neither activity nor refresh extends it.
- Effective absolute expiry: the earlier of the 180-day limit and GitHub refresh-token expiry.
- The persistent __Host-dm_session cookie Max-Age is bounded by effective absolute expiry. Server-side checks are authoritative; Durable Object alarms clean up at idle/absolute expiry.
- Normal logout revokes only the local BFF session, deletes its encrypted token envelopes and clears the cookie. It does not revoke the GitHub App grant or remove the installation. A future App disconnect is a separate explicit action.

### Why not Workers Static Assets now?

Workers Static Assets remains a technically viable alternative, but it would move the static publishing path away from the existing Pages workflow. User explicitly prefers keeping GitHub Pages so normal Git pushes continue to publish the app. Revisit Static Assets only if the Pages reverse-proxy proves operationally problematic.

### Implementation status and remaining verification

- The implementation is in draft PR #23 on branch feat/cloudflare-bff-session-proxy; no Worker has been deployed. Check that the chosen Worker script name is not already in use under etbrem3.workers.dev before staging.
- Verify OAuth callback URI uses the new Worker origin, not the old `github.io` callback.
- Confirm the GitHub App callback URL can be updated safely or use an approved staging App.
- The code maps / and nested assets to the fixed Pages project path, uses relative frontend bootstrap/style paths, rejects traversal, strips cookies/authorization/CSRF to Pages, drops Pages Set-Cookie, rewrites same-project redirects and uses bounded cache/timeouts. Verify all frontend relative/absolute URLs, asset paths, service-worker scope (if any), redirects, downloads and error pages through the proxy in staging.
- Verify GitHub Pages deployment continues on pushes and the Worker fetches the current published content without needing a separate static build/deploy.
- Test origin isolation and cache headers, especially that no auth/API response is cached. Same-origin Fetch Metadata is checked for login/API calls; unsafe requests additionally require exact Origin and CSRF.

## 12. Staged migration and rollback

1. **Preserve the baseline.** Keep the existing production Pages viewer, gh-pages content and exchange Worker untouched. PR #23 is an isolated draft implementation branch against gh-pages.
2. **Review implementation and CI.** Run the latest PR #23 syntax/security tests; inspect every API route against current viewer calls; verify the Worker code and Wrangler configuration. The first CI run passed on an earlier head; later hardening must be validated on the latest head.
3. **Resolve staging authorization.** Before live OAuth, obtain approval to use a separate staging GitHub App (recommended) or another safe callback strategy. Do not change the production App callback/permissions. Verify the actual registered App permissions.
4. **Prepare isolated staging only after approval.** Use a separate Worker script/DO namespace, staging secrets and a staging workers.dev hostname. No user-owned zone/custom domain is required. Check the proposed script name for collision.
5. **Staging browser acceptance.** Test login, callback replay, browser restart, two tabs, 30-day idle expiry, 180-day absolute expiry, refresh rotation, local logout, unauthorized repositories, all existing write features, artifact ZIP streaming and source rendering.
6. **Proxy acceptance.** Test root and nested asset mapping, relative/absolute URL assumptions, redirect rewriting, Pages 404/error behavior, cookie isolation, cache headers, request timeouts and Git-push publication propagation.
7. **Refresh/failure testing.** Test concurrent refresh, invalid refresh token, crash after provider rotation, DO outage, idle/absolute alarms and ambiguous mutation outcomes. Confirm reauthorization behavior.
8. **Canary without replacing Pages.** Keep existing github.io viewer and exchange Worker operational. Test the new Worker hostname with a test user/repository.
9. **Explicit cutover approval.** Only after tests and UX acceptance, update the approved callback/hostname configuration and direct users to the new Worker origin. Static assets continue to publish through GitHub Pages.
10. **Rollback.** Keep gh-pages and the old exchange Worker intact. Disable or bypass the new BFF Worker path and direct users back to the existing Pages/exchange flow. Revoke new BFF sessions and preserve sanitized diagnostics. Do not delete the old Worker or Pages assets until the rollback window is accepted.

The user has authorized code implementation only. Staging provisioning, production settings and cutover still require separate approval.

## 13. Final decisions and remaining gates

### Finalized

1. Worker-hosted origin under the existing etbrem3.workers.dev namespace; no custom domain/zone.
2. GitHub Pages remains the static origin; Worker reverse-proxies it so Git pushes remain the publishing workflow.
3. Preserve current read and write features, including workflow dispatch and repository setup/install.
4. Persistent login across browser restarts with a host-only HttpOnly cookie.
5. 30-day idle expiry and 180-day absolute expiry, capped by GitHub refresh-token expiry.
6. Normal logout revokes only the local BFF session; App disconnect is separate.

### Remaining gates

1. Check availability of the candidate Worker script name diffmagic-gitflow under etbrem3.workers.dev.
2. Approve a staging GitHub App/callback strategy before live OAuth; no staging App has been created or changed.
3. Inspect actual registered GitHub App permissions.
4. Run the latest PR #23 CI and full staging acceptance.
5. Reconcile parent GITHUB_PAGES.md and SECURITY.md read-only claims with the current write-capable viewer.
6. Obtain separate approval before merge, deployment or production cutover.

## 14. Implementation status — PR #23

Draft PR #23 (feat/cloudflare-bff-session-proxy) contains:

- Worker OAuth login/callback with state, PKCE S256 and one-use Durable Object transaction.
- AES-256-GCM encrypted token envelopes with fresh 96-bit IV and session/user/token-type AAD.
- Persistent __Host-dm_session cookie; server-side 30-day idle and 180-day absolute checks; Durable Object alarms for cleanup.
- Serialized GitHub refresh-token rotation with fail-closed handling of ambiguous provider/storage outcomes.
- Local-session-only logout; no GitHub App grant revocation.
- Typed GitHub API allowlist, same-origin Fetch Metadata/Origin validation, CSRF and durable idempotency for writes.
- Server-side artifact ZIP redirect validation and bounded streaming.
- Fixed GitHub Pages project reverse proxy with root/nested mapping, path validation, redirect rewriting, cookie/credential isolation, bounded caching and upstream timeouts.
- Browser bootstrap that restores the session through /api/session; GitHub tokens are not exposed to browser JavaScript.
- Wrangler template, setup documentation, Node syntax/security/route/path tests and GitHub Actions workflow.

PR #23 is not deployed. The candidate Worker hostname and actual Pages/App settings remain unconfigured. CI must be checked against the latest PR head; live OAuth, Durable Object runtime and end-to-end proxy tests remain staging gates.
