# A1 cumulative review (independent)

| Field | Value |
|---|---|
| Review base | `54175651691e33ecaeedb831a350b38d1443195e` (`main`) |
| Code HEAD reviewed | `68ee637486169bb9e84b5a1f6f3ecbc642db4ec9` |
| Evidence commit | `b538c2c` — committed [E008-test-transcript.txt](E008-test-transcript.txt) (`git_head` = code `68ee637` above); supersedes `47af257` / `7c8fe4a` transcript with queue thread noise |
| Cumulative review doc commits | `7d950d4` — 27-path diff inventory (`EVIDENCE.md` + this file); `b093de1` — report header pin (branch tip) |
| Branch | `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` |
| Not inspected live | Docker image build, public-network deployment, TLS termination, real `DIFFMAGIC_DATA` archive runs |

### Review method and coverage (not a line-by-line audit of every hunk)

- **Diff inventory:** Full `git diff --stat` and path list from review base through code HEAD (`27` paths: ten `docker/*`, seven `scripts/*` A1 tests/fixtures, ten `misc/conversations/docker/diffmagic-hosted-service/*` docs including this report and E008 transcript).
- **Source reviewed (read in depth, security-relevant paths):** `docker/access_policy.py`, `docker/http_credentials.py`, `docker/principal_token.py`, `docker/request_scope.py`, `docker/run_queue.py` (including load/active-list and `shutdown_and_join`), `docker/api_service.py` (principal scope, list/authorize/source/queue paths), `docker/mcp_server.py` (scope wrappers), `docker/serve.py` (handler auth + `/mcp` proxy; not every static asset route), `docker/server_config.py`.
- **Tests reviewed (read + executed via E008):** `scripts/test-access-policy.py`, `scripts/test-a1-http-security.py`, `scripts/test-a1-concurrency.py`, `scripts/test-multi-tenant.py`, `scripts/test-mcp-api.py`, `scripts/test-mcp-multi.py`, `scripts/test-api-hardening.py`, `scripts/test-serve-pipeline.py`, `scripts/test-semantic-report.py`, `scripts/test_a1_fixtures.py` (fixture semantics only).
- **Docs-only review:** `misc/conversations/docker/diffmagic-hosted-service/*` (EVIDENCE, PROGRESS, API cross-checks); consistency with code claims, not a second code audit.
- **Not independently traced:** Every `api_service` method and artifact edge case; full `run_queue` worker execution/`subprocess` paths in production; `serve.py` graceful shutdown wiring for `RunQueue` (new `shutdown_and_join` exists but is not hooked from `serve` in this branch); Docker/compose deploy.
- **Execution evidence:** Verbatim nine-command transcript [E008-test-transcript.txt](E008-test-transcript.txt) at code HEAD above (Python 3.12.3, mcp 1.30.0).

## Scope and unrelated work

The cumulative diff touches **27 paths** (verified `git diff --name-only` review base → code HEAD `68ee637`): **10** `docker/*` modules (incl. `API.md`), **7** `scripts/*` A1 tests/fixtures, **10** hosted-service files under `misc/conversations/docker/diffmagic-hosted-service/` (`A1_CUMULATIVE_REVIEW.md`, `AUDIT.md`, `E008-test-transcript.txt`, `EVIDENCE.md`, `INDEX.md`, `NEXT_PROMPT`, `PHASE_A_DESIGN.md`, `PROGRESS.md`, `README.md`, `TRACKING.md`). There is **no** ZIP planning branch change, A2 admission logic, deployment manifests, or CI workflow edits in this diff. Audit branch `cursor/hosted-service-audit-606f` is referenced in docs only.

## Source — principal identity and request scope

`docker/request_scope.py` binds `ResolvedPrincipal` in a **contextvar** for the duration of each REST/MCP request (`principal_scope`, lines 20–31). `ApiService.principal_scope` (`api_service.py` ~112–118) is the service entry point; handlers must not stash principals on shared `ApiService` fields. This addresses cross-thread leakage that an earlier revision risked.

`docker/access_policy.py` centralizes modes (`local` / `operator` / `multi`), token verification, mint rules, and run authorization (`resolve_principal` ~165+, `authorize_run_access` ~251+). Multi-mode rejects malformed `Authorization`/cookie before mint (`authorization_malformed`, `principal_cookie_malformed` ~200–201). Operator API key remains distinct from anonymous principal tokens.

`docker/http_credentials.py` parses HTTP credentials once for REST (`serve.Handler._request_context`) and MCP streamable HTTP (`mcp_server._http_request_context`), distinguishing absent vs malformed bearer headers.

`docker/principal_token.py` implements HMAC URL-safe tokens with strict base64url canonicalization on verify.

## Source — run ownership metadata

Trusted anonymous ownership requires `principal_kind == anonymous`, UUID `principal_id`, and **job file stem == record `id`** (`_trusted_job_record`, `access_policy.py` ~96–108). Disk listing for anonymous principals uses `list_trusted_job_run_ids` (glob + `_trusted_job_record`); it does not call `discover_runs` for anonymous multi-mode listing (`api_service._list_runs_multi_anonymous` ~788+).

Legacy jobs without trustworthy metadata return no owner; `authorize_run_access` yields **404** for anonymous principals (tests `test_legacy_run_operator_only_in_multi`, malformed metadata cases).

## Queue persistence, load, recovery, active listing

