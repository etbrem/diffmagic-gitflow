# GitHub Pages viewer architecture

**Status:** Pages is live on the `gh-pages` branch at `https://etbrem.github.io/diffmagic-gitflow/`. It is an auth/artifact-access POC, not a finished report viewer. VERIFIED: browser artifact list/metadata/download through the redirected storage host, ZIP extraction, immutable Contents reads, and GitHub App user-token sign-in via the exchange Worker. The report projection and viewer remain DESIGN-ONLY; the multi-user/revocation rows remain unproven.

## Hosting boundary

Use GitHub Pages for generic HTML, CSS, JavaScript and static assets only. Pages is not an authorization layer and must not contain reports, source code, diffs, logs, credentials, per-repository metadata or private artifacts. Treat every deployed asset and build-time variable as public.

A separate public viewer repository remains acceptable but is no longer required for visibility: this repository is now public. Pages must not become a report database or data proxy.

References: [GitHub Pages overview](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), [creating a Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site).

## Browser-to-GitHub data flow

1. User opens the static viewer with non-secret identifiers: repository, PR number, base/head SHAs, workflow run ID, run attempt and optionally artifact name.
2. User authorizes the GitHub App as themselves.
3. Browser calls GitHub REST API directly with the user's user access token.
4. Browser resolves the exact artifact for the exact caller-repository workflow run.
5. Browser downloads the ZIP and extracts only the allowlisted projection file in memory.
6. Browser validates schema, repository/PR/revision/run identity, artifact digest and size limits.
7. Browser retrieves source files separately at immutable base/head commit SHAs and renders locally.
8. No report/source payload passes through Pages hosting or an application backend.

### Documented endpoints and permissions

| Purpose | REST endpoint | GitHub App user-token permission |
|---|---|---|
| List artifacts for run | `GET /repos/{owner}/{repo}/actions/runs/{run_id}/artifacts` | Actions: read |
| Get artifact metadata | `GET /repos/{owner}/{repo}/actions/artifacts/{artifact_id}` | Actions: read |
| Download ZIP | `GET /repos/{owner}/{repo}/actions/artifacts/{artifact_id}/zip` | Actions: read |
| Read a source file at a commit | `GET /repos/{owner}/{repo}/contents/{path}?ref={sha}` | Contents: read |
| Optional recursive file/tree index | `GET /repos/{owner}/{repo}/git/trees/{tree_sha}?recursive=1` | Contents: read |

GitHub's Actions artifact documentation says the download endpoint returns HTTP `302` and a temporary `Location` URL that expires after one minute. Fine-grained GitHub App user tokens require `Actions: read` for list/get/download. The repository Contents endpoint supports a `ref` parameter and fine-grained `Contents: read`; use the full immutable commit SHA, not a branch name. For directories larger than 1,000 entries, use the Git Trees API rather than the Contents directory response.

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

## Authentication recommendation

### Preferred: GitHub App user authorization + minimal exchange Worker

