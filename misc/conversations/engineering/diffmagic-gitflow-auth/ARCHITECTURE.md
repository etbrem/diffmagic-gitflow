# Authentication and session architecture

**Status:** BFF is the leading **PROPOSED** architecture. It has not been implemented or approved for deployment.

## 1. Problem statement

The current Pages viewer is a static frontend. GitHub OAuth code exchange occurs in a Cloudflare Worker because the GitHub App client secret cannot be exposed to browser JavaScript. The exchange Worker returns a GitHub user access token to the browser; the frontend then calls GitHub REST APIs directly.

The token is held only in JavaScript memory in the deployed design. A full page reload destroys that memory, so the viewer asks the user to sign in again. The immediate defect is therefore token/session persistence, not a failure of GitHub OAuth itself.

The key architecture choice is where to keep the GitHub credential:
- Browser-held token: simplest, but JavaScript-readable and vulnerable to token theft through same-origin XSS.
- Server-held token behind a BFF: more moving parts, but browser JavaScript never receives GitHub access/refresh tokens.
- Browser-held token plus browser-generated proof-of-possession key: raises the bar for offline token replay but does not stop same-origin XSS from invoking the key or stealing an accessible bearer token.

## 2. Assessment of the proposed public-key relay

The brainstorm considered:
1. Cloudflare owns a private key.
2. Browser encrypts the GitHub token to Cloudflare's public key, with a salt or temporary value.
3. Cloudflare decrypts and re-encrypts it to another public key.
4. Browser decrypts the second envelope and uses the token.
5. HMAC or another identifier prevents replay.

This does not provide the intended protection if the browser ultimately decrypts and uses the GitHub token:
- Any private key delivered to public Pages JavaScript is public in practice; users can inspect the bundle/runtime and extract it.
- If Cloudflare keeps the browser-decryption private key secret, the browser cannot decrypt the token.
- If the token is decrypted in the browser, JavaScript must have access to the plaintext token and a successful same-origin XSS can steal it.
- Encryption in transit is already provided by TLS. Re-wrapping a bearer token does not make it non-replayable once the browser possesses it.
- A salt is not a replay defense. Salts are commonly used in password-based key derivation; encryption needs correct key management and a unique nonce/IV. A timestamp or nonce only helps if the verifier stores and atomically rejects re-use.
- A static HMAC secret embedded in browser JavaScript is extractable and cannot authenticate a browser as a trusted service.

**Conclusion:** avoid a token relay whose final step returns the usable GitHub token to the browser. Keep the GitHub token in Cloudflare and issue the browser a separate opaque session capability.

## 3. Recommended BFF shape

```text
Browser (static viewer)
   │ same-origin HTTPS + opaque HttpOnly session cookie
   ▼
Cloudflare Worker (BFF)
   ├── OAuth login/callback and CSRF protection
   ├── session validation and narrow route allowlist
   ├── GitHub token refresh/rotation
   ├── encrypted token envelope / key versioning
   └── GitHub REST API client (Bearer token added server-side)
          │
          ▼
       api.github.com

Cloudflare Durable Object (per session or user)
   ├── session record + revocation/expiry
   ├── encrypted access/refresh token pair
   ├── one-time OAuth state/PKCE transaction
   ├── CSRF secret and optional replay nonce state
   └── serialized refresh-token rotation
```

The browser receives only:
- A random opaque session cookie (e.g. `__Host-dm_session`).
- A CSRF token for state-changing requests, delivered through a response body or a same-origin readable CSRF cookie.
- Normal viewer data from explicitly allowlisted endpoints.

The browser never receives GitHub access or refresh tokens, encryption keys or HMAC service secrets.

### Why an opaque cookie

The cookie is a random 256-bit session handle, not a JWT containing credentials. Cloudflare looks it up in server-side state. This supports immediate server-side revocation and avoids exposing token claims to the browser. The cookie is a bearer capability, so protect it with TLS, Secure, HttpOnly, SameSite, short expiry, CSRF controls and revocation.

Suggested attributes for a same-origin deployment:
- `__Host-dm_session=<random>`
- `Secure; HttpOnly; SameSite=Lax; Path=/`
- No `Domain` attribute.
- Idle timeout plus absolute session lifetime.
- Rotate the session handle after login and other privilege transitions.
- Clear cookie on logout with matching attributes and revoke server-side state.

HttpOnly prevents ordinary JavaScript from reading the cookie, but it does not stop XSS from issuing authenticated same-origin requests while the page is compromised. CSP, dependency minimization and safe rendering remain necessary.

## 4. OAuth login and callback

