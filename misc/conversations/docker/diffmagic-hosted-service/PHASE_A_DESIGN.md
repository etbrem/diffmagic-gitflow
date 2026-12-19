# Phase A implementation design (public multi-tenant MVP)

**Status:** DESIGN reference for Phase A; **A1 (principal identity / run ownership) owner-accepted** on `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` (review base `54175651691e33ecaeedb831a350b38d1443195e`, code HEAD `7d1a7de5edaf1d0e486d557fcb758a7fd8ebe14e`, E-010 evidence; acceptance recorded 2026-12-19). A1 remains unmerged. **A2 admission** is in progress on fresh branch `cursor/lin-22-phase-a2-public-repository-admission-and-credential-isolation`; initial implementation now exists in `repo_admission.py`, `git_security.py`, `api_service.py`, `run_queue.py`, `repo_git.py`, `github_source.py`, and `materialize-public-git.py`. See [PROGRESS.md](PROGRESS.md); implementation is not yet validated.  
**Audited base (`main`):** `e3e5c1526f15ed0a45f4052efada817b0b94fbe4`  
**A1 review base:** `54175651691e33ecaeedb831a350b38d1443195e`

Extends [AUDIT.md](AUDIT.md) Phase A with **public-only admission** and **global-token disable** in `multi` mode. No GitHub App, no private-repo product path.

## Goals

1. Bound anonymous (and operator) tenants by **principal ownership** on every run-derived surface.
2. In `multi` mode, admit only **verified public** GitHub repositories and never use `GITHUB_TOKEN`/`GH_TOKEN` on per-request fetch, materialization, or pipeline subprocess paths.
3. Preserve **local** and **operator** behavior by default (no env change → same semantics as today).

## Auth modes (`DIFFMAGIC_AUTH_MODE`)

| Mode | Default when unset? | API key | Principals | Run visibility | Global `GITHUB_TOKEN` |
|---|---|---|---|---|---|
| `local` | **Yes** if no `DIFFMAGIC_API_KEY` | Optional; POST only if set (today) | None; shared disk | All runs on server | Allowed (today) |
| `operator` | **Yes** if `DIFFMAGIC_API_KEY` set | Required for POST; GET optional (`DIFFMAGIC_GET_REQUIRES_API_KEY`) | Single implicit operator | All runs | Allowed (today) |
| `multi` | **No** — must set explicitly | Optional **operator override** (see below) | Required per client | Own runs only (+ operator) | **Forbidden** (stripped + ignored) |

**Inference (backward compatible):** if `DIFFMAGIC_AUTH_MODE` unset → `operator` when `DIFFMAGIC_API_KEY` non-empty, else `local`. Document in `server_config.py` + `docker/README.md`. Setting `multi` without `DIFFMAGIC_SESSION_SECRET` → fail fast at `ApiService`/`serve` startup.

**Operator override in `multi`:** valid `Authorization: Bearer <DIFFMAGIC_API_KEY>` maps to principal `operator` with `scope=all_runs` (list/read/write any run). Anonymous principals never escalate via run id. Precedence: API key checked first; if match, operator principal; else require principal credential.

## Central policy (single choke point)

New module `docker/access_policy.py` (name tentative), wired from `ApiService` and `serve.Handler`:

| Symbol | Responsibility |
|---|---|
| `AuthMode` | Enum from `ServerConfig.auth_mode` |
| `Principal` | `id`, `kind` (`anonymous` \| `operator`), `scope` |
| `RequestContext` | `client_ip`, `bearer_api_key`, `principal_bearer`, cookies |
| `resolve_principal(ctx) -> Principal` | Mode-aware resolution |
| `authorize_run(principal, run_id) -> None` | Raises `ApiError(404)` on miss (no 403 leak) |
| `admit_public_repository(slug, *, phase) -> Admission` | Visibility gate; `phase` ∈ `enqueue`, `execute` |