Use a GitHub App user access token. The app should request only:
- `Actions: read` for artifact metadata/download.
- `Contents: read` for immutable source retrieval.
- `Metadata: read` (GitHub's required repository metadata permission).

Do not request write permissions for the viewer. The app must be installed on the target private repository with those read permissions. A GitHub App user access token can access only resources and permissions shared by both the app and the authorizing user. It therefore preserves the user's own GitHub access rather than granting access via an installation token belonging to the viewer service.

GitHub says a browser application should use the web application flow. The authorization request should use `state` and PKCE S256. The code exchange requires the App's `client_secret` as well as the one-time code and PKCE verifier, so the secret cannot live in Pages JavaScript.

A minimal Cloudflare Worker is acceptable **only** as an authorization-code exchange endpoint:
- It accepts only the one-time code, PKCE verifier and fixed callback parameters.
- It uses a server-side App client secret to exchange the code with GitHub.
- It returns the resulting user token to the browser over HTTPS.
- It does not store reports/source data, fetch artifacts/source, proxy GitHub API requests or provide a general session/data API.
- It does not log codes, verifiers, tokens or request bodies.
- It validates the allowed origin, callback URI and request shape; rate-limits exchanges.

The static app generates unpredictable `state` and a PKCE verifier before redirecting to GitHub. Keep state/verifier in short-lived tab-scoped memory/session storage only for the login round-trip; validate returned state before submitting the code to the Worker. The Worker should have a fixed App client ID and callback URI, not accept arbitrary exchange targets.

References: [GitHub App user access tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app), [GitHub App auth overview](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/about-authentication-with-a-github-app).

### Deployed POC (VERIFIED)

- App `diffmagic-viewer-poc` (id 6125402, owned by Untimely3078, public) with read-only `actions`/`contents`/`metadata`; installation 190671240 on `etbrem` for selected repositories; expiring user tokens on.
- Exchange-only Worker `https://diffmagic-exchange-poc.etbrem3.workers.dev`: accepts only `POST {code, code_verifier}` from `https://etbrem.github.io`, fixed `redirect_uri`, returns only token/expiry/refresh fields. A Cloudflare Access bypass app is scoped to that one hostname.
- Pages `auth/` and `auth/callback/` use `state` + PKCE S256; the callback keeps the access token in memory only (only state/verifier stay in `sessionStorage`).
- A real browser sign-in as Untimely3078 passed: state and exchange ok (8 h token; expiring tokens confirmed), `/user`, `/user/installations` (1), artifact metadata and zip `200`, ZIP and Contents hashes matched, session cleared.

### Token lifecycle and logout

- Enable expiring user access tokens for the App.
- Do not request `offline_access`; the viewer should not need a long-lived refresh token.
- GitHub documents an 8-hour user access-token lifetime by default. If the session expires, ask the user to authorize again.
- Keep the access token in JavaScript memory only. Do not put it in a URL, localStorage, IndexedDB, logs, telemetry or error reports.
- Logout clears the in-memory token and viewer state. This is local logout, not server-side revocation; the user can revoke the GitHub App authorization in GitHub settings.
- Do not persist refresh tokens. If persistent sessions become a requirement, revisit the design and threat model explicitly.

GitHub's user-token docs describe an 8-hour access token and, when `offline_access` is requested, a refresh token lasting six months. They also state that user-token permissions/resources are the intersection of the app's and user's access. See the [token-generation documentation](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app).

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

1. Pages for generic static assets only: accepted; live as an auth/artifact-access POC.
2. No report database, report proxy or source proxy: accepted.
3. GitHub App user authorization with Actions/Contents read: implemented and live-verified.
4. Minimal auth-only exchange Worker: implemented and deployed; scoped to one hostname.
5. Direct artifact ZIP retrieval after redirect: VERIFIED from the Pages origin.
6. ZIP parsing and immutable source retrieval from Pages origin: VERIFIED.
7. Check Run via caller GITHUB_TOKEN: INCOMPLETE; created/updated live with a placeholder viewer URL, never with a real viewer URL.
8. Minimal report viewer implementation: in progress on `viewer/minimal-report`; not deployed, and consumer-repository browser artifact access is not verified.


## Minimal viewer POC status

The minimal browser viewer is implemented on the `viewer/minimal-report` feature branch under `proof/`. It adapts the current schema-v2 artifact in memory; it does not require a new `report.json`, backend, or producer-workflow change. It uses the existing OAuth/PKCE exchange and user token, then retrieves repository-scoped Actions artifacts and immutable source revisions. The viewer validates the GitHub artifact metadata, ZIP digest (when supplied), manifest identity and all manifest payload checksums before rendering. See [VIEWER_IMPLEMENTATION.md](VIEWER_IMPLEMENTATION.md).

This is not yet deployed to `gh-pages`. The earlier fixed central-repository fixture does not prove consumer-repository access. The browser OAuth acceptance test for `etbrem/tmptest` remains outstanding; do not describe it as passed until exercised from the deployed Pages origin.
