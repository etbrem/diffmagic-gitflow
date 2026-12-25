# Diffmagic Docker HTTP API

Served by `docker/serve.py` when the container runs `diffmagic serve`. Base URL example: `http://127.0.0.1:8080`.

Static files under `app/` (`/`, `/viewer.html`, modules, CSS) are served as usual.

**Security:** defaults are safe for localhost (`127.0.0.1`). For any untrusted network, set `DIFFMAGIC_API_KEY`, tune rate limits, and consider `DIFFMAGIC_GET_REQUIRES_API_KEY=1`. `POST /api/runs` accepts only `https://github.com/OWNER/REPO` (or `OWNER/REPO`); commits are validated and normalized to full SHAs when the repo is in `/cache/repos`. Path parameters are checked for traversal; source-file fetches use git cache only (no arbitrary URLs).

**MCP:** implemented — see [MCP.md](MCP.md). Tools share `ApiService` with this REST API. Streamable HTTP `/mcp` accepts the same principal `Authorization: Bearer` token and `diffmagic_principal` cookie as REST (cookie is forwarded when the client sends a `Cookie` header).

**Cookies:** `Set-Cookie` for principal tokens uses `HttpOnly`, `SameSite=Lax`, and `Secure` when `DIFFMAGIC_HTTPS=1` or `X-Forwarded-Proto: https` is present on the request.

## Authentication

`DIFFMAGIC_AUTH_MODE` selects behavior. When unset: **operator** if `DIFFMAGIC_API_KEY` is set, otherwise **local**.

| Mode | Run visibility | Client credential |
|---|---|---|
| `local` | All runs on disk | Optional API key on `POST` when configured |
| `operator` | All runs | API key on `POST` (and on `GET` when `DIFFMAGIC_GET_REQUIRES_API_KEY=1`) |
| `multi` | Per anonymous principal; operator key sees all | Signed **principal token** (cookie or `Authorization: Bearer`); operator uses the API key |

**Principal token contract (`multi` only):**

- Requires `DIFFMAGIC_SESSION_SECRET`. TTL defaults to 30 days (`DIFFMAGIC_PRINCIPAL_TTL_SEC`).
- A new client with **no** credential may receive a token on the first `POST /api/runs` only (also `Set-Cookie: diffmagic_principal=…`).
- A supplied malformed, invalid, or **expired** token is rejected with `401`; the server never silently mints a replacement on that request.
- Duplicate `principal_cookie_name` values are rejected, including across multiple `Cookie` header fields (identical duplicates included). The operator API key must not be sent as a principal cookie; use `Authorization: Bearer` for operator access.
- Tokens are stateless HMAC bearers: there is no per-token revocation; losing a token loses access to that principal's runs unless you use the operator key.
- Rotating `DIFFMAGIC_SESSION_SECRET` invalidates all outstanding principal tokens.
- No refresh endpoint in Phase A; re-authenticate by obtaining a new principal on a later `POST` when no valid token is sent.
- The operator API key is administrative (all runs). It is never returned in responses and must not be stored as a principal token.

Legacy jobs and on-disk runs without trustworthy `principal_id` metadata are **operator-only** in `multi`.

## Public repository admission and credential isolation

In `multi` mode, `POST /api/runs` admits only repositories whose unauthenticated GitHub repository metadata confirms `private: false` and, when supplied, `visibility: "public"`. The check runs before enqueue and is repeated by the worker before commit resolution and again immediately before launching the pipeline. A repository that becomes private or unavailable after enqueue fails closed.

Private, unknown, rate-limited, unavailable, malformed, redirected, and timed-out metadata requests return the same generic client error: `400 Repository is not available for anonymous analysis`. Server structured logs retain only a sanitized reason code (`visibility_denied`, `rate_limited`, `upstream_outage`, `timeout`, `malformed_response`, `redirect_rejected`, or `malformed_repository`); upstream response bodies and credentials are not logged. Admission metadata requests have an 8-second timeout and send no Authorization header.

