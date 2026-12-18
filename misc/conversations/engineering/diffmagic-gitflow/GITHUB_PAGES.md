# GitHub Pages viewer architecture

**Status:** GitHub Pages remains the static publishing origin on the `gh-pages` branch. The deployed baseline includes report/artifact viewing, source retrieval, workflow dispatch and repository setup/install operations. Its current OAuth exchange flow still returns a GitHub user token to browser JavaScript; the BFF migration is being implemented in draft PR #23 and is not deployed. Multi-user/revocation and full BFF staging acceptance remain separate gates.

## Hosting boundary

Use GitHub Pages for generic HTML, CSS, JavaScript and static assets only. Pages is not an authorization layer and must not contain reports, source code, diffs, logs, credentials, per-repository metadata or private artifacts. Treat every deployed asset and build-time variable as public.

A separate public viewer repository remains acceptable but is no longer required for visibility: this repository is now public. Pages must not become a report database or data proxy.

References: [GitHub Pages overview](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), [creating a Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site).

## Browser-to-GitHub data flow

1. User opens the Worker-hosted viewer origin with non-secret identifiers: repository, PR number, base/head SHAs, workflow run ID, run attempt and optionally artifact name.
2. The Worker starts GitHub App user authorization using state and PKCE S256; GitHub tokens remain server-side.
3. The browser receives only an opaque HttpOnly session cookie and a CSRF token for same-origin writes.
4. Browser calls the Worker BFF; the Worker calls GitHub REST API using the user's user access token.
5. The BFF resolves artifact metadata for the exact caller-repository workflow run and streams the ZIP through a validated temporary storage redirect.
6. Browser extracts only the allowlisted projection file in memory and validates schema, repository/PR/revision/run identity, artifact digest and size limits.
7. Browser retrieves source files through the BFF at immutable base/head commit SHAs and renders locally.
8. GitHub Pages remains a static origin behind the Worker proxy; it does not store report/source payloads. The BFF streams authorized GitHub data but does not persist reports or source files.

### Documented endpoints and permissions

| Purpose | REST endpoint | GitHub App user-token permission |
|---|---|---|
| List artifacts for run | `GET /repos/{owner}/{repo}/actions/runs/{run_id}/artifacts` | Actions: read |
| Get artifact metadata | `GET /repos/{owner}/{repo}/actions/artifacts/{artifact_id}` | Actions: read |
| Download ZIP | `GET /repos/{owner}/{repo}/actions/artifacts/{artifact_id}/zip` | Actions: read |
| Read a source file at a commit | `GET /repos/{owner}/{repo}/contents/{path}?ref={sha}` | Contents: read |
| Optional recursive file/tree index | `GET /repos/{owner}/{repo}/git/trees/{tree_sha}?recursive=1` | Contents: read |

GitHub's Actions artifact documentation says the download endpoint returns HTTP `302` and a temporary `Location` URL that expires after one minute. The BFF follows this redirect server-side, validates HTTPS Azure Blob Storage hostnames, does not forward GitHub Authorization to storage and enforces a bounded stream. The repository Contents endpoint supports a ref parameter; source reads must use the full immutable commit SHA, not a branch name. For directories larger than 1,000 entries, use the Git Trees API rather than the Contents directory response.

The deployed viewer also performs writes: Actions workflow dispatch; Git Data ref/blob/tree/commit creation for repository setup; Contents PUT for workflow installation; and pull-request creation. The initial BFF preserves these operations with typed route/body allowlists, same-origin/CSRF checks and durable idempotency. The frontend declares Actions write, Contents write, Pull requests write, Workflows write and Metadata read; verify the actual registered GitHub App permissions before staging. The pipeline runner's separate least-privilege permissions must not be broadened to match the viewer.

