# Evidence and references

Research snapshot: 2026-12-09. Re-check live source, GitHub documentation and Cloudflare behavior before implementation.

## A. Diffmagic GitHub repository

Repository: https://github.com/etbrem/diffmagic-gitflow

### Current configuration inspected

File: [proof/auth/auth-config.js](../diffmagic-gitflow/proof/auth/auth-config.js)

- GitHub App client ID is public frontend configuration.
- Redirect URI points to the GitHub Pages callback.
- Exchange URL points to the Cloudflare `workers.dev` Worker.
- The App client secret is not in the frontend config.

### Current callback inspected

File: [proof/auth/callback/index.html](../diffmagic-gitflow/proof/auth/callback/index.html)

- Reads OAuth `code`, `state` and error query parameters.
- Removes OAuth query parameters from browser history.
- Checks state against tab-scoped storage and consumes stored state/verifier.
- POSTs `{code, code_verifier}` to the exchange Worker.
- Receives token response, calls `GET https://api.github.com/user` and initializes the viewer with the access token.
- Does not persist the access token; token remains in JS memory through viewer initialization.

The callback and config were inspected on `main` during this research. The production Pages branch was separately reported/checked at `6f0be001e3c966eba7b13c5492b898370f4b6fed`. Re-inspect both refs before coding because Pages and `main` are distinct deployment/source lines.

### Existing parent documentation

- [GITHUB_PAGES.md](../diffmagic-gitflow/GITHUB_PAGES.md) records the exchange-only Worker and browser proof.
- [SECURITY.md](../diffmagic-gitflow/SECURITY.md) records current pipeline security constraints.
- [PROGRESS.md](../diffmagic-gitflow/PROGRESS.md) is canonical for parent project status.

### PR #21 inspected

https://github.com/etbrem/diffmagic-gitflow/pull/21

Observed:
- OPEN, DRAFT, base `gh-pages`, head `fix/auth-session-persistence`.
- Head SHA: `17e9ef422858745a139bdb7da388ed287ea24ef0`.
- Adds tab-scoped `sessionStorage` persistence, root bootstrap and GitHub `/user` validation.
- PR reports 8 local session tests and syntax checks passing.
- Live OAuth/reload test and visual browser review remain outstanding.
- Do not assume this PR's code is on `main` or deployed Pages.

## B. VPS-1 Gate in personal34/bots-backup

Repository: https://github.com/personal34/bots-backup