1. Browser navigates to same-origin `/auth/login`.
2. Worker creates cryptographically random OAuth `state` and PKCE verifier/challenge (S256).
3. Worker stores a short-lived, single-use OAuth transaction in Durable Object storage, bound to the browser's pre-auth transaction cookie and intended callback.
4. Worker redirects to GitHub App authorization with fixed client ID, fixed redirect URI, state and PKCE challenge.
5. GitHub redirects to same-origin `/auth/callback`.
6. Worker validates state, browser transaction binding, expiry and callback; atomically consumes the transaction before exchanging the code.
7. Worker exchanges the one-time code with GitHub using the server-side App client secret and PKCE verifier.
8. Worker validates the returned token response and calls GitHub `GET /user` server-side to bind the session to the authenticated GitHub user.
9. Worker stores the access/refresh token pair encrypted at rest in server-side session state.
10. Worker creates a new random session handle and sets the HttpOnly cookie; browser is redirected to the viewer.

The authorization code is one-time, but state must still be consumed exactly once. OAuth callback errors and exchange failures should produce safe UI messages without logging codes, verifiers or tokens.

## 5. Token encryption at rest

Use authenticated encryption such as AES-256-GCM with a key held only in Worker secrets or a managed key service. Do not implement custom cryptography.

- Generate a fresh cryptographically random 96-bit IV for every encryption under a given AES-GCM key.
- Store ciphertext, IV, authentication tag (or the combined WebCrypto output), algorithm and key version.
- Use Additional Authenticated Data (AAD) to bind ciphertext to immutable context such as session ID, GitHub user ID and token type.
- Rotate encryption keys with explicit key versions and a re-encryption/migration plan.
- Restrict plaintext token lifetime in Worker memory; never log token values or request/response bodies containing them.
- Keep access and refresh tokens server-side. Do not encrypt a token only to decrypt it in the browser.

A salt is not a substitute for a unique AES-GCM IV. Salts are relevant to key derivation (for example, deriving a key from a password); the BFF should use a randomly generated high-entropy encryption key rather than a user password.

## 6. GitHub API proxy surface

The Worker should expose narrow application operations, not an arbitrary URL proxy. The exact list must be derived from the current viewer code before implementation.

Likely operations:
- `GET /api/me` — authenticated GitHub identity and safe session metadata.
- `GET /api/repos/{owner}/{repo}` or a constrained repository selector.
- `GET /api/repos/{owner}/{repo}/actions/runs/{run_id}/artifacts` — list run-scoped artifacts.
- `GET /api/repos/{owner}/{repo}/actions/artifacts/{artifact_id}` — metadata.
- `GET /api/repos/{owner}/{repo}/actions/artifacts/{artifact_id}/zip` — obtain/download ZIP.
- `GET /api/repos/{owner}/{repo}/contents/{path}?ref={immutable_sha}` — source content at immutable commit.
- Any workflow dispatch or write action only if the viewer actually needs it and after separate permission/security review. Current GitHub App is intended read-only; preserve that.

The Worker must:
- Validate owner/repo, run/artifact IDs, paths, refs and query parameters.
- Restrict methods and GitHub API routes to an allowlist.
- Attach the GitHub bearer token only to `api.github.com`.
- Never forward Authorization headers to redirected artifact storage hosts.
- For ZIP download, request the GitHub artifact endpoint server-side and handle its 302. Either stream the response safely through the Worker or return a carefully validated short-lived redirect; assess response size, timeout, caching and CORS behavior.
- Never accept arbitrary upstream URLs from the browser.
- Return only the response fields needed by the viewer; apply no-store to sensitive/session responses.
- Enforce request/response size and time limits.

The existing direct-browser proof established that the Pages browser can follow the GitHub artifact redirect and read the final storage-host response. A BFF changes that trust boundary; it must be tested independently, particularly for streaming and large ZIP behavior.

## 7. CSRF, origin and cookie controls

Cookie authentication means browsers attach credentials automatically, so CSRF must be addressed:
- Use `SameSite=Lax` and a same-origin deployment.
- Validate `Origin` on every state-changing request; use a strict allowlist, not suffix matching.
- Require a synchronizer CSRF token or equivalent double-submit mechanism on POST/PUT/PATCH/DELETE.
- Reject unexpected content types and cross-site fetch metadata where appropriate.
- Keep OAuth state/PKCE validation separate from API CSRF validation.
- CORS should be same-origin only; do not reflect arbitrary origins or allow credentialed wildcard CORS.
- Avoid state-changing GET endpoints.
- Set restrictive CSP and use safe DOM rendering; HttpOnly is not an XSS cure.

## 8. Replay resistance and optional proof-of-possession

There are different threats:
1. **Duplicate request replay:** an attacker resubmits the exact signed request.
2. **Stolen session-cookie replay:** an attacker obtains a valid cookie and uses it from another client.
3. **XSS request abuse:** malicious same-origin JavaScript uses the live browser session.

A nonce/HMAC scheme can prevent duplicate signed requests only if the server validates the signature, timestamp, method, URI, body digest and atomically consumes the nonce. It does not stop replay of a stolen bearer cookie unless the cookie is also sender-constrained.

### Baseline recommendation

For the first BFF version, use:
- TLS, Secure + HttpOnly + SameSite cookie.
- Short idle and absolute expiries.
- Server-side session revocation and rotation.
- Strict Origin/CSRF validation.
- Single-use OAuth state with atomic consumption.
- Durable server-side state for refresh rotation and any request replay identifiers.

