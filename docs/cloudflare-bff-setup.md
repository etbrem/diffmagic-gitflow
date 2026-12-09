# Cloudflare BFF and GitHub Pages origin proxy

**Status:** implementation branch; not deployed. This Worker replaces the browser-token exchange architecture with a same-origin BFF and serves the existing GitHub Pages project through a fixed reverse proxy.

## Topology

- Browser origin: https://<worker-name>.<account-subdomain>.workers.dev/
- Worker owns /auth/login, /auth/callback, /api/session, /api/logout, and the typed /api/github/* façade.
- All other safe static requests are mapped to the fixed GitHub Pages project origin and project path.
- GitHub Pages remains the static publishing origin. A Pages deployment triggered by Git pushes is reflected by the Worker proxy; no second asset upload is required.
- The browser does not receive a GitHub access token or refresh token and does not call api.github.com directly.

The proposed script name is diffmagic-gitflow, giving the candidate host diffmagic-gitflow.<account-subdomain>.workers.dev. Check availability in the target Cloudflare account before deployment. The code and configuration template intentionally use placeholders for the account subdomain and Pages owner.

## Session policy

- **Idle lifetime:** 30 days from the last authenticated API/session activity.
- **Absolute lifetime:** 180 days from session creation; activity and refresh do not extend it.
- **Provider cap:** effective absolute expiry is the earlier of the 180-day limit and the current GitHub refresh-token expiry.
- **Cookie persistence:** __Host-dm_session is Secure, HttpOnly, SameSite=Lax, Path=/, has no Domain attribute, and receives a persistent Max-Age bounded by the effective absolute expiry. Browser restarts therefore do not end a valid session.
- Static asset requests do not extend the idle lifetime. Authenticated /api/* calls do.
- The session Durable Object schedules cleanup at the earlier of the idle and absolute expiry deadlines; authenticated activity moves the idle alarm, and the alarm deletes the encrypted token envelopes when the session expires.
- GitHub App user access tokens normally last eight hours; refresh tokens last six months and rotate when used. The Worker refreshes server-side before access-token expiry and commits the new encrypted pair before using it.
- If the refresh request may have consumed the old refresh token but the replacement pair cannot be durably committed, the session record is deleted and the browser must reauthorize. A short watchdog alarm is installed before the in-flight marker; if the DO isolate dies during rotation, the next request or alarm deletes the session. The old refresh token is never retried.

The Worker requests GitHub App offline_access so it receives expiring user access and refresh tokens even if the App has not enabled expiring tokens globally. Confirm that the App registration and callback configuration support the web application flow.

## Logout policy

Normal **Sign out** revokes only the current local BFF session, removes its encrypted token envelopes and clears the host-only session cookie. It does not revoke the user's GitHub App authorization or remove the App installation. A future **Disconnect GitHub App** action must be separate, clearly labeled and explicitly confirmed.

Logout requires the exact same-origin Origin and the session CSRF token. Repeated logout is safe. A lost logout response does not restore the server-side session.

## GitHub App configuration

Use a dedicated staging GitHub App for staging OAuth tests so the current Pages/exchange flow remains available as a rollback path. Do not change the production App's callback or permissions as part of this code-only branch.

Configure the staging App:

1. Enable the GitHub App web authorization flow.
2. Set its callback URL to the exact GITHUB_REDIRECT_URI, including /auth/callback.
3. Enable expiring user-to-server tokens, or retain the Worker-requested offline_access behavior.
4. Match the currently deployed viewer's required permissions: Actions write, Contents write, Pull requests write, Workflows write, and Metadata read. Verify the actual App registration; the frontend's setup checks are not proof of registration settings.
5. Install the App only on test repositories for staging.

The Client ID is a non-secret Worker variable. Store the Client Secret and token encryption key as Worker secrets. Never place either in static files, logs or Git.

## Configure and deploy

From the cloudflare directory:

~~~sh
cp wrangler.toml.example wrangler.toml
# Edit APP_ORIGIN, GITHUB_REDIRECT_URI, PAGES_ORIGIN and PAGES_BASE_PATH.
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler secret put TOKEN_ENCRYPTION_KEY
npx wrangler deploy
~~~

Generate a 32-byte AES key encoded as base64, for example:

~~~sh
openssl rand -base64 32
~~~

Set the GITHUB_CLIENT_ID variable in wrangler.toml under [vars] before deployment. Do not commit the populated file. Keep TOKEN_ENCRYPTION_KEY_VERSION stable for the lifetime of records encrypted with that key; key rotation requires a planned decrypt/re-encrypt migration before retiring the previous key.

The template provisions two SQLite-backed Durable Object classes: one per OAuth state transaction and one per authenticated session. The session object owns encrypted tokens, refresh coordination, expiry/revocation and mutation idempotency. OAuth consume, session state transitions and idempotency begin/complete operations use Durable Object storage transactions so concurrent callbacks or duplicate writes cannot both win.

## Reverse-proxy behavior

For a request to /, the Worker fetches <PAGES_ORIGIN><PAGES_BASE_PATH>/. For /viewer.js, it fetches <PAGES_ORIGIN><PAGES_BASE_PATH>/viewer.js. It does not accept a caller-provided upstream URL or host.

The proxy:

- permits only GET and HEAD;
- maps only a single configured Pages project path segment; caller paths cannot change the upstream host or project prefix;
- validates paths against traversal and encoded control characters;
- forwards only a small set of representation/cache headers;
- never forwards browser Cookie, Authorization, Origin or CSRF headers to Pages;
- never forwards Pages Set-Cookie headers to the browser;
- rewrites same-Pages-origin redirects back onto the Worker origin and rejects redirects that escape the configured Pages project path;
- gives HTML short/no-cache revalidation behavior and static assets a bounded five-minute cache lifetime;
- does not cache /auth/* or /api/*;
- returns a generic upstream error rather than exposing internal origin details.

The direct github.io Pages URL remains the static origin and is not an authenticated application origin. Users must open the Worker hostname. The Worker is the sole supported browser origin for the BFF session cookie. The only static path reserved under /auth is /auth/bootstrap.mjs; other /auth/* paths are handled by the Worker or rejected.

## BFF API and security boundaries

The Worker exposes a finite route allowlist matching the existing viewer's current read and write operations. It does not accept arbitrary GitHub paths, methods or URLs. It uses the GitHub user access token, never an installation token, so repository access remains bounded by both the user's access and the App's permissions.

Login and API fetches reject cross-origin Fetch Metadata; unsafe requests additionally require the exact Origin, a synchronizer CSRF header and an idempotency key. Idempotency records are stored in the session Durable Object. Ambiguous upstream write outcomes remain pending and are not automatically replayed.

Upstream requests have bounded timeouts (15 seconds for OAuth/refresh, 30 seconds for ordinary GitHub API calls, 20 seconds for Pages fetches and 120 seconds for artifact transfer). Client cancellation is propagated. Ambiguous write timeouts remain pending rather than being replayed.

Artifact ZIP requests are handled server-side: the Worker obtains the GitHub redirect manually, accepts only HTTPS Azure Blob Storage hostnames, does not forward GitHub Authorization to storage, and streams with a 50 MiB cap. Signed artifact URLs never reach browser JavaScript.

## Verification before any cutover

- Run the Worker unit/security tests and the existing viewer proof tests.
- Test login, callback replay, wrong browser-binding cookie, refresh rotation, 30-day idle expiry, 180-day absolute expiry, browser restart and logout.
- Test every allowlisted read/write route and verify the current viewer's setup/install and workflow-dispatch features remain functional.
- Test private repository denial with a user who lacks access.
- Test artifact redirects and bounded streaming using real private artifacts.
- Test root, nested module/CSS paths, redirects, 404s, cache headers and Git-push publication through the proxy.
- Verify the deployed Worker host and GitHub App callback before changing any production callback.
- Do not cut over the production Pages URL or modify production Cloudflare/GitHub App settings until the staging checks pass and a separate cutover is approved.

No Worker has been deployed and no GitHub App, Cloudflare Access, DNS or production setting has been changed by this branch.