Relevant files:
- [Worker entry point](https://github.com/personal34/bots-backup/blob/main/vps/worker-vps1/src/index.js)
- [Worker HMAC implementation](https://github.com/personal34/bots-backup/blob/main/vps/worker-vps1/src/worker_hmac.js)
- [Access identity validation](https://github.com/personal34/bots-backup/blob/main/vps/worker-vps1/src/access_identity.js)
- [Python HMAC verifier](https://github.com/personal34/bots-backup/blob/main/shared/lib/appkit/gate/worker_hmac.py)
- [Gate session helper](https://github.com/personal34/bots-backup/blob/main/shared/lib/appkit/gate/session.py)
- [VPS Gate server](https://github.com/personal34/bots-backup/blob/main/vps/gate/run.py)
- [VPS operations documentation](https://github.com/personal34/bots-backup/blob/main/vps/README.md)

Architecture observed:
- Browser → Cloudflare Access → Worker → VPS Gate → T3 loopback.
- T3 MCP is loopback-only at `127.0.0.1:3773`; Gate upstream is loopback-only.
- Worker validates Cloudflare Access JWT (issuer, audience, expiry/not-before and signature/JWKS or Access proof).
- Worker strips user-supplied identity headers and attaches a verified identity assertion.
- Worker-to-Gate request HMAC binds HTTP method, path plus query, timestamp, random nonce and body SHA-256.
- Gate enforces a bounded time window (documented implementation: up to 60 seconds old and 30 seconds future skew), verifies HMAC and rejects reused nonces.
- Secrets are separated by purpose, including hop, HMAC, identity assertion and Gate session keys. Minimum secret length and fail-closed validation are used.
- The public-facing Worker-to-Gate hop is separate from the local Slack Socket Mode integration; Slack does not depend on Cloudflare Access.

Security lesson:
- This is a strong trusted service-to-service pattern. It is not a browser authentication pattern: a static HMAC secret in public JavaScript is not secret.
- The current Gate nonce cache is in-memory and bounded; it loses replay history on restart and therefore has a restart-related replay window. For a BFF, use Durable Object or another durable/transactional nonce store if request replay tracking is required.
- Cloudflare Access is not the same identity provider as GitHub OAuth. T3 uses Access to establish a trusted user/service identity at the edge; Diffmagic needs GitHub user authorization to preserve per-user repository permissions.

## C. OAuth and replay standards

### OAuth 2.0 Security Best Current Practice — RFC 9700

https://www.rfc-editor.org/rfc/rfc9700.html

Relevant guidance:
- Use Authorization Code flow with PKCE for public clients.
- Public-client refresh tokens must be sender-constrained or use refresh-token rotation/replay detection.
- Sender-constrained access tokens (e.g. DPoP) reduce value of stolen bearer tokens when correctly enforced.
- Use the current BCP as the baseline rather than inventing custom token encryption/replay schemes.

### Demonstrating Proof of Possession (DPoP) — RFC 9449

https://www.rfc-editor.org/rfc/rfc9449.html

A DPoP proof binds a request to a client-held asymmetric key and includes method, URI, issued-at time, unique `jti`, optional server nonce and (for access-token-bound proofs) token hash. The server must validate proof signature/claims and detect replay. A proof key in browser WebCrypto can reduce offline key extraction, but same-origin XSS can still invoke the key.

## D. GitHub App user-token lifecycle

Official docs:
- [Generating a user access token](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app)
- [About authentication with a GitHub App](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/about-authentication-with-a-github-app)

Research findings at snapshot:
- GitHub App user access tokens are short-lived (8 hours by default).
- When expiring tokens are enabled and `offline_access` is requested, refresh tokens last six months.
- Refreshing rotates the refresh token and invalidates the previous token pair.
- User token permissions/resources are constrained by the intersection of App permissions and the user's own access.
- Current viewer is documented as using Actions: read, Contents: read and required Metadata: read; it should not use an installation token as a substitute for human authorization.

Refresh-token rotation introduces a crash window: GitHub may invalidate the old refresh token before the new pair is durably stored. Serialize refresh and design explicit reauthorization recovery.

## E. Cloudflare platform references

- [Durable Objects storage](https://developers.cloudflare.com/durable-objects/api/storage-api/) — storage and transactional consistency.
- [Durable Objects concepts](https://developers.cloudflare.com/durable-objects/concepts/what-are-durable-objects/) — single-instance coordination model.
- [Worker custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) — custom domains route hostnames to Workers and require a Cloudflare-managed zone.
- [Worker routes](https://developers.cloudflare.com/workers/configuration/routing/routes/) — route Worker traffic for a hostname/path when fronting an existing origin.
- [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) — option to deploy static frontend assets alongside Worker code.
- [HttpOnly cookie guidance](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie) — HttpOnly prevents JS cookie reads but does not prevent XSS from issuing same-origin requests.

Cloudflare architecture options:
1. Custom domain + Worker route that fronts existing GitHub Pages assets and handles auth/API paths.
2. Move static assets to Workers Static Assets and have the same Worker handle auth/API paths.

The `github.io` hostname is not in a user-controlled Cloudflare zone, so it cannot itself be routed through the user's Worker. A custom hostname is required for a first-party cookie design.

## F. Cryptographic design notes

- Use a vetted authenticated-encryption primitive (AES-256-GCM) for tokens at rest.
- Generate a unique 96-bit IV for each encryption under a given key.
- Store key version and bind ciphertext with AAD (e.g. session ID, user ID, token type).
- Use a random high-entropy server-held key, not a password-derived key.
- Salt is a KDF concept; it is not a substitute for the AES-GCM IV and does not prevent replay.
- HMAC only authenticates a message when its key is secret and protected. It cannot protect a static browser app if the shared key is shipped to the browser.
- Replay prevention requires freshness and state: timestamp plus unique request ID/nonce, with atomic server-side consume/reject. Encryption alone does not stop replay.

## G. Research limitations

- This workspace records architecture research and source inspection, not a security audit or penetration test.
- The deployed exchange Worker source and live Cloudflare configuration were not inspected in this phase. Existing frontend config and parent documentation were inspected.
- The Durable Object consistency and custom-domain details should be revalidated against current Cloudflare docs and the selected plan/runtime before implementation.
- The exact GitHub API endpoints used by the current viewer need a source-level inventory before building an allowlist.
- Browser third-party-cookie behavior varies; avoid relying on cross-site cookies from Pages to `workers.dev`.