This is simpler and likely adequate for a read-only report viewer.

### Optional stronger binding

If a concrete threat model justifies it, generate a browser key pair using WebCrypto and register the public key at login. For selected sensitive requests, require a DPoP-like proof binding:
- HTTP method and canonical URI.
- Session identifier or access-token hash.
- Body hash for non-empty bodies.
- Issued-at time, unique `jti` and optionally a server nonce.
- Browser key thumbprint.

Durable Object atomically records/consumes each `jti` or nonce. Reject stale proofs, duplicate identifiers, mismatched method/URI/body and unknown keys.

A non-extractable WebCrypto private key can make offline key extraction harder, but same-origin XSS can still invoke it to sign malicious requests. It is not a substitute for CSP, CSRF controls or short sessions. Do not add this complexity without a specific threat model.

## 9. Durable Object state and refresh rotation

A Durable Object per session (or per GitHub user with separate sessions) can coordinate:
- OAuth transaction state and one-time consumption.
- Session handle lookup, user binding, expiry, last-used timestamp and revocation.
- Encrypted access/refresh token pair.
- Key version and token expiry.
- CSRF secret.
- Optional DPoP public-key thumbprint and bounded replay state.

Use Durable Object transactions/strong consistency for one-time state consumption and refresh serialization. Avoid a single global hot object if per-session or sharded objects meet the access pattern.

GitHub expiring user tokens use a short-lived access token (documented default: 8 hours) and a longer-lived refresh token (documented: 6 months when requested); refreshing rotates the pair and invalidates the previous refresh token. Only request `offline_access` if persistent login is an explicit product requirement.

Refresh sequence:
1. Lock/serialize refresh for the session.
2. Read and decrypt current pair.
3. Refresh at GitHub.
4. Persist the new access/refresh pair atomically before returning success.
5. On concurrent requests, other requests wait and use the newly persisted pair.
6. If GitHub rotates successfully but the Worker crashes before persistence, the old refresh token may already be invalid. Treat this as a recoverable reauthorization condition; do not assume the old token can be retried.

Need verify GitHub's current exact refresh response/error behavior and expiration semantics during implementation planning.

## 10. Logout, revocation and expiry

- Logout revokes the server-side session and clears the cookie.
- Session idle and absolute expiry are checked server-side on every request.
- Invalid/revoked GitHub authorization should invalidate the session and require reauthorization.
- Provide an explicit user-facing sign-out and a clear expiry/reconnect message.
- GitHub App authorization revocation at GitHub must be detected through failed API/refresh operations; decide whether to support an explicit revocation API call or rely on user revocation at GitHub.
- Do not rely on IP address or User-Agent binding as authentication factors; they are unstable and spoofable.

## 11. Hosting and same-origin options

Current frontend origin is `https://etbrem.github.io/diffmagic-gitflow/`; the Worker is on `workers.dev`. Those are different sites/origins, so an HttpOnly session cookie on the Worker hostname is not a same-origin cookie for Pages. Cross-site cookies require `SameSite=None; Secure` and are increasingly constrained by third-party-cookie policies.

Preferred options:

**Option A — Cloudflare Worker route in front of the existing Pages origin**
- Put a user-owned custom hostname/domain on Cloudflare.
- Route the hostname through a Worker.
- Worker serves/forwards static assets from the existing GitHub Pages origin and handles `/auth/*` and `/api/*` itself.
- Cookie is first-party and same-origin.
- Preserves GitHub Pages as the static content source, but requires careful origin routing, cache rules, path handling, error behavior and deployment coordination.

**Option B — Cloudflare Workers Static Assets**
- Deploy the static frontend as Worker static assets.
- Same Worker handles static assets, auth and API routes.
- Cleaner same-origin topology and fewer origin-proxy concerns.
- Changes the frontend hosting/deployment pipeline and reduces GitHub Pages' role.

The `github.io` domain itself is not under the user's Cloudflare zone and cannot simply be given a same-origin Worker route. A custom domain under a Cloudflare-managed zone is needed for Option A or B. Confirm domain ownership and DNS constraints before selecting.

## 12. Migration strategy (proposal)

1. Inspect current Worker source, secrets/bindings, Cloudflare Access settings and deployment pipeline.
2. Inventory actual frontend GitHub API calls and response shapes.
3. Add a new BFF hostname/custom domain and session storage in a non-production environment.
4. Implement login/callback/session endpoints and test OAuth state, cookie, CSRF, expiry and revocation.
5. Add only the required GitHub API proxy routes; validate ZIP streaming/redirects and immutable Contents reads.
6. Adapt frontend behind a feature flag/config boundary; do not send tokens to browser.
7. Run multi-account authorization tests, unauthorized repo tests, refresh rotation and failure-injection tests.
8. Canary with a test repository/user; keep the current Pages + exchange Worker path available for rollback until acceptance.
9. Migrate production hostname only after explicit approval and a tested rollback.

No steps above are authorized for execution by this document.
