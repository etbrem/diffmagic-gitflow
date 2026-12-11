# BFF API contract and current GitHub API inventory

**Status:** source-derived proposal; NOT IMPLEMENTED. The inventory below is from the deployed `gh-pages` JavaScript modules, not assumptions from the older read-only documentation.

## 1. Contract principles

- Browser calls same-origin `/api/*`; it never calls `api.github.com` directly.
- The Worker maps typed endpoints to a fixed GitHub API allowlist. No browser-supplied arbitrary upstream URL, HTTP method or GitHub path.
- Every operation uses the signed-in user's GitHub App **user access token**. Never substitute an installation token.
- The Worker validates session, user identity, repository/IDs, path/ref/query/body and the operation's permission class.
- Preserve GitHub's useful status semantics (401 session invalid, 403 permission denied/rate limit, 404 inaccessible/not found, 410 expired artifact, 422 validation/conflict) while returning sanitized JSON.
- For authenticated/session responses set `Cache-Control: no-store`. Do not log credentials, authorization headers, OAuth codes, callback query strings, signed artifact URLs, source content or ZIP bytes.
- Forward only safe GitHub response headers such as ETag, Retry-After and rate-limit metadata where the UI needs them. Never forward `Set-Cookie`, Authorization, internal headers or artifact `Location`.
- Propagate browser abort signals to upstream fetches and ZIP streaming.
- Preserve pagination parameters and the GitHub API version header server-side.

## 2. Proposed same-origin endpoints

Use a small number of typed route families. The exact URL naming can change during implementation, but the semantic operations and validation below are required.

### Authentication/session

| Browser operation | Method and path | Contract |
|---|---|---|
| Start login | `GET /auth/login` | Create state/PKCE transaction and redirect to fixed GitHub authorization URL. |
| OAuth callback | `GET /auth/callback?code&state` | Consume transaction once, exchange code, fetch GitHub user, create session, set cookie, 303 to clean viewer URL. |
| Restore session | `GET /api/session` | Return `{authenticated, user:{id,login}, csrfToken, expiresAt}`; never return GitHub tokens. Unauthenticated returns 401 or `{authenticated:false}`. |
| Logout | `POST /api/logout` | Require exact Origin + CSRF; revoke local session, delete token envelopes, clear cookie. Idempotent. |

### Read operations

| Browser feature | Proposed browser endpoint | GitHub upstream operation | Permission |
|---|---|---|---|
| Callback/user identity | Internal only: `GET /user` | `GET /user` | User-token identity |
| Repository picker | `GET /api/github/user/repos?page&per_page&sort&affiliation` | `GET /user/repos` | Metadata read + user's access |
| App setup | `GET /api/github/user/installations` | `GET /user/installations` | GitHub App user context |
| App setup repository check | `GET /api/github/user/installations/{installation_id}/repositories?page&per_page` | `GET /user/installations/{id}/repositories` | GitHub App user context |
| Repository metadata | `GET /api/github/repos/{owner}/{repo}` | `GET /repos/{owner}/{repo}` | Metadata read |
| Branch suggestions | `GET /api/github/repos/{owner}/{repo}/branches?per_page=100` | `GET /repos/{owner}/{repo}/branches` | Contents read |
| Commit suggestions | `GET /api/github/repos/{owner}/{repo}/commits?per_page=100` | `GET /repos/{owner}/{repo}/commits` | Contents read |
| Resolve ref to SHA | `GET /api/github/repos/{owner}/{repo}/commits/{ref}` | `GET /repos/{owner}/{repo}/commits/{ref}` | Contents read |
| Workflow discovery | `GET /api/github/repos/{owner}/{repo}/actions/workflows?per_page=100` | `GET /repos/{owner}/{repo}/actions/workflows` | Actions read |
| Workflow-specific runs | `GET /api/github/repos/{owner}/{repo}/actions/workflows/{workflow_id}/runs?event&per_page` | `GET /repos/{owner}/{repo}/actions/workflows/{id}/runs` | Actions read |
| Repository run listing | `GET /api/github/repos/{owner}/{repo}/actions/runs?event&created&per_page` | `GET /repos/{owner}/{repo}/actions/runs` | Actions read |
| Run details | `GET /api/github/repos/{owner}/{repo}/actions/runs/{run_id}` | `GET /repos/{owner}/{repo}/actions/runs/{run_id}` | Actions read |
| Run jobs | `GET /api/github/repos/{owner}/{repo}/actions/runs/{run_id}/jobs?per_page=100` | `GET /repos/{owner}/{repo}/actions/runs/{id}/jobs` | Actions read |
| Run artifacts | `GET /api/github/repos/{owner}/{repo}/actions/runs/{run_id}/artifacts?per_page=100` | `GET /repos/{owner}/{repo}/actions/runs/{id}/artifacts` | Actions read |
| Artifact metadata | `GET /api/github/repos/{owner}/{repo}/actions/artifacts/{artifact_id}` | `GET /repos/{owner}/{repo}/actions/artifacts/{id}` | Actions read |
| Artifact ZIP | `GET /api/github/repos/{owner}/{repo}/actions/artifacts/{artifact_id}/zip` | `GET /repos/{owner}/{repo}/actions/artifacts/{id}/zip` | Actions read |
| Contents read | `GET /api/github/repos/{owner}/{repo}/contents/{path}?ref={ref}` | `GET /repos/{owner}/{repo}/contents/{path}?ref={ref}` | Contents read |
| Git ref existence | `GET /api/github/repos/{owner}/{repo}/git/ref/heads/{branch}` | `GET /repos/{owner}/{repo}/git/ref/heads/{branch}` | Contents read |
| Existing install PR discovery | `GET /api/github/repos/{owner}/{repo}/pulls?state=open&per_page=100&page` | `GET /repos/{owner}/{repo}/pulls` | Pull requests read |