`ApiService` gains internal `_principal` set per request (or passed into methods). **All** run reads go through `authorize_run` before `resolve_run` / queue get.

**serve.py:** `Handler` builds `RequestContext` once per request; passes to `ApiService.bind_request(ctx)` or method args. **`GET .../artifact.zip`** must call `api.send_artifact_zip(run_id)` (new) instead of open zip directly.

**mcp_server.py:** HTTP tools already call `_authorize` → extend to `resolve_principal` + run authorization on every tool and **both resources** (`run_manifest`, `run_artifact_zip` currently **skip** `_authorize` — fix). Stdio: allowed only when `auth_mode == local` and `DIFFMAGIC_MCP_STDIO_ALLOW` default true in local; **false** in `operator`/`multi`. `serve` already binds MCP HTTP to `127.0.0.1`; in `multi`, proxy `/mcp` requires principal or API key same as REST.

## Principal lifecycle and transport

**Safe default:** signed opaque bearer, **not** run id.

- **Mint:** on first `POST /api/runs` in `multi` without valid principal credential → generate `principal_id` (uuid4), issue `principal_token` = HMAC-SHA256(secret, `v1|principal_id|exp`) base64url.
- **Browser REST:** `Set-Cookie: diffmagic_principal=<token>; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=<TTL>`.
- **POST response (multi):** include `principal_token` and `principal_expires_at` once (for clients that cannot store cookies).
- **Subsequent REST:** cookie **or** `Authorization: Bearer <principal_token>` (distinguish from API key: API key matches `DIFFMAGIC_API_KEY` exactly on **Authorization** → operator; else interpret as principal token). Duplicate principal cookie names in one header are rejected; the API key must not be sent as the principal cookie.
- **HTTP MCP:** same `Authorization` header; **no cookie assumption**.
- **Rotation:** invalid, malformed, expired, or ambiguous supplied principal credentials are rejected with `401` (no silent re-mint on that request). Fresh principals are obtained only on a later `POST /api/runs` when no valid credential is sent. Optional `POST /api/session/refresh` — **defer**; TTL default 30d (`DIFFMAGIC_PRINCIPAL_TTL_SEC`).
- **Storage:** stateless signed tokens only for Phase A; optional `.principals/<uuid>.json` audit stub deferred.

**Never:** use `run_id` as bearer. Run ids remain capability **only after** `authorize_run` passes.

## Public-only repository admission (`multi` only)

New `docker/repo_admission.py`:

| Symbol | Behavior |
|---|---|
| `canonicalize_slug(repo_url) -> str` | Delegate `run_queue.normalize_public_repo` |
| `fetch_repo_metadata_unauthenticated(slug) -> RepoMeta` | `GET /repos/{slug}` via stdlib; **no** `_token()` |
| `classify_public(meta) -> bool` | True only if `private is False` and `visibility == "public"` (GitHub API); if `visibility` absent, `private is False` sufficient |
| `admit_public_repository(slug, phase)` | Fail closed with a sanitized `AdmissionError`; `ApiService` maps it to generic `ApiError(400, "Repository is not available for anonymous analysis")` |

**When:**

1. **`enqueue`** — `ApiService.start_run` → after normalize, before `RunQueue.enqueue`.
2. **`execute`** — `RunQueue._execute` → before `coalesce_run_shas` and again immediately before launching the pipeline subprocess (TOCTOU mitigation).

**Redirects:** only accept `https://github.com/OWNER/REPO` or `OWNER/REPO` (existing); no follow of arbitrary redirects in admission HTTP client (single GET to api.github.com).

**local/operator:** skip admission (operator accepts same URLs as today); optional warning log if metadata says private and clone fails.

## Disable global token (`multi` only)

