# Source audit: Diffmagic pipeline serving service

**Audited commit:** `e3e5c1526f15ed0a45f4052efada817b0b94fbe4` (`main`, 2026-12-18)  
**Scope:** Hosting/serving only; pipeline engine treated as `diffmagic run` dependency.  
**Method:** Trace `docker/serve.py`, `docker/api_service.py`, `docker/run_queue.py`, `docker/mcp_server.py`, supporting modules and `scripts/test-*.py`; reconcile with [ARCHITECTURE.md](ARCHITECTURE.md) proposals.

## Executive summary

The repository already ships a **single-container serving platform**: HTTP viewer + REST (`/api/*`) + streamable MCP (`/mcp`), backed by `ApiService`, a **single-worker persisted queue**, on-disk artifacts under `/data`, and a shared git cache under `DIFFMAGIC_REPO_CACHE`. Public GitHub repos can be submitted and executed **without OAuth** when `DIFFMAGIC_API_KEY` is unset.

Gaps versus [ARCHITECTURE.md](ARCHITECTURE.md) / hosted product requirements are concentrated in **multi-tenant isolation** (no anonymous principal; global run listing and run-id reads), **private-repository GitHub App auth** (not implemented in `docker/`), and **production ops** (graceful drain, cancellation, durable rate limits, visibility proofs). The serialized queue model is **implemented and tested**; concurrency is not required for the next hosting milestone unless load evidence says otherwise.

## Request path map

| Surface | Entry | Service layer | Queue / execution | Persistence |
|---|---|---|---|---|
| `POST /api/runs` | `serve.Handler.do_POST` → `ApiService.start_run` | Rate limit (`TokenBucketLimiter`), optional `DIFFMAGIC_API_KEY` | `RunQueue.enqueue` → worker `_execute` → `subprocess` `diffmagic run` | `.jobs/<id>.json`, `<data>/<id>/` artifacts |
| `GET /api/runs`, `GET /api/runs/{id}`, files, pipeline | `serve.Handler.do_GET` → `ApiService.*` | Optional GET API key; **no per-run ownership** | Reads queue job or `discover_runs` | Same |
| `GET /api/runs/{id}/artifact.zip` | `serve.Handler` (bypasses `ApiService` for zip bytes) | Same auth as other GET `/api/*` | `resolve_run` | On disk |
| `GET /api/runs/{id}/files/{path}` | `Handler` → `ApiService.read_source` | Manifest-driven repo + rev | Cache `git show` then `github_source.fetch_file` | Cache + optional GitHub API |
| MCP tools/resources | `mcp_server.build_mcp` → `ApiService` | HTTP: Bearer = API key; **stdio: no auth** | Same queue | Same |
| Health / config | `/healthz`, `/api/config` | `health_payload`, `config_payload` | Queue active count | N/A |

Static viewer: `serve.Handler` serves `app/` with path traversal checks (`..` rejected, resolved path under `app_root`).

## Status matrix (claims vs code)

Legend: **T** = covered by automated tests in `scripts/` (run on audit VM unless noted).