Multi-mode Git operations use a separate `multi-public` repository cache. Git subprocesses receive a sanitized environment: all `GIT_*` variables are dropped and only a minimal safe subset is restored; ambient `GITHUB_*` / `GH_*` credentials (including `GITHUB_PAT`), proxy variables, `NETRC`, and SSH agent/command overrides are removed; system/global Git configuration is redirected to `/dev/null`; terminal prompting is disabled; askpass is forced to `/bin/false`; credential helpers are cleared per invocation; `core.hooksPath` points at a non-existent path; and cached clones are scrubbed to remove credential helpers, includes, URL rewrites, proxy/extra-header/netrc settings, credential-bearing remotes, `core.hooksPath`, and executable hook scripts. The materializer uses the same isolation policy. Per-file GitHub source fallback omits server credentials in multi mode and accepts only `api.github.com` and `raw.githubusercontent.com` URLs without following HTTP redirects. Local/operator modes retain their existing credential and cache behavior.

This is public-repository admission only; it does not enable private-repository access or GitHub App authentication.

| Endpoint | Default | Override |
|---|---|---|
| `POST /api/runs` | Mode-specific (see above) | always when key set in `local`/`operator` |
| `DELETE /api/runs/{id}` | Same write authorization and run ownership policy as other mutations | operator key in `operator`; owning principal or operator in `multi` |
| `GET /api/*` | Mode-specific | `DIFFMAGIC_GET_REQUIRES_API_KEY=1` in `operator` |
| `GET /healthz` | Public | no auth |

`/api/config` reports `auth_mode`, `auth_required_post`, `auth_required_get`, `operator_key_configured`, and `principal_cookie_name`.

## Rate limiting and queue

| Response | Meaning |
|---|---|
| `429` | Per-client IP token bucket exceeded (`DIFFMAGIC_RATE_LIMIT_*`) |
| `503` | Queue full (`DIFFMAGIC_MAX_QUEUE_LENGTH`) |

Dedupe: identical normalized `(repo, before_sha, after_sha)` returns the existing **done** run with `"cached": true` and HTTP `200` instead of re-running.

### `POST /api/runs` body

| Field | Required | Notes |
|---|---|---|
| `repo_url` | yes* | `OWNER/REPO`, `https://github.com/OWNER/REPO`, a `…/commit/SHA` URL, or a `…/compare/before...after` URL |
| `before` | no | Before commit SHA; omit when `after` or `commit` is set to infer the parent |
| `after` | no | After commit SHA; omit when only `before` is set to infer the next commit on the default branch |
| `commit` | no | Alias for a single **after** SHA (`after` wins if both are set) |

Server-side git in `/cache/repos` resolves short SHAs and fills missing ends:

- **After only** (or `commit` only): `before = after^` (first parent). Root commits return `400`.
- **Before only**: `after` = first commit on `origin/<default>` after `before`. If `before` is branch tip or not on that branch, returns `400` with a clear error.

Responses include full 40-character `before` / `after` and optional `sha_resolution: { inferred: ["before"|"after"], notes: [...] }`.

## Local source uploads (`/api/uploads`)

Instead of a GitHub repository, a run can diff two uploaded source trees (LHS/RHS). Uploads are staged first and enqueued on finalization; the run then goes through the same bounded run queue and worker pool as repository runs, but skips GitHub admission, SHA resolution and dedupe. Each side is either one ZIP archive or a set of individual files.

Upload ids are opaque 24-character hex strings (`[0-9a-f]{24}`). They are **not** credentials: every route is owner-checked like a run. In `multi` mode a session belongs to the principal that created it (operator key sees all); a client with no credential gets a principal token on `POST /api/uploads` (also `Set-Cookie: diffmagic_principal=…`).

### Routes

