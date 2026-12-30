# BFF security and acceptance test plan

**Status:** staging acceptance gate; NOT RUN. PR #23 adds Node syntax checks and automated tests for crypto/cookies, fixed Pages path mapping and GitHub route/body allowlists. Live OAuth, refresh, Durable Object, browser, private-artifact and end-to-end proxy tests still require isolated staging.

## 1. OAuth and callback

| ID | Test | Expected result |
|---|---|---|
| O-01 | Start login | 256-bit state, PKCE S256 verifier/challenge and short-lived transaction are created; redirect uses fixed client ID/callback. |
| O-02 | Missing state | Callback rejected; no token exchange. |
| O-03 | State mismatch | Callback rejected; transaction remains unusable; no token exchange. |
| O-04 | Wrong browser-binding cookie | Callback rejected; no token exchange. |
| O-05 | Expired transaction | Callback rejected; expired transaction cannot be consumed. |
| O-06 | Replay identical callback | First valid consume succeeds; second is rejected by atomic DO state. |
| O-07 | Concurrent duplicate callback | Exactly one callback obtains the verifier and exchanges the code. |
| O-08 | Reuse GitHub authorization code | GitHub rejects it; no session is created. |
| O-09 | PKCE verifier mismatch | GitHub exchange fails; no session/cookie. |
| O-10 | OAuth provider denial | Safe error page; transaction consumed/expired; no credentials in URL/logs. |
| O-11 | Exchange timeout/5xx | No token returned to browser; transaction not reusable; fresh login required. |
| O-12 | Callback query cleanup | Successful callback ends at clean viewer URL; no code/state/referrer leakage. |
| O-13 | Concurrent login in two tabs | Both transactions work when bound to the same valid browser-binding cookie; one does not overwrite the other's state. |

## 2. Cookie, CSRF and Origin

| ID | Test | Expected result |
|---|---|---|
| C-01 | Inspect session Set-Cookie | `__Host-` prefix, Secure, HttpOnly, SameSite=Lax, Path=/, no Domain, persistent Max-Age bounded by the configured absolute lifetime. |
| C-02 | Inspect clearing cookie | Same name/path/security attributes; Max-Age=0. |
| C-03 | Session cookie fixation | Login rotates to a fresh unpredictable handle; pre-login handle cannot become authenticated. |
| C-04 | Session cookie entropy | 32 random bytes; no sequential IDs, JWT claims or GitHub token material. |
| C-05 | Cross-origin POST | Rejected before GitHub mutation. |
| C-06 | Missing Origin on unsafe method | Rejected. |
| C-07 | Wrong Origin with valid CSRF | Rejected. |
| C-08 | Correct Origin but missing CSRF | Rejected. |
| C-09 | Incorrect/replayed CSRF token | Rejected. |
| C-10 | Cross-origin Fetch Metadata | Login/API fetches reject cross-site and same-site cross-origin requests; login allows same-origin navigation or direct address-bar navigation. |
| C-11 | Credentialed CORS from arbitrary origin | No CORS allow-origin/credentials response; no origin reflection. |
| C-12 | GET endpoint with mutation payload | No state change; GET/HEAD remain side-effect free. |
| C-13 | Wrong content type / oversized JSON | 415/413; no upstream request. |
| C-14 | Same-origin XSS threat review | Document that HttpOnly does not prevent XSS request execution; CSP and safe rendering remain required. |

## 3. Session lifetime, persistence and revocation

| ID | Test | Expected result |
|---|---|---|
| S-01 | Reload active session | Viewer restores from cookie and `GET /api/session`; no OAuth redirect. |
| S-02 | Open second tab | Same active session is usable; CSRF bootstrapping works in both tabs. |
| S-03 | Browser restart | Persistent cookie restores the same active BFF session after a normal browser restart, provided idle/absolute expiry and GitHub refresh-token validity have not elapsed. |
| S-04 | Idle expiry | Server rejects and deletes session after exactly 30 days without authenticated API/session activity; Durable Object alarm performs cleanup. Static assets do not extend idle expiry. |
| S-05 | Absolute expiry | Server rejects and deletes session at exactly 180 days from creation even if recently active or refreshed; GitHub refresh-token expiry may shorten this deadline. |
| S-06 | Expired cookie but active record | No authentication; require fresh login. |
| S-07 | Server record revoked | Cookie no longer authenticates. |
| S-08 | Logout | Session marked revoked, tokens removed, cookie cleared; repeat logout is idempotent. |
| S-09 | Lost logout response | Next request is still rejected because server record is revoked. |
| S-10 | GitHub App authorization revoked externally | GitHub failure causes local session invalidation and reauthorization prompt. |
| S-11 | Local logout | Revokes only the local BFF session and clears the cookie; does not delete the user's GitHub App grant or installation. App disconnect is separate and explicitly confirmed. |
| S-12 | Refresh does not extend absolute expiry | Absolute deadline remains anchored to session creation after token rotation. |
| S-13 | Cookie Max-Age | Persistent Max-Age is bounded by the effective absolute expiry (180 days or earlier provider refresh expiry). |
| S-14 | Idle alarm rescheduling | Authenticated API activity moves the idle cleanup alarm; no activity leaves the alarm at the idle deadline. |
| S-15 | Expired record cleanup | At idle/absolute expiry, encrypted access/refresh token envelopes are deleted from the session Durable Object. |