Contents reads have two existing use cases:
- Report source retrieval must require a full 40-character immutable commit SHA.
- Setup/install inspection reads workflow paths and may use a branch name or default branch. If setup remains, allow only the necessary workflow paths and explicitly validated branch refs for that feature.

Contents API response shape must support both a file object (including base64 `content`, `encoding`, `sha`, `size`) and directory arrays. Preserve 404 as inaccessible/not found. Keep the current 1 MiB per-source-file cap and ZIP parser limits.

### Write operations currently present in the deployed viewer

These are not hypothetical. The deployed viewer imports and uses these functions.

| Browser feature | Method and browser endpoint | GitHub upstream operation | Permission |
|---|---|---|---|
| Dispatch compare/cache workflow | `POST /api/github/repos/{owner}/{repo}/actions/workflows/{workflow_id}/dispatches` | `POST /repos/{owner}/{repo}/actions/workflows/{id}/dispatches` | Actions write |
| Create install branch / empty-repo default ref | `POST /api/github/repos/{owner}/{repo}/git/refs` | `POST /repos/{owner}/{repo}/git/refs` | Contents write |
| Empty-repository bootstrap blob | `POST /api/github/repos/{owner}/{repo}/git/blobs` | `POST /repos/{owner}/{repo}/git/blobs` | Contents write |
| Empty-repository bootstrap tree | `POST /api/github/repos/{owner}/{repo}/git/trees` | `POST /repos/{owner}/{repo}/git/trees` | Contents write |
| Empty-repository bootstrap commit | `POST /api/github/repos/{owner}/{repo}/git/commits` | `POST /repos/{owner}/{repo}/git/commits` | Contents write |
| Add/update workflow file | `PUT /api/github/repos/{owner}/{repo}/contents/{path}` | `PUT /repos/{owner}/{repo}/contents/{path}` | Contents write + Workflows write for workflow files |
| Open install PR | `POST /api/github/repos/{owner}/{repo}/pulls` | `POST /repos/{owner}/{repo}/pulls` | Pull requests write |

Git Data API writes are used only by the empty-repository bootstrap. Normal install uses branch creation and Contents API file writes, then creates a PR. Replacements require the existing UI's explicit confirmation and must remain so.

### Permissions and product boundary

The current deployed `viewer-setup.mjs` declares these required installation permissions:

- `actions: write`
- `contents: write`
- `pull_requests: write`
- `workflows: write`
- `metadata: read`

This is a source-level UI requirement, not proof of the actual App registration settings. Confirm actual App permissions and the installation response before implementation.