| Method and path | Body | Success |
|---|---|---|
| `POST /api/uploads` | JSON `{"inputs": {"lhs": {"mode": "files"\|"archive"}, "rhs": {"mode": "files"\|"archive"}}}` | `201` session state (`upload_id`, `status`, `source_id`, `run_id`, `created_at`, `expires_at`, `inputs`, `limits`) |
| `GET /api/uploads/{id}` | — | `200` session state |
| `PUT /api/uploads/{id}/{lhs\|rhs}/archive` | Raw ZIP bytes | `200` session state |
| `PUT /api/uploads/{id}/{lhs\|rhs}/files/{path}` | Raw file bytes | `200` session state |
| `POST /api/uploads/{id}/finalize` | — | `202` `{"run_id", "status": "finalized", "upload_id", "run"}` |

`{path}` is URL-decoded exactly once and must be a safe relative POSIX path (no absolute path, `..`, backslash, NUL, or empty component). `PUT` requires `Content-Length`; the body is streamed and never buffered whole in memory after the header.

The JSON create body is capped at 65,536 bytes. `GET /api/runs/{id}/files/{path}?ref=lhs|rhs` reads an upload run's source, answering with `X-Diffmagic-Source: upload` (repository runs keep `cache`/`github`).

### Status and errors

Session `status`: `created` → `uploading` → (`validating` → `validated`) → `finalized`. Repeated finalize of a finalized session returns its existing run (idempotent; one run per upload session). A finalized session's inputs stay on disk while its run directory exists.

| Status | Meaning |
|---|---|
| `400` | Invalid JSON, mode, or relative path; empty upload; invalid/unsafe ZIP entry (including duplicate paths, file/directory conflicts, case-fold collisions, traversal, symlinks or unsupported compression); or archive validation failure |
| `401` / `403` | Missing or invalid principal / `POST` runs disabled (`DIFFMAGIC_ALLOW_POST_RUNS=0`) |
| `404` | Unknown upload id, or not owned by this principal |
| `409` | Session is not active/already finalized; wrong upload mode for the route; archive already uploaded; or a file-mode path is already present / conflicts with an existing path |
| `410` | Upload session expired |
| `411` | `PUT` without `Content-Length` |
| `413` | A request, file, archive, extracted-side, file-count or archive-entry limit is exceeded |
| `429` | Rate limit, or too many active sessions for this owner |
| `503` | Queue full, or could not allocate an upload id |

Archives are fail-closed: path traversal, absolute paths, symlinks, duplicate entries, unsupported compression, excessive entry count and compression-ratio bombs are rejected before anything is extracted.

### Limits and expiration

Defaults (each overridable with the environment variable):

| Limit | Default | Variable |
|---|---|---|
| HTTP request body / per-file PUT | 100 MiB | `DIFFMAGIC_UPLOAD_MAX_REQUEST_BYTES` |
| ZIP per side | 50 MiB | `DIFFMAGIC_UPLOAD_MAX_ARCHIVE_BYTES` |
| Extracted bytes per side | 200 MiB | `DIFFMAGIC_UPLOAD_MAX_EXTRACTED_BYTES` |
| Files per side | 1000 | `DIFFMAGIC_UPLOAD_MAX_FILES` |
| One file | 20 MiB | `DIFFMAGIC_UPLOAD_MAX_FILE_BYTES` |
| Session TTL | 7200 s (2 h) | `DIFFMAGIC_UPLOAD_TTL_SEC` |
| Active sessions per owner | 3 | `DIFFMAGIC_UPLOAD_MAX_ACTIVE_SESSIONS` |
| Archive entries | 4000 | `DIFFMAGIC_UPLOAD_MAX_ARCHIVE_ENTRIES` |
| Compression ratio | 200 | `DIFFMAGIC_UPLOAD_MAX_COMPRESSION_RATIO` |

Sessions live under `/data/.uploads/{id}/` (excluded from run discovery and retention); expired sessions are cleaned up on later upload activity, and queued/running runs keep their inputs.

## OpenAPI 3.0 (subset)