| Area | ARCHITECTURE / product claim | Code reality | Tests |
|---|---|---|---|
| Anonymous public submit | No sign-in for public repos | **Implemented:** `normalize_public_repo` (`run_queue.py`), unauthenticated `git clone` (`repo_git.ensure_repo_clone`), enqueue with no token | **T** `test-run-queue.py`, `test-api-hardening.py` |
| Public visibility proof | Server determines visibility; fail closed for private | **Partial:** Only `github.com` URL shape validation; **no** GitHub metadata visibility check before clone/fetch | **Missing** |
| Anonymous principal / run ownership | Opaque principal; run id not auth | **Missing:** Any client can `GET /api/runs/{id}` and download zip if id known; `list_runs` returns **all** runs | **Missing** (no negative cross-user test) |
| Optional API key (single-operator) | Shared secret for POST/optional GET | **Implemented:** `ServerConfig`, `ApiService.check_auth`, MCP HTTP `_authorize` | **T** `test-api-hardening.py`, `test-mcp-api.py` (MCP pkg optional) |
| GitHub App / private repos | User + installation; per-job credentials | **Not in `docker/` serving layer**; `github_source._token()` uses process-global `GITHUB_TOKEN`/`GH_TOKEN` only | N/A |
| Per-job credential resolution | No tokens in queue | **Implemented** for queue payloads (no secrets in `RunJob` JSON) | **T** (structure implicit) |
| Global token fallback | Legacy single-operator only | **Implemented but risky:** global token used for **any** `read_source` GitHub fallback if env set | **T** `test-source-fallback.py` (needs network or mocks) |
| Serialized queue | One job running/resolving at a time | **Implemented:** `_pick_next` in `run_queue.py` | **T** `test-run-queue.py` |
| Queue persistence + restart | Recover state | **Implemented:** load `.jobs/*.json`; `running`/`resolving` → `failed` with "Interrupted by server restart" | **T** `test-interrupted_marked_failed` in `test-api-hardening.py` |
| Queued job after restart | Resume | **Implemented:** `queued` jobs remain queued; worker restarts | Not explicitly tested |
| Dedupe / idempotency | Same repo+SHAs | **Implemented:** `dedupe_key`, `dedupe-index.json`, return existing `done` job | **T** `test-api-hardening.py` |
| Enqueue non-blocking git | POST returns before clone | **Implemented:** `needs_async_resolution` → worker `coalesce_run_shas` | **T** `test-run-queue-defer.py` |
| Rate limit / backpressure | Per-IP limits, queue cap | **Implemented:** POST rate limit by `client_ip`; `max_queue_length` → 503 | **T** token bucket + overflow tests |
| Run timeout | Kill hung pipeline | **Implemented:** `subprocess.run(..., timeout=)` → failed job | Not integration-tested |
| Job cancellation | — | **Missing:** no API; timeout only | — |
| Retention | Disk bounds | **Implemented:** `retention.apply_retention` after successful run | **T** `test-api-hardening.py` |
| REST/MCP shared layer | One `ApiService` | **Implemented** | **T** `test-mcp-api.py`, `test-semantic-report.py` |
| Source materialization | Cache-first, per-file fallback | **Implemented:** `ApiService.read_source`, `repo_git` clone/shallow fetch for SHA inference | **T** `test-repo-git-resolution.py` |
| SSRF / path safety | Restrict hosts and paths | **Partial:** github.com-only repo URLs; `safe_repo_relative_path`; static file sandbox | **T** path tests in `test-api-hardening.py` |
| Observability | Ops visibility | **Partial:** `request_log.log_event` when `DIFFMAGIC_STRUCTURED_LOGS=1`; job logs on disk | Manual |
| Graceful shutdown | Drain | **Partial:** `serve.main` SIGTERM/SIGINT → `server.shutdown()`; **does not** wait for active `diffmagic run` child | — |

## Security-focused findings

1. **Cross-principal read (blocker for public multi-tenant hosting).** `ApiService._list_runs` (`api_service.py`) enumerates all artifact directories and active jobs. `get_run`, `get_results`, MCP tools, and `GET .../artifact.zip` only require optional global API key, not run ownership. This contradicts D-003/D-008 proposals and acceptance tests in ARCHITECTURE §12.

2. **Run identifiers are guessable.** `RunQueue.enqueue` uses `uuid.uuid4().hex[:12]` (`run_queue.py`). Not aligned with "run IDs alone are not authorization" (D-003).

3. **Process-global GitHub token.** `github_source._token()` applies `GITHUB_TOKEN`/`GH_TOKEN` to all GitHub API/raw requests. In a multi-user deployment, a private-repo fetch attempt could succeed using the operator token without per-user authorization (violates D-007, D-012 intent).

4. **No server-side public/private classification.** Jobs accept any normalized `OWNER/REPO` on github.com. Private repos fail at clone/fetch with git/GitHub errors, not a uniform fail-closed auth response; error bodies may leak repo accessibility hints.

5. **MCP stdio trust boundary.** `mcp_server._authorize` skips auth when not on HTTP transport. Correct for local single-user; unsafe if stdio MCP is exposed in a shared host.

6. **ThreadingHTTPServer.** Concurrent requests while one pipeline runs: safe for queue (lock), but multiple large artifact reads run in parallel (resource consideration, not auth).

7. **Restart mid-run.** Jobs marked `failed` on startup; orphaned `diffmagic` child processes after hard kill are **not** addressed in code (low probability on container stop if PID1 signal only stops HTTP server).

## Gap matrix (production-hostable)