| Location | Change |
|---|---|
| `github_source._token()` | Read `DIFFMAGIC_AUTH_MODE`; return `None` in `multi` while preserving local/operator token behavior |
| `ApiService` / `github_source` | Source fallback omits global GitHub token headers in `multi` |
| `ApiService.git_show_file` | Uses the isolated multi cache and sanitized Git subprocess environment |
| `run_queue.RunQueue._execute` | Rechecks public visibility before resolution and immediately before pipeline launch; passes a sanitized Git environment to the pipeline subprocess |
| `repo_git.py` + `materialize-public-git.py` | Multi mode uses a separate `multi-public` cache, disables system/global Git config and credential helpers, removes local credential/include/URL-rewrite/extra-header settings, and resets `origin` to the canonical HTTPS GitHub URL |

**operator/local:** unchanged token behavior.

## State model

**`RunJob`** (`run_queue.py`) add optional fields (backward compatible JSON):

```json
{
  "principal_id": "uuid",
  "principal_kind": "anonymous"
}
```

Legacy jobs missing fields:

- `local` / `operator`: visible to all (unchanged).
- `multi`: visible only to **operator** API key; anonymous gets 404.

**Dedupe:** same principal + same `dedupe_key` returns cached job; cross-principal same SHAs create **separate** jobs (dedupe index key becomes `principal_id:slug:before:after` in `multi`).

## Request/response contract (REST)

**`POST /api/runs`** (`multi`, success 202):

- Request: optional `Authorization: Bearer <principal_token>`; body unchanged.
- Response adds: `principal_token` (if newly minted), `principal_expires_at`, `Set-Cookie` header.

**Errors (`multi`):**

- Private/unavailable repo: `400` + generic message (same for unknown vs private).
- Cross-tenant run read: `404` "Unknown run id".
- Rate limit: `429` (unchanged).

**`GET /api/config`:** expose `auth_mode`, `principal_cookie_name`, `operator_key_configured`, `public_admission_enforced`.

## Files / symbols to touch (implementation phase)

| File | Changes |
|---|---|
| `docker/server_config.py` | `auth_mode`, `session_secret`, `principal_ttl`, inference helper |
| `docker/access_policy.py` | **new** — principal + authorize_run + operator precedence |
| `docker/repo_admission.py` | **new** — GitHub metadata, admit_public_repository |
| `docker/principal_token.py` | **new** — sign/verify/HMAC |
| `docker/api_service.py` | bind request context; admission in `start_run`; authorize all getters; `send_artifact_zip`; semantic/MCP paths |
| `docker/run_queue.py` | persist principal fields; admission at execute; dedupe key; sanitized env |
| `docker/github_source.py` | mode-aware `_token()` |
| `docker/serve.py` | RequestContext; cookie parse/set on POST; delegate zip route |
| `docker/mcp_server.py` | principal on HTTP; `_authorize` on resources; stdio guard |
| `scripts/test-*.py` | see matrix below |
| `docker/API.md` | contract docs |

## Test matrix (new / extended)

| Test file | Case |
|---|---|
| `scripts/test-access-policy.py` (new) | principal sign/verify; expired rejected |
| `scripts/test-repo-admission.py` (new) | mock GitHub JSON: public ok; private/404/403 fail; no Authorization header |
| `scripts/test-api-hardening.py` | extend: default mode inference local vs operator |
| `scripts/test-multi-tenant.py` (new) | two principals; A cannot read B's run via REST get/zip/files/pipeline |
| `scripts/test-mcp-api.py` | HTTP: cross-principal tool calls 404; resources require auth; call `test_file_ranges_and_timing` from `main` |
| `scripts/test-mcp-multi.py` (new) | unauthenticated HTTP MCP denied in multi |
| `scripts/test-github-source.py` | multi mode: `_token()` None even if env set |
| `scripts/test-run-queue.py` | multi: dedupe scoped per principal |
| `scripts/test-run-queue-defer.py` | execute-phase re-admission called (mock) |
| `scripts/test-source-fallback.py` | multi: fetcher never receives token (mock env) |

**Compatibility:** `test_auth_and_get_results` unchanged under `operator` config; `local` without key lists all runs.