## 4. Token encryption and key management

| ID | Test | Expected result |
|---|---|---|
| K-01 | Inspect browser storage/network | No access token, refresh token, AES key or shared HMAC secret in JS storage, page state, URL or API response. |
| K-02 | Inspect DO record | Tokens stored only as AES-GCM envelopes; no plaintext token. |
| K-03 | IV generation | Fresh 96-bit random IV for every encryption under a key. |
| K-04 | AAD session binding | Moving ciphertext to another session/user/token type fails authentication. |
| K-05 | Ciphertext tampering | GCM authentication fails closed; session requires reauthorization. |
| K-06 | Key version rotation | Old key decrypts old record; re-encryption uses new key/fresh IV; old key retained until migration/expiry completes. |
| K-07 | Missing/incorrect key | No plaintext fallback; affected session invalidated. |
| K-08 | Secret/log scan | No tokens, client secret, encryption key, PKCE verifier, CSRF key or signed URL in logs/errors/traces. |

## 5. GitHub authorization and API contract

| ID | Test | Expected result |
|---|---|---|
| G-01 | Authorized private repository | User-token requests succeed only for repositories the user and App can access. |
| G-02 | Unauthorized private repository | 403/404; no repository/artifact metadata leakage. |
| G-03 | App not installed on repository | Access denied; no installation token fallback. |
| G-04 | Token permissions reduced | Corresponding write/read operation fails safely; BFF does not elevate permissions. |
| G-05 | Arbitrary upstream URL | Rejected; no SSRF/open proxy. |
| G-06 | Arbitrary GitHub path/method | Rejected unless an explicit route exists in API_CONTRACT.md. |
| G-07 | Contents read at full SHA | Correct bytes for immutable commit; no branch fallback. |
| G-08 | Contents path traversal/encoded slash | Rejected before GitHub request. |
| G-09 | Contents directory response | Directory arrays handled; 1,000-entry cap and existing inventory checks retained. |
| G-10 | Repository pagination | Pages/affiliation/per_page constrained; current UI's five-page cap retained or explicitly revised. |
| G-11 | Rate limit | 403/429 and safe Retry-After/rate-limit metadata reach UI. |
| G-12 | Write endpoint with read-only token | GitHub denies; BFF does not use installation token to bypass. |
| G-13 | Mutation without explicit confirmation | No upstream write. |
| G-14 | Same idempotency key and body | No duplicate upstream mutation; return stored/pending result. |
| G-15 | Same idempotency key, different body | 409; no upstream mutation. |
| G-16 | Ambiguous workflow dispatch POST | Mark pending/uncertain; correlate existing request_id; do not auto-dispatch twice. |
| G-17 | Ambiguous Contents/ref/PR write | Read current state before any retry. |

## 6. Artifact ZIP redirect and validation

| ID | Test | Expected result |
|---|---|---|
| A-01 | Valid artifact | BFF requests metadata and ZIP as the authenticated user. |
| A-02 | GitHub 302 | BFF validates HTTPS Location and approved storage host; does not expose Location. |
| A-03 | Redirect to unapproved host | Rejected; no request to attacker-controlled host. |
| A-04 | Authorization forwarding | GitHub bearer token is absent from storage-host request. |
| A-05 | Redirect chain | Only explicitly validated redirect behavior allowed; no blind redirect following. |
| A-06 | Expired redirect URL | Return a safe error; obtain a new GitHub redirect on a fresh request. |
| A-07 | Expired/deleted artifact | Preserve 410/404; no stale signed URL reuse. |
| A-08 | Large ZIP | Stream with backpressure; enforce 50 MiB compressed cap and cancellation. |
| A-09 | Storage response failure | Sanitized 502/503; no signed URL or token in error. |
| A-10 | ZIP parser regression | Existing duplicate-name, path traversal, malformed UTF-8, size, entry-count, checksum and schema checks still pass. |
| A-11 | Cache behavior | Authenticated ZIP and source responses are not cached by Worker/browser/shared cache. |

## 7. Refresh rotation and crash windows