If the product is intended to be strictly read-only, remove or separate the run-dispatch and repository-install features before deployment and then remove the corresponding BFF write routes and App permissions. Do not claim the current frontend is read-only.

## 3. ZIP redirect and streaming contract

The current frontend calls the GitHub artifact ZIP endpoint and uses normal `fetch` redirect-following. GitHub returns HTTP 302 with a temporary download URL (documented expiry: one minute). The current Pages-origin browser proof showed a redirect to an Azure Blob hostname and a readable ZIP response.

BFF requirements:

1. Worker calls the GitHub ZIP endpoint with the user access token and `redirect: "manual"`.
2. Require the expected 302 response and a Location header. Do not return Location to the browser.
3. Parse Location and require HTTPS, no username/password, and a narrowly allowlisted artifact-storage host suffix. The currently observed host was `*.blob.core.windows.net`; revalidate against live production redirects before finalizing the allowlist. Do not accept arbitrary hosts.
4. Fetch the signed URL without GitHub Authorization or any other credential, with redirects disabled or explicitly validated. Do not forward request cookies or GitHub headers to the storage host.
5. Stream the ZIP response to the browser with backpressure; do not buffer the full archive in Worker memory.
6. Enforce the existing 50 MiB compressed download cap and an upstream timeout/cancellation policy. Return 410 for expired/deleted artifacts where GitHub reports it; preserve 404/403 appropriately.
7. Set `Content-Type: application/zip`, `Cache-Control: no-store`, and a safe content disposition if needed. Never log/cache the signed URL or ZIP.
8. Browser retains existing ZIP validation: bounded body read, duplicate/path checks, size/entry limits, manifest identity/checksum verification and safe rendering.

Do not proxy a redirect URL supplied by the browser. Only use the Location returned by the authenticated GitHub artifact endpoint for the validated repository/artifact ID.

Official reference: [GitHub Actions artifacts REST API](https://docs.github.com/en/rest/actions/artifacts).

## 4. Immutable Contents contract

For report source reads:
- require a full 40-hex commit SHA in `ref`;
- require a validated repository path (no absolute paths, empty segments, `.`, `..`, NUL, encoded separators or control characters);
- encode path segments independently;
- proxy GitHub Contents API response for that immutable SHA;
- require base64 encoding and string content for files;
- preserve 404 as missing/inaccessible without falling back to a branch or default branch;
- enforce 1 MiB file size before decode and cache only in browser memory.

For setup/install reads, branch refs are used to inspect workflow files. Keep those calls distinct from report source reads and restrict their paths to `.github/workflows/**`.

## 5. Mutation idempotency and user confirmation

Every write operation requires exact Origin + CSRF and an idempotency key. Bind the key to session, operation and canonical request-body hash in the session DO.

- Same key + same body: return the recorded result or pending/unknown state; do not execute twice.
- Same key + different body: return 409.
- Dispatch: reuse the viewer's existing random `request_id` and workflow-run correlation. If the upstream outcome is ambiguous after POST, return a pending/uncertain result; do not dispatch again automatically.
- Branch/ref and Contents writes: on ambiguous network outcome, read current GitHub state before deciding whether retry is safe.
- Pull request creation: check for an existing matching install PR before retrying after an ambiguous result.
- Keep the explicit confirmation gate for replacement and empty-repository bootstrap.

## 6. Error and response behavior

| Condition | BFF behavior |
|---|---|
| Missing/invalid session | 401; clear cookie if invalid/expired |
| GitHub token expired | serialize refresh once; retry original request once only after refresh commit |
| GitHub authorization revoked / bad refresh token | revoke local session, 401 with reauthentication reason |
| Repository not accessible | 404/403 consistent with GitHub; do not leak repository metadata |
| Missing/expired artifact | preserve 404/410 |
| Rate limit | preserve 403/429 and safe Retry-After/rate-limit headers |
| Invalid path, ref, ID, query or body | 400/422; never construct arbitrary GitHub URL |
| Origin/CSRF failure | 403 |
| Duplicate idempotency key with different body | 409 |
| DO unavailable | 503; fail closed, no direct browser-to-GitHub fallback |
| Upstream GitHub/network failure | 502/503 with sanitized message; never expose tokens or signed URLs |