## Product decisions (recommended defaults)

| Decision | Recommendation |
|---|---|
| Operator API key in `multi` sees all runs | **Yes** — required for ops and legacy job access |
| Legacy jobs without `principal_id` in `multi` | Operator-only |
| Generic error for non-public repo | **Yes** — single 400 message |
| Admission API down | **Fail closed** — reject enqueue |
| TOCTOU repo goes private | Fail job at execute with `failed` + generic error |
| Principal token in POST body | **Yes** — enables MCP/CLI clients |
| Cookie name | `diffmagic_principal` |

## Out of scope (unchanged)

GitHub App, private repos, engine/report, Docker/CI, concurrency, viewer UX redesign.

## Review amendments — required before implementation

The following amendments are mandatory. They refine this document; where wording above conflicts, this section takes precedence.

### Principal token lifecycle
- A missing credential on a genuinely new browser/client may create a new anonymous principal.
- A supplied but invalid, malformed, expired, or unverifiable credential must be rejected; do not silently mint a replacement principal in that request.
- Document expiry, explicit renewal/re-authentication, lost-token behavior, and that losing a stateless token loses access to its runs unless a separate recovery mechanism is implemented.
- Stateless HMAC tokens cannot be individually revoked. Rotating DIFFMAGIC_SESSION_SECRET invalidates all outstanding principal tokens. State this operational consequence; do not imply per-token revocation.
- Keep the operator API key separate from principal tokens. It is an administrative credential with all-run access, must never be returned to or stored by ordinary clients, and must not be used as a principal token.

### Multi-mode Git credential isolation
Audit and test every ambient Git credential source, not only environment variables:
- GITHUB_TOKEN, GH_TOKEN, GIT_ASKPASS, SSH_ASKPASS, and related environment variables;
- system, global, and repository Git configuration;
- credential helpers, credential stores, credential caches, and configured askpass programs;
- URL-embedded credentials, Git URL rewrite rules, and credential-bearing remotes;
- subprocess environment, inherited config, and any alternate Git transport/fetch fallback.

Multi mode must prove that fetch/materialization/pipeline operations are unauthenticated public operations. Do not merely strip a short allowlist of environment variables and assume the boundary is secure.

### Legacy and orphaned data
In multi mode, jobs without trustworthy principal metadata and artifact/data directories without a corresponding trustworthy job record are operator-only. Never infer anonymous ownership from a run ID, directory name, or client-supplied identifier.

### MCP verification
The HTTP MCP authentication, every relevant tool, and both resources must be exercised with the declared MCP dependency installed at the documented version. A test skipped because MCP is unavailable is not passing coverage. Record the actual dependency version and test command.

### Operational diagnostics
Return generic client-facing responses for unknown/private/inaccessible repositories. In server-side structured diagnostics, preserve sanitized reason codes that distinguish at least visibility denial, GitHub rate limiting, upstream outage, timeout, and malformed response. Never log credentials or sensitive response bodies.


### A2 known limitations retained for owner decision

The current A2 implementation/review records two limitations that must remain visible in the security posture:

- **Ambient HTTP proxy configuration:** Python urllib clients used by anonymous repository admission and public-source retrieval may inherit process-level proxy variables. Git subprocess environment sanitization does not isolate these HTTP clients. A configured proxy may therefore receive anonymous requests, and proxy URL credentials may be exposed to that proxy. Do not interpret Git subprocess proxy-variable stripping as HTTP proxy isolation.
- **Git hook execution proof:** existing tests verify hook-path configuration and hardening, but do not yet run a real Git operation with a sentinel hook and prove the hook does not execute. This is a test-evidence gap; it is not a claim that the configured hook-disable mechanism is absent.

These are documented residual risks, not completed fixes. They require explicit owner acknowledgement as part of A2 acceptance and should be revisited in a subsequent security-hardening pass or sooner if the deployment threat model requires it.