| ID | Test | Expected result |
|---|---|---|
| R-01 | Concurrent requests near expiry | One refresh call only; all requests use committed new token. |
| R-02 | Refresh succeeds | Both new tokens and expiry values committed atomically before success is returned. |
| R-03 | Invalid/expired refresh token | Session transitions to reauth_required. |
| R-04 | Network fails before provider request | Safe retry only when it is proven no request was sent. |
| R-05 | Provider consumes refresh, response lost | Mark refresh-in-doubt; do not retry old token; require reauthorization. |
| R-06 | Provider responds, DO write fails | Old pair is not retried; recover as reauth_required. |
| R-07 | Worker/DO restart during refresh | Persisted refreshing state is detected; stale/ambiguous operation fails closed. |
| R-08 | Refresh response malformed | Do not overwrite existing state with partial token pair; require reauthorization if consumption is ambiguous. |
| R-09 | Refresh token expires at six months | Reauthorize; no assumption of indefinite sessions. |

## 8. Durable Object, outage and migration

| ID | Test | Expected result |
|---|---|---|
| D-01 | DO unavailable on session lookup | 503/fail closed; never fall back to browser token or direct GitHub. |
| D-02 | DO unavailable on callback consume | No code exchange and no session. |
| D-03 | Concurrent consume | Storage transaction permits exactly one winner. |
| D-04 | Durable idempotency after restart | Duplicate write remains blocked after isolate/Worker restart. |
| D-05 | Expiry cleanup delayed | Expired session is still rejected on request; alarms clean up at the idle/absolute deadline, and request-time checks remain authoritative. |
| M-01 | Existing Pages viewer during staging | Continues to sign in and load artifacts unchanged. |
| M-02 | BFF failure during canary | Existing Pages/exchange path remains available. |
| M-03 | Cutover rollback | Route/origin can return to Pages; no dependence on new DO/session state. |
| M-04 | Old hostname after rollback | User can reauthenticate; custom-host cookie is not assumed to apply to github.io. |
| M-05 | No production change before approval | DNS, Access, GitHub App and Worker config remain unchanged until explicit approval. |

## 8A. `workers.dev` static-origin proxy

| ID | Test | Expected result |
|---|---|---|
| P-01 | Request viewer root on Worker hostname | Worker serves the current GitHub Pages project content without redirecting the browser to `github.io`. |
| P-02 | Relative and absolute asset URLs | CSS, JS, images, fonts and module imports load from the Worker origin; no mixed-origin dependency is introduced. |
| P-03 | Pages project path mapping | Root and nested routes map to the fixed `/diffmagic-gitflow/` Pages upstream path without path traversal or arbitrary upstream selection. |
| P-04 | Pages redirect response | Redirects are validated/rewritten as needed; browser remains on the Worker origin for viewer navigation. |
| P-05 | Cookie isolation | Session and OAuth cookies are never forwarded to GitHub Pages; Pages Set-Cookie headers are not exposed to the browser. |
| P-06 | Cache separation | Static assets may use bounded caching; HTML revalidates; `/auth/*`, `/api/*`, callback and personalized responses are `no-store`. |
| P-07 | No open proxy | Caller-controlled host, scheme or upstream URL cannot change the fixed Pages origin. |
| P-08 | Git push publication | After a Pages deployment completes, the Worker serves the newly published static version without a separate asset upload/deploy. |
| P-09 | Error/404 behavior | Pages 404 and Worker errors do not leak upstream internals or unexpectedly send users to the old `github.io` origin. |
| P-10 | Host-only cookie | Cookie is scoped to the selected `workers.dev` hostname with no Domain attribute; no third-party cookie is needed. |

## 9. Acceptance gates

Do not request production cutover until:
- all OAuth, cookie, CSRF, encryption and session tests pass;
- unauthorized repository access is denied under at least two independent GitHub users;
- artifact redirect and ZIP streaming pass with real private artifacts;
- immutable Contents reads match trusted bytes at exact SHAs;
- every current write feature is either supported and tested or explicitly removed;
- refresh concurrency and ambiguous crash recovery are demonstrated;
- no credential appears in browser storage, network payloads, logs or traces;
- rollback is rehearsed without disabling the existing Pages viewer.


## 10. Automated checks present in PR #23

- Node syntax checks cover Worker modules and browser BFF bootstrap modules.
- Node tests cover AES-GCM round-trip/AAD/tamper rejection, 256-bit opaque token shape, SHA-256, cookie attributes/clearing, JSON no-store headers, Pages root/nested path mapping, path traversal/encoded separator rejection, GitHub route allowlisting, query constraints, immutable-SHA Contents reads and operation-specific write-body validation.
- GitHub Actions workflow: `.github/workflows/cloudflare-bff-check.yml`.
- Verify the latest workflow run is for the current PR #23 head; an earlier run passed before later route/session hardening commits.
- These tests do not replace Cloudflare runtime tests for Durable Object alarms, concurrency, OAuth token refresh, stream cancellation or Pages origin behavior.