References: [Actions artifacts REST API](https://docs.github.com/en/rest/actions/artifacts), [repository contents REST API](https://docs.github.com/en/rest/repos/contents), [Git Trees REST API](https://docs.github.com/en/rest/git/trees).

## Browser artifact download: what is and is not proven

### Verified from GitHub documentation

- GitHub REST API supports CORS for AJAX requests from any origin.
- GitHub's sample preflight response allows the `Authorization` header and GET requests.
- The artifact download endpoint returns a redirect (302), not the archive body directly.
- The temporary artifact download URL expires after one minute.
- Fine-grained GitHub App user access tokens with `Actions: read` can list, get and download artifacts.
- Artifact metadata includes an ID, name, size, digest, `created_at`, `expires_at`, expired flag and workflow-run metadata.

Sources: [GitHub CORS documentation](https://docs.github.com/en/rest/using-the-rest-api/using-cors-and-jsonp-to-make-cross-origin-requests), [Actions artifacts API](https://docs.github.com/en/rest/actions/artifacts).

### Verified live; still unproven

VERIFIED live from the real Pages origin (headless Chrome 156): the artifact download `302` redirected to the Azure blob host, the final response was readable under CORS, the ZIP was extracted in memory with a matching `hello.txt` hash, and invalid-token (`401`) and deleted-artifact (`404`) negatives passed. See [LIVE_TESTS.md](LIVE_TESTS.md).

Still unproven: the two-authorized-user, unauthorized-user, access-revocation and one-minute-expiry rows (deferred; need a second GitHub account), and the production report viewer.

Use a normal browser `fetch()` with automatic redirect following. Do not depend on reading the redirect's `Location` header from JavaScript or use a manual redirect mode as a workaround. Do not forward the GitHub bearer token manually to the storage host; treat the short-lived redirected URL as a temporary download capability. Do not log or persist it.

### Isolated proof plan

This proof is separate from production workflows and the Diffmagic execution pipeline.

1. Publish a tiny static test page on a disposable Pages site/origin.
2. Use a private test repository with one harmless, non-source-bearing test artifact.
3. Authenticate as user A, who has repository read access; list metadata and download the artifact via browser `fetch()`.
4. Repeat as a second independently authorized user.
5. Repeat as a user without repository access; the API must deny access and the UI must not reveal metadata.
6. Capture browser Network/Console evidence for preflight, 302 handling, final response CORS, response type, ZIP bytes and extraction.
7. Verify a fresh redirect works after the previous URL expires; never reuse a signed URL.
8. Fetch one harmless file at a known immutable SHA via Contents API and compare its bytes/hash with a trusted local copy.
9. Test artifact expiry/deletion and access revocation.

**Current proof status:** the core path is VERIFIED from the deployed Pages origin, including the GitHub App user-token sign-in. The multi-user denial/revocation and expiry rows are still unproven and deferred. This is an auth/artifact-access POC, not a report viewer.

## Report projection and source retrieval

The existing pipeline artifact is not a viewer payload. It contains seven raw outputs plus an input diff and provenance; the raw JSON may contain source-derived node content and identifiers. Never copy these files into Pages or render them directly.

Use the source-free, versioned allowlist in [REPORT_SCHEMA.md](REPORT_SCHEMA.md). The projection includes report identity, counts, enumerated component kinds/change classes and relative file/line navigation. It excludes source code, symbol names, literals, raw AST/Difftastic identifiers, raw output JSON and input diff.

When a reviewer opens a file/component, fetch the file directly from GitHub using `Contents: read` and the exact base/head SHA. Render the fetched source only in browser memory. Do not include source snippets in the report projection. File paths and line/column ranges are retained solely as navigation metadata; paths can still disclose repository structure and therefore remain behind the same private-repository authorization boundary.

## Authentication and session architecture

### Current deployed baseline

The deployed Pages baseline uses GitHub App user authorization and an exchange-only Worker. The callback receives the user access token in browser JavaScript and the viewer calls GitHub directly. It keeps the access token in memory only, so reload requires another sign-in. The Worker has no BFF session store or GitHub API proxy. This remains the rollback baseline until a separately approved cutover.

### Target BFF implemented in draft PR #23

The new design uses a dedicated workers.dev Worker origin as the browser's single origin. The Worker owns OAuth login/callback, session bootstrap/logout and a finite GitHub API façade; static assets are reverse-proxied to the existing Pages project. GitHub Pages continues to publish on Git pushes.

- Use GitHub App user authorization with state, PKCE S256 and offline_access.
- Keep access and refresh tokens inside the Worker/ Durable Object boundary; encrypt token envelopes at rest with AES-256-GCM.
- Use an opaque persistent host-only __Host-dm_session cookie: Secure, HttpOnly, SameSite=Lax, Path=/, no Domain.
- Session expiry is 30 days idle and 180 days absolute, capped by GitHub refresh-token expiry. Activity extends only idle expiry; static asset requests do not. Browser restarts preserve a valid session.
- Refresh-token rotation is serialized. If provider rotation may have succeeded but durable storage did not commit the new pair, fail closed and require reauthorization; never retry the old refresh token.
- Normal logout revokes only the local BFF session and clears the cookie. It does not revoke the GitHub App grant or remove the App installation. A separate future disconnect action must be explicitly confirmed.
- Writes require exact Origin, same-origin Fetch Metadata, synchronizer CSRF and durable idempotency. GitHub user authorization remains the repository-access boundary; never use a broad installation token.
- The Worker does not persist report/source data. It proxies authorized GitHub API/source/artifact responses and streams artifact ZIPs with redirect validation and size limits.

### Deployed POC evidence (sanitized)

- A GitHub App with expiring user tokens and read permissions was used for the initial browser artifact-access proof.
- An exchange-only Worker on the account's workers.dev namespace accepted a one-time code and PKCE verifier, used a fixed callback and returned token/expiry fields to browser JavaScript. It had no session, token storage, API proxy or Durable Objects.
- Pages auth/callback code used state and PKCE S256; the callback validated the user and initialized the viewer.
- A real browser sign-in passed, and user profile, installation, artifact metadata/ZIP and immutable Contents checks were exercised. The specific test account and numeric App/installation identifiers are intentionally omitted.

### Token lifecycle and logout

- GitHub App user access tokens are short-lived; refresh tokens are available when offline_access is requested and rotate on use.
- The BFF stores both token values only as encrypted Durable Object envelopes. The browser never receives either token.
- Access tokens are refreshed server-side before expiry. Refresh token expiry caps the session; the 180-day absolute lifetime is not extended by refresh.
- If refresh rotation has an ambiguous outcome, invalidate the local session and require fresh authorization.
- Normal sign-out deletes the local session and encrypted tokens and clears the cookie. It does not revoke the GitHub App grant. App disconnect is a separate future action.

### Threat model

- **XSS / compromised frontend dependency:** HttpOnly prevents direct token extraction, but same-origin XSS can still invoke authenticated requests. Keep dependencies pinned, use restrictive CSP, avoid third-party scripts, render untrusted strings as text and retain CSRF/Origin checks.
- **Malicious artifact / ZIP bomb / path traversal:** treat artifact bytes and JSON as untrusted. Enforce compressed/decompressed size, entry-count and path limits; read only the expected projection file; reject absolute paths, traversal, duplicate names and unsupported schema fields.
- **Cross-repository token misuse:** use the user's GitHub App user token, never an installation token as the viewer's access boundary. App permissions and user repository access jointly constrain the token.
- **Stale or copied viewer URL:** identifiers are not credentials. Every request is authorized by GitHub and every report identity field is revalidated.
- **Signed redirect leakage:** temporary artifact URL is a bearer capability; do not log, cache, place in browser URL or send to telemetry. The BFF validates and follows it server-side.
- **Source/report leakage:** source is fetched through the BFF after authorization and rendered locally; never post it to Pages, persist it in the Worker or send it to analytics.

### Alternative: Device Flow

Device Flow avoids the client-secret code exchange and can be useful for constrained/headless clients. It requires the user to enter a device code at GitHub and the app to poll for completion. GitHub's own guidance says to use the web application flow when the app runs in a browser, and Device Flow when the app is headless or lacks browser access. It is therefore not the recommended default for a normal Pages website.

Reference: [Generating a user access token — Device Flow](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app#using-the-device-flow-to-generate-a-user-access-token).

### Threat model

- **XSS / compromised frontend dependency:** can steal the in-memory user token. Keep dependencies pinned, use a restrictive CSP, avoid third-party analytics/scripts, render untrusted strings as text, and minimize token lifetime.
- **Malicious artifact / ZIP bomb / path traversal:** treat artifact bytes and JSON as untrusted. Enforce ZIP size, decompressed-size, entry-count and path limits; read only the expected projection file; reject absolute paths, traversal, duplicate names and unsupported schema fields.
- **Cross-repository token misuse:** use the user access token, never an installation token as the viewer's access boundary. App permissions must remain read-only.
- **Stale or copied viewer URL:** identifiers are not credentials. Every request is authorized by GitHub and every report identity field is revalidated.
- **Signed redirect leakage:** temporary URL is a bearer capability; do not log, cache, place in URL or send to telemetry.
- **Source/report leakage:** source is fetched only from GitHub after authorization and rendered locally; never post it to Pages, Worker or analytics.

## PR status integration

The Check Run belongs to the consumer workflow integration, not the static viewer. The Checks API requires a GitHub App token with `Checks: write`; GitHub documents that `GITHUB_TOKEN` is an installation access token for the Actions GitHub App. A separate caller-owned job with `checks: write` and `actions: read` is therefore the preferred candidate. The current reusable workflow's own permission declaration is only `contents: read`, so it cannot grant itself additional rights.

This is INCOMPLETE: Check Run creation and same-attempt update were exercised live, but only with a placeholder viewer URL, so it is not yet tested end-to-end with a real viewer. Fallback: Actions job summary and, for same-repository PRs, a concise PR comment. References: [Create a check run](https://docs.github.com/en/rest/checks/runs#create-a-check-run), [GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token).

## Decision gates

1. GitHub Pages remains the static publishing origin; the Worker is the browser-facing origin and proxies static paths.
2. Pages does not store reports/source. The BFF mediates authorized GitHub API, artifact and immutable-source requests without persisting report/source payloads.
3. GitHub App user authorization is the repository-access boundary.
4. The initial BFF preserves the current viewer's read and write operations; actual App permissions must be verified.
5. Artifact ZIP retrieval and immutable Contents reads are routed through the BFF in the implementation branch.
6. The current deployed exchange Worker remains the rollback baseline until staging and cutover are approved.
7. Check Run via caller GITHUB_TOKEN: INCOMPLETE; created/updated live with a placeholder viewer URL, never with a real viewer URL.
8. The BFF and reverse proxy are implemented in draft PR #23 but are not deployed; full OAuth, browser and staging acceptance remain outstanding.

## Current viewer status

The deployed gh-pages viewer now includes run discovery/loading, artifact inspection, immutable source retrieval, workflow dispatch and repository setup/install. The BFF branch adapts the browser API client to a same-origin cookie session and preserves these existing operations. The report projection remains source-free; source is retrieved only after GitHub authorization and at immutable commit SHAs. See [VIEWER_IMPLEMENTATION.md](VIEWER_IMPLEMENTATION.md) and the authentication workspace API_CONTRACT.md.

The BFF branch is not yet deployed to gh-pages. Keep the current Pages/exchange flow intact until staging and explicit cutover approval.