| ID | Gap | Class | Priority |
|---|---|---|---|
| G-01 | Anonymous principal + ownership on all read/list/MCP paths | Blocker | P0 |
| G-02 | GitHub App + session + private repo authorization (fail closed) | Blocker | P0 |
| G-03 | Server-side repository visibility check before enqueue/execute | Blocker | P0 |
| G-04 | Disable or gate global `GITHUB_TOKEN` in multi-user mode | Blocker | P0 |
| G-05 | Tests for cross-principal denial (REST + MCP + zip + source) | Blocker | P0 |
| G-06 | Product: anonymous session mechanism (cookie vs capability token) | Decision | P0 |
| G-07 | Graceful shutdown: drain or cancel in-flight pipeline on SIGTERM | Hardening | P1 |
| G-08 | Job cancellation API + subprocess tree cleanup | Hardening | P1 |
| G-09 | Durable rate limits / quota store (survive restart) | Hardening | P1 |
| G-10 | Stronger run ids or signed capability URLs | Hardening | P1 |
| G-11 | Metadata DB migration (sqlite) vs JSON job files | Optional | P2 |
| G-12 | Parallel workers | Optional | Defer (no evidence) |
| G-13 | Deploy/CI/backup runbooks | Ops (out of audit scope) | P2 |

## Minimal implementation plan

### Phase A — Public multi-tenant MVP (no private repos yet)

1. Introduce `resolve_principal(request)` (cookie or signed header) in `serve.Handler` / MCP HTTP; attach `principal_id` to `RunJob` persistence.
2. Filter `list_runs`, `get_run`, artifacts, source, semantic MCP tools by principal; default-deny without match.
3. Add regression tests mirroring ARCHITECTURE §12 first two bullets plus cross-user denial.
4. Document operator mode: `DIFFMAGIC_AUTH_MODE=local|operator|multi` (names TBD) preserving today's API-key-only behavior.

### Phase B — Private repositories

1. Integrate GitHub App OAuth + installation storage (reuse patterns from `misc/conversations/engineering/diffmagic-gitflow/` POC; **verify separately**).
2. `authorize_repository` before enqueue; worker resolves installation token at execution only.
3. Partition private cache namespaces; never use global token when `multi` mode (product decision G-04).

### Phase C — Production hardening

1. Shutdown hook: wait for worker or kill process group on timeout.
2. Optional `DELETE /api/runs/{id}` cancel for queued jobs.
3. Metrics export or documented log scrape fields.

## Product decisions (do not implement silently)

| Topic | Options | Notes |
|---|---|---|
| Anonymous session | HttpOnly cookie vs submission-time secret returned once | Affects UX and MCP clients |
| Public run listing | Per-principal only vs no global list | `list_runs` today is global |
| Multi-user + `GITHUB_TOKEN` | Forbid vs operator-only private bridge | Security vs migration |
| Private repo error shape | Generic 404 vs 401 | Anti-enumeration (D-012) |
| Revoked App access | Hide existing artifacts vs read-only vs delete | ARCHITECTURE §3 |

## Files inspected (primary)

`docker/serve.py`, `docker/api_service.py`, `docker/run_queue.py`, `docker/mcp_server.py`, `docker/server_config.py`, `docker/github_source.py`, `docker/repo_git.py`, `docker/run_discovery.py`, `docker/rate_limit.py`, `docker/retention.py`, `docker/semantic_report.py`, `docker/request_log.py`, `docker/mcp_http_proxy.py`, `docker/README.md`, `docker/API.md`, `docker/MCP.md`, `docker/entrypoint.sh`, `scripts/test-api-hardening.py`, `scripts/test-run-queue.py`, `scripts/test-run-queue-defer.py`, `scripts/test-mcp-api.py`, `scripts/test-semantic-report.py`, `scripts/test-repo-git-resolution.py`, `scripts/test-serve-pipeline.py`, `misc/conversations/docker/diffmagic-docker/README.md`, `PROGRESS.md`.

## Verification performed (audit VM)

```text
python3 scripts/test-api-hardening.py          # pass
python3 scripts/test-run-queue.py              # pass
python3 scripts/test-run-queue-defer.py        # pass
python3 scripts/test-mcp-api.py                # pass (MCP HTTP auth test skipped: mcp package missing)
python3 scripts/test-semantic-report.py        # pass (real-run test skipped)
python3 scripts/test-repo-git-resolution.py  # pass
```

`scripts/test-serve-discovery.py` / imports of `serve.py` require `pip install 'mcp==1.30.0'` (documented in image; not installed on audit VM). No live GitHub or full pipeline E2E run in this audit (read-only constraint).