```yaml
openapi: 3.0.3
info:
  title: Diffmagic Docker local API
  version: "3"
paths:
  /healthz:
    get:
      summary: Liveness and queue depth
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                properties:
                  status: { type: string, enum: [ok] }
                  queue_active: { type: integer }
                  post_enabled: { type: boolean }
  /api/config:
    get:
      summary: Server mode and capabilities
  /api/runs:
    get:
      summary: List completed runs and active queued/running jobs
    post:
      summary: Enqueue a public GitHub diff run
      security:
        - bearerAuth: []
      responses:
        "200": { description: Cached existing run (cached=true) }
        "202": { description: New job accepted }
        "400": { description: Validation error }
        "401": { description: Missing or invalid API key }
        "403": { description: POST disabled }
        "429": { description: Rate limit }
        "503": { description: Queue full }
  /api/runs/{id}:
    get:
      summary: Job or completed run status
    delete:
      summary: Delete one finished run (artifacts, job record, dedupe entry)
      description: |
        Removes the run directory, its artifact ZIP, the `.jobs` record/log and any dedupe
        entry pointing at it, then returns `{"deleted": "<id>", "freed_bytes": N}`.
        A run that is `queued`, `resolving` or `running` returns `409`; an unknown id
        returns `404`. Deletion is permanent.
      security:
        - bearerAuth: []
      responses:
        "200": { description: Run deleted }
        "400": { description: Invalid run id }
        "401": { description: Missing or invalid write credential }
        "404": { description: Unknown run id or run not visible to this principal }
        "409": { description: Run is queued, resolving or running }
  /api/runs/{id}/pipeline:
    get:
      summary: Step timings and captured logs for one run (?tail=BYTES)
  /api/runs/{id}/artifact.zip:
    get:
      summary: Download artifact ZIP
  /api/runs/{id}/files/{path}:
    get:
      summary: Source file at commit (?ref=SHA); git cache first, then that one file from GitHub
  /api/uploads:
    post:
      summary: Create a staged LHS/RHS upload session (JSON inputs.mode)
      responses:
        "201": { description: Upload session created }
        "400": { description: Invalid body or mode }
        "429": { description: Rate limit or too many active sessions }
  /api/uploads/{id}:
    get:
      summary: Upload session state (owner-checked)
  /api/uploads/{id}/{side}/archive:
    put:
      summary: Upload one ZIP archive for side lhs|rhs (raw body, Content-Length required)
      responses:
        "200": { description: Archive stored }
        "409": { description: Side is in files mode or already uploaded }
        "413": { description: Limit exceeded }
  /api/uploads/{id}/{side}/files/{path}:
    put:
      summary: Upload one file for side lhs|rhs (raw body, path URL-decoded once)
  /api/uploads/{id}/finalize:
    post:
      summary: Validate, extract, enqueue the run and return 202 with run_id
      description: |
        Reads the run's pinned revision. The local repository cache is tried first; if it
        cannot serve the file, exactly one file is fetched from GitHub at the same commit
        (GITHUB_TOKEN/GH_TOKEN optional; DIFFMAGIC_GITHUB_FETCH=0 disables). The response
        carries `X-Diffmagic-Source: cache|github`.
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
```

## Status values

| status | Meaning |
|---|---|
| `queued` | Accepted; waiting for worker |
| `resolving` | Worker is fetching git history / inferring missing before or after SHAs |
| `running` | `diffmagic run` in progress |
| `done` | Artifact under `/data/{id}/` |
| `failed` | Non-zero exit, timeout, or interrupted restart |

Jobs persist under `/data/.jobs/*.json`. **Running** jobs are marked **failed** on serve restart.

## Pipeline timings and logs

Each `diffmagic run` writes `/data/{id}/timings.json` (step name, `started_ms`,
`ended_ms`, `duration_ms`, `status`, plus `total_ms`) next to the artifact; a
failed run still leaves the steps recorded so far. When the image was built with
the instrumentation overlay (`INSTRUMENTATION=on`, the default), the same
directory also holds `timings_detail.jsonl`: one JSON event per stage or per
file (`lang`, `name`, `dur_ns`, `scope`, `attrs`), written by the Java, Rust,
shell and Python stages. `GET /api/runs/{id}/pipeline` summarises the detail
file; the files themselves are read through the MCP `get_file` tool. Returns:

```json
{
  "run_id": "…", "status": "done", "total_ms": 254000,
  "steps": [{"name": "materialize", "duration_ms": 41000, "status": "ok"}],
  "timings_available": true,
  "timings_detail": {
    "available": true,
    "path": "timings_detail.jsonl",
    "events": 59,
    "languages": ["java", "python", "rust", "shell"],
    "by_name": {"jdt.batch_parse": 2, "difft.process": 2, "file.diff": 3}
  },
  "logs": {
    "run": {"bytes": 91234, "returned_bytes": 91234, "truncated": false, "text": "…"},
    "output": {"bytes": 512, "returned_bytes": 512, "truncated": false, "text": "…"}
  }
}
```

`timings_detail` is `{"available": false}` when the run predates the
instrumentation overlay or the file is missing; otherwise `by_name` counts
events per event name and `languages` lists the writers that reported. The
events themselves come from MCP `get_file("timings_detail.jsonl")`, which slices
with `offset`/`max_bytes` like any other run-level file.

`logs.run` is the job log (`/data/.jobs/{id}.log`, clone + Maven output);
`logs.output` is the artifact's `outputs/log.txt` when present. `?tail=BYTES`
(1024–4194304, default 262144) caps each log, keeping its end. The local viewer
opens this payload from the report header ("Pipeline" button).

## Environment

| Name | Default | Effect |
|---|---|---|
| `DIFFMAGIC_AUTH_MODE` | inferred (`operator` with key, else `local`) | `local`, `operator`, or `multi`; `multi` requires a session secret and enables public-only admission |
| `DIFFMAGIC_SESSION_SECRET` | (unset) | Required in `multi`; rotating it invalidates all outstanding principal tokens |
| `DIFFMAGIC_API_KEY` | (unset) | Bearer token for protected routes |
| `DIFFMAGIC_GET_REQUIRES_API_KEY` | `0` | When `1` and key set, all `GET /api/*` need Bearer |
| `DIFFMAGIC_ALLOW_POST_RUNS` | `1` | `0` disables `POST /api/runs` |
| `DIFFMAGIC_RUN_TIMEOUT_SEC` | `7200` | Per-run subprocess timeout |
| `DIFFMAGIC_MAX_QUEUE_LENGTH` | `32` | Max queued+running jobs |
| `DIFFMAGIC_MAX_PARALLEL_RUNS` | `4` | Max runs executing at once (worker threads) |
| `DIFFMAGIC_RATE_LIMIT_POST_PER_MIN` | `6` | POST token bucket rate (`0` disables) |
| `DIFFMAGIC_RATE_LIMIT_BURST` | `3` | Burst capacity |
| `DIFFMAGIC_MAX_RUNS` | `0` | Retention: max artifact dirs (`0` = unlimited) |
| `DIFFMAGIC_MAX_DATA_BYTES` | `0` | Retention: max `/data` size |
| `DIFFMAGIC_MAX_RUN_AGE_SEC` | `0` | Retention: delete runs older than this |
| `DIFFMAGIC_MAX_REPO_BYTES` | `0` | Max `.git` size per cached repo (`0` = unlimited) |
| `DIFFMAGIC_MATERIALIZER` | `auto` | `auto`: API changed-files with a GitHub token, else `.diff` + raw downloads; falls back to git. `api`/`diff`/`git` force one |
| `DIFFMAGIC_MATERIALIZE_WORKERS` | `16` | Concurrent blob downloads (1-64) |
| `DIFFMAGIC_REPO_CACHE` | `/cache/repos` | Git clone cache |
| `DIFFMAGIC_STRUCTURED_LOGS` | `1` | JSON lines on stderr for access/events |

## MCP

Streamable HTTP at `/mcp` when `diffmagic serve` runs with `DIFFMAGIC_MCP_HTTP=1` (default). Bearer auth applies when `DIFFMAGIC_API_KEY` is set. Tool list: [MCP.md](MCP.md).
