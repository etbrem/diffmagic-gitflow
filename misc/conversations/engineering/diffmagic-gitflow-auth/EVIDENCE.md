# Evidence and references

**Research snapshot:** 2026-12-09. Secret values intentionally excluded. Evidence distinguishes live control-plane/source inspection from older reported browser tests.

## A. Repository, branches and pull requests

Repository: [etbrem/diffmagic-gitflow](https://github.com/etbrem/diffmagic-gitflow)

- Production Pages URL: https://etbrem.github.io/diffmagic-gitflow/
- PR #21 records base `gh-pages` SHA `6f0be001e3c966eba7b13c5492b898370f4b6fed`.
- PR #21 was OPEN/DRAFT/unmerged when checked; branch `fix/auth-session-persistence`, head `17e9ef422858745a139bdb7da388ed287ea24ef0`.
- PR #22 was OPEN/DRAFT/unmerged when checked; branch `docs/auth-session-architecture`, head at start of this documentation update `5bc499864ff948be3c2b429f41a73ac077a2379d`.
- PR #22 contains this workspace. Updates are documentation-only; no code or configuration changes are part of this investigation.

## B. Deployed Cloudflare exchange Worker — live inspection

**Status: VERIFIED by read-only Cloudflare account inspection on 2026-12-09.**

Worker:
- Name: `diffmagic-exchange-poc`.
- Host: `diffmagic-exchange-poc.etbrem3.workers.dev`.
- Deployment metadata: module Worker, deployed from Wrangler, compatibility date `2025-01-01`, no static assets, no custom route listed.
- Workers subdomain: `etbrem3`.
- Current Worker deployment is a Wrangler deployment. The Worker source was downloaded from Cloudflare's script API; the returned module contained the bundled `src/index.js` implementation.
- No Durable Object binding, session store or GitHub API proxy was present.

### Non-secret bindings

The settings expose binding names/types only:
- `ALLOWED_ORIGIN`: plain text.
- `CLIENT_ID`: secret binding; value not retrieved.
- `CLIENT_SECRET`: secret binding; value not retrieved.
- `REDIRECT_URI`: plain text.

The configured allowed origin is `https://etbrem.github.io`; the fixed callback URI is under `/diffmagic-gitflow/auth/callback`. No secret values are included.

### Source behavior observed

- Allows only `POST` and `OPTIONS`, after exact Origin equality check.
- Accepts paths `/` and `/exchange`; rejects other paths.
- CORS permits `POST, OPTIONS`, `Content-Type`, max-age 600, and sets `Vary: Origin`.
- Requires JSON; rejects body text longer than 2,048 characters; requires exactly `code` and `code_verifier`.
- Code format regex: 8–128 alphanumeric/underscore/hyphen characters.
- PKCE verifier format regex: 43–128 URL-safe verifier characters.
- Exchanges with fixed `https://github.com/login/oauth/access_token`, fixed client ID/secret bindings and fixed redirect URI binding.
- Successful JSON includes `access_token`, `expires_in`, `refresh_token`, `refresh_token_expires_in`; response includes `Cache-Control: no-store`.
- It does not accept/validate state, persist the verifier, consume OAuth transactions, establish a session, refresh tokens, proxy GitHub REST or apply a server-side rate limit.
- CORS Origin check is not authentication. A non-browser client can send an Origin header; security of the exchange still relies on one-time GitHub code and PKCE verifier. The configured Origin is a scheme/host origin, not a path restriction, so it permits browser code served from any path on `etbrem.github.io`.

### Cloudflare Access and logging metadata

- An Access self-hosted application is scoped to the Worker hostname and its policy decision is `bypass` with `everyone` included. This is not an Access login gate.
- Worker settings: `logpush=false`, no tail consumers, observability settings unset/null.
- Deployed source contains no explicit `console.*` logging.
- This does not prove platform-level diagnostic records are impossible; it records only inspected Worker settings and source.

### Domain and routing availability

- Connected Cloudflare account returned zero active zones.
- Worker domains list returned empty.
- Worker script metadata had no custom routes.
- No custom domain is currently configured for the exchange Worker.
- A workers.dev subdomain exists, but it is not a first-party same-origin host for GitHub Pages.

No Cloudflare settings were changed.

## C. Deployed GitHub Pages frontend — source inspection

**Status: VERIFIED by reading current files on `gh-pages`.**

Files inspected:
- `index.html`
- `auth/index.html`
- `auth/auth-config.js`
- `auth/callback/index.html`
- `viewer.js`
- `viewer-github.mjs`
- `viewer-run.mjs`
- `viewer-artifact.mjs`
- `viewer-install-apply.mjs`
- `viewer-install-inventory.mjs`
- `viewer-setup.mjs`
- `viewer-revision.mjs`
- `viewer-load-flow.mjs`
- `viewer-config.mjs`

Findings:
1. `auth/index.html` generates state and PKCE S256 values in browser `sessionStorage`.
2. `auth/callback/index.html` reads/consumes state and verifier in the browser, exchanges code/verifier with the Worker, then calls GitHub `GET /user`.
3. Callback initializes viewer with access token in JavaScript memory; no token restore on root page.
4. Worker response's refresh-token fields are not used by callback but are returned to browser.
5. `viewer-github.mjs` sends GitHub bearer token directly to `api.github.com` and sets `redirect: 'follow'`.
6. Artifact ZIP uses GitHub's 302 redirect and reads the final response body.
7. Source reads use Contents API with explicit immutable SHA in `ref`.
8. Deployed UI includes workflow dispatch and repository-install/setup write paths. The UI's `REQUIRED_PERMISSIONS` declares Actions, Contents, Pull requests and Workflows write plus Metadata read. Actual GitHub App registration settings were not inspected.
9. Parent `GITHUB_PAGES.md` describes the viewer as read-only; that statement is inconsistent with the deployed source inspected here and must be reconciled before implementation.

Exact methods/paths are catalogued in [API_CONTRACT.md](API_CONTRACT.md).

## D. PR #21 — tab-scoped sessionStorage alternative

[PR #21](https://github.com/etbrem/diffmagic-gitflow/pull/21), “Persist GitHub sign-in across page reloads”.

Patch inspection confirms:
- Adds `auth/session.mjs` with `saveAuthSession`, `loadAuthSession`, `clearAuthSession`.
- Stores access token and expiry in `sessionStorage`, never refresh token.
- Root page restores token and verifies it using GitHub `GET /user`.
- 401 clears session; transient network/non-401 failures retain it and offer Retry.
- Callback redirects to root after saving.
- Reports eight local session tests and syntax checks passing.
- Live OAuth/reload and visual review remain outstanding in PR body.

Assessment: addresses same-tab reload only; JavaScript-readable bearer token remains vulnerable to same-origin XSS; no robust browser-restart persistence. Keep PR #21 open, draft and untouched.

## E. Existing parent architecture and live browser evidence

Parent workspace:
- `misc/conversations/engineering/diffmagic-gitflow/GITHUB_PAGES.md`
- `misc/conversations/engineering/diffmagic-gitflow/SECURITY.md`
- `misc/conversations/engineering/diffmagic-gitflow/LIVE_TESTS.md`

Prior live browser proof (recorded in parent docs) demonstrated:
- GitHub artifact download endpoint redirects to Azure Blob storage.
- Browser followed redirect and read ZIP under CORS.
- ZIP parsing and checksum validation succeeded.
- Contents API returned source at an immutable SHA.
- The real Pages origin was used in the later proof; GitHub App token flow was reported in Round 4/5.

These are historical/current-browser-path facts, not proof of BFF streaming. BFF redirect handling must be tested separately.

## F. GitHub official references

- [GitHub App user access token generation](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app)
- [Refreshing user access tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/refreshing-user-access-tokens): eight-hour access token, six-month refresh token, rotation invalidates old pair.
- [REST API: Actions artifacts](https://docs.github.com/en/rest/actions/artifacts): artifact download returns 302 with a temporary URL that expires after one minute; Actions read for GitHub App user access token.
- [REST API: Contents](https://docs.github.com/en/rest/repos/contents): immutable ref support and Contents permissions.
- [REST API: OAuth authorizations](https://docs.github.com/en/rest/apps/oauth-applications): app token/grant revocation semantics.
- [Token expiration and revocation](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/token-expiration-and-revocation).

## G. Cloudflare official references

- [Worker custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/): requires an active Cloudflare zone; Cloudflare creates DNS/certificates for the custom domain.
- [Worker routes](https://developers.cloudflare.com/workers/configuration/routing/routes/): Worker runs in front of an existing origin; requires proxied DNS record.
- [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/): assets-first by default, selective `run_worker_first` for API/auth middleware.
- [Workers Static Assets routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/).
- [Durable Object storage](https://developers.cloudflare.com/durable-objects/api/storage-api/).
- [Durable Objects storage best practices](https://developers.cloudflare.com/durable-objects/best-practices/access-durable-objects-storage/): per-object private, transactional and strongly consistent storage.

## H. VPS-1 Gate lessons

The `personal34/bots-backup` VPS-1 Gate uses useful server-to-server patterns:
- purpose-separated secrets;
- canonical HMAC binding method/path/query/timestamp/nonce/body digest;
- strict timestamp and nonce validation;
- strip caller identity headers and attach verified identity;
- fail-closed behavior.

Do not reuse its browser-facing patterns as-is. A shared HMAC secret in Pages JavaScript is extractable. Its current nonce cache is in-memory and loses replay history on process restart. BFF replay/transaction/idempotency state belongs in durable transactional storage.

## I. Limitations and unverified items

- GitHub App registration settings/actual permissions were not inspected.
- No second independent GitHub user was used in this session to verify unauthorized-repository denial.
- No BFF code, DO, AES-GCM envelope, refresh failure injection or streaming proxy was implemented or tested.
- No Cloudflare zone/custom domain was available in the connected account; a domain in another account or DNS provider may exist.
- The exact production Pages branch head was not independently queried in this session; PR #21 base SHA is recorded above.
- No Cloudflare Access policy, DNS, Worker route, GitHub App registration or production setting was changed.