`RunQueue._load_jobs_from_disk` (`run_queue.py` ~198–211) loads a `.jobs/*.json` file only when `validate_run_id(path.stem)` and `job.id == path.stem`, preventing a mismatched filename from occupying another run’s in-memory slot.

`list_active_for_principal` (~402+) filters with `trusted_anonymous_owner(self.data_root, job.id)`, re-reading the canonical `.jobs/{id}.json` rather than trusting only in-memory `principal_id` fields.

`shutdown_and_join` (~240+) sets `_shutdown`, wakes the worker, and joins the `diffmagic-run-queue` thread. HTTP security harnesses and access-policy queue unit tests call this before deleting temp data dirs so workers do not race `TemporaryDirectory` cleanup (prior E008 at `7c8fe4a` showed `FileNotFoundError` in stderr while tests still exited 0).

`_recover_interrupted` (~214+) marks jobs that were `running`/`resolving` at startup as **failed** (“Interrupted by server restart”). Active-listing tests use `queued` status to avoid this recovery path; operationally, a restart clears false “running” state but does not replay worker execution (pre-existing single-worker design).

## REST surface

`serve.Handler` wraps `/api/runs` POST with `allow_mint=True` and GET routes with `allow_mint=False` (~148, ~186). Artifact zip, pipeline, and source routes delegate to `ApiService` after principal scope. Source route ordering is tested so `resolve_run` is not invoked before authorization (`test_rest_cross_principal_and_source_order`).

`/mcp` is reverse-proxied (`_proxy_mcp`, ~113+) with headers (including `Authorization` and `Cookie`) forwarded to the streamable HTTP MCP listener.

`server_config.py` fails fast on invalid `DIFFMAGIC_AUTH_MODE` (tested).

## MCP tools and resources

`mcp_server.build_mcp` wraps every tool and both resources in `_mcp_scope` → `principal_scope` (~66+). Errors surface as JSON `ApiError` payloads via `ToolError` / `ResourceError` patterns consistent with FastMCP 1.30.0.

HTTP integration tests exercise **all** run-derived tools in `RUN_DERIVED_TOOL_CASES`, both resources, sidecar port and REST `/mcp` proxy, bearer and cookie principals, concurrent cross-principal reads, and strict parsers for tool (`_parse_mcp_tool_json`) and resource (`_resource_error_code` → `McpError.error.message` only).

## Compatibility — local / operator

Unset `DIFFMAGIC_AUTH_MODE` infers operator when API key present, else local (`test_mode_inference`). Operator bearer bypasses per-run ownership; tests confirm operator sees legacy job metadata denied to anonymous principals.

`DIFFMAGIC_ALLOW_POST_RUNS=0` paths remain; multi-mode POST enqueue tests use explicit `allow_post_runs=True` in harness config only.

## Tests — quality and coverage limits

| Area | Evidence |
|---|---|
| Policy unit tests | `scripts/test-access-policy.py` — tokens, conflicts, forged job stem, queue overwrite, invalid filename |
| Concurrency | `scripts/test-a1-concurrency.py` — two-thread isolation |
| HTTP + MCP transport | `scripts/test-a1-http-security.py` — REST, streamable HTTP, proxy, parsers |
| Service-layer denial | `scripts/test-multi-tenant.py` |
| MCP API / delegate | `scripts/test-mcp-api.py`, `scripts/test-mcp-multi.py` |
| Regressions | `scripts/test-api-hardening.py`, `scripts/test-serve-pipeline.py` |
| Semantic report | `scripts/test-semantic-report.py` — fixture path only; real-run skipped without `DIFFMAGIC_DATA` |

Executed transcript with **verbatim stdout/stderr** for all nine E-007 commands: [E008-test-transcript.txt](E008-test-transcript.txt) (recorded at HEAD above).

## Documentation

`docker/API.md` documents auth modes and principal token lifecycle. Hosted-service `EVIDENCE.md` ledger entries E-003–E-008 trace implementation and verification history. `PROGRESS.md` / `NEXT_PROMPT` state **owner acceptance pending** and forbid A2/ZIP without sign-off.

## Remaining findings (post–68ee637)

| Severity | Location | Finding |
|---|---|---|
| Low | `scripts/test-a1-http-security.py` ~244–250 (`_assert_auth_error_payload`) | Malformed **401** MCP auth tests still accept nested `"code": 401` substring inside error text; not used for cross-principal 404 proofs. |
| Low | `scripts/test-a1-http-security.py` `HttpHarness` + `_fixture_source_fetcher` | `get_source` owner-success uses injected bytes, not a real git cache checkout under `DIFFMAGIC_REPO_CACHE`. |
| Low | `scripts/test-a1-http-security.py` | Malformed `Authorization: Bearer ` not exercised over MCP HTTP (client may reject illegal header); covered on REST POST. |
| Info | `docker/run_queue.py` ~214–219 | Restart marks in-flight jobs failed; clients must poll/handle terminal failure after deploy/restart. |
| Info | Branch-wide | No Docker rebuild, TLS/`Secure` cookie integration test, or internet E2E in executed suite. |
| Info | `scripts/test-semantic-report.py` | Real archived-run path not executed in transcript (explicit SKIP line). |

No **medium** or **high** unresolved security issues were identified in the reviewed diff relative to stated A1 goals. **Owner acceptance is still required**; this document is not sign-off.