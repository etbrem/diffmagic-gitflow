# A1 cumulative review (independent)

| Field | Value |
|---|---|
| Review base | `54175651691e33ecaeedb831a350b38d1443195e` (`main`) |
| Code HEAD reviewed | `7d1a7de5edaf1d0e486d557fcb758a7fd8ebe14e` |
| Evidence commit | `2e22ff5b55734421180e0df0eb78479774c44818` — [E010-test-transcript.txt](E010-test-transcript.txt) (`git_head` = code `7d1a7de` above) |
| Prior evidence | `08a2448` E-009 (`72f6597`); `b538c2c` E-008 (`68ee637`) |
| Branch | `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` |
| Not inspected live | Docker image build, public-network deployment, TLS termination, real `DIFFMAGIC_DATA` archive runs |

### Review method and coverage (not a line-by-line audit of every hunk)

- **Diff inventory:** The current branch-tip comparison against the review base reports **29 changed paths**: 10 `docker/*`, 7 `scripts/*`, and 12 hosted-service documentation/evidence paths. The 12 include the E-008, E-009, and E-010 transcripts. The code review remains anchored to code HEAD `7d1a7de`; all later commits inspected in this review were documentation-only.
- **Source reviewed (read in depth, security-relevant paths):** `docker/access_policy.py`, `docker/http_credentials.py`, `docker/principal_token.py`, `docker/request_scope.py`, `docker/run_queue.py` (including load/active-list and `shutdown_and_join`), `docker/api_service.py` (principal scope, list/authorize/source/queue paths), `docker/mcp_server.py` (scope wrappers), `docker/serve.py` (handler auth + `/mcp` proxy; not every static asset route), `docker/server_config.py`.
- **Tests reviewed (read + executed via E010):** `scripts/test-access-policy.py` (duplicate cookies, API-key-as-cookie, **expired** token mint block), `scripts/test-a1-http-security.py` (single-field + **multi Cookie header field** REST/MCP raw HTTP, expired POST), `scripts/test-a1-concurrency.py`, `scripts/test-multi-tenant.py`, `scripts/test-mcp-api.py`, `scripts/test-mcp-multi.py`, `scripts/test-api-hardening.py`, `scripts/test-serve-pipeline.py`, `scripts/test-semantic-report.py`, `scripts/test_a1_fixtures.py` (fixture semantics only).
- **Docs-only review:** `misc/conversations/docker/diffmagic-hosted-service/*` (EVIDENCE, PROGRESS, API cross-checks); consistency with code claims, not a second code audit.
- **Not independently traced:** Every `api_service` method and artifact edge case; full `run_queue` worker execution/`subprocess` paths in production; `serve.py` graceful shutdown wiring for `RunQueue` (new `shutdown_and_join` exists but is not hooked from `serve` in this branch); Docker/compose deploy.
- **Execution evidence:** Verbatim nine-command transcript [E010-test-transcript.txt](E010-test-transcript.txt) at code HEAD above (Python 3.12.3, mcp 1.30.0).

## Scope and unrelated work

The cumulative branch-tip diff against `54175651691e33ecaeedb831a350b38d1443195e` contains **29 paths**: **10** `docker/*` files (including `API.md`), **7** `scripts/*` tests/fixtures, and **12** files under `misc/conversations/docker/diffmagic-hosted-service/` (`A1_CUMULATIVE_REVIEW.md`, `AUDIT.md`, E-008/E-009/E-010 transcripts, `EVIDENCE.md`, `INDEX.md`, `NEXT_PROMPT`, `PHASE_A_DESIGN.md`, `PROGRESS.md`, `README.md`, `TRACKING.md`). A separate compare from code HEAD `7d1a7de5edaf1d0e486d557fcb758a7fd8ebe14e` to review snapshot `50c2bcd978a061345a5c2863ed208e494357efa1` reported four commits and seven changed paths, all documentation/evidence. Additional final-reconciliation commits also touched documentation only. No application code or tests changed after E-010. There is **no** ZIP planning branch change, A2 admission logic, deployment manifests, or CI workflow edits in the cumulative diff. Audit branch `cursor/hosted-service-audit-606f` is referenced in docs only.

## Source — principal identity and request scope

`docker/request_scope.py` binds `ResolvedPrincipal` in a **contextvar** for the duration of each REST/MCP request (`principal_scope`, lines 20–31). `ApiService.principal_scope` (`api_service.py` ~112–118) is the service entry point; handlers must not stash principals on shared `ApiService` fields. This addresses cross-thread leakage that an earlier revision risked.

`docker/access_policy.py` centralizes modes (`local` / `operator` / `multi`), token verification, mint rules, and run authorization (`resolve_principal` ~165+, `authorize_run_access` ~251+). Multi-mode rejects malformed `Authorization`/cookie before mint (`authorization_malformed`, `principal_cookie_malformed` ~200–201). Operator API key remains distinct from anonymous principal tokens.

`docker/http_credentials.py` parses HTTP credentials once for REST (`serve.Handler._request_context`) and MCP streamable HTTP (`mcp_server._http_request_context`). `combine_cookie_header_fields` / `iter_cookie_header_field_values` (`http_credentials.py` ~8–35) merge every `Cookie` header **field** via `get_all` / `getlist` (Starlette), not `get()` alone — duplicate principal names across separate fields are visible to `parse_principal_cookie` (~48–71). `parse_principal_cookie` rejects duplicate names (identical values included) and empty values. `access_policy._supplied_principal_credential` treats malformed cookies as supplied credentials; `resolve_principal` rejects operator API key sent only as a principal cookie while preserving operator bearer precedence.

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

Executed transcript with **verbatim stdout/stderr** for all nine E-010 commands: [E010-test-transcript.txt](E010-test-transcript.txt) (recorded at code HEAD above).

## Documentation

`docker/API.md` documents auth modes, principal token lifecycle, duplicate-cookie rejection (including multiple header fields), and operator-key-vs-cookie rules. Hosted-service `EVIDENCE.md` ledger entries E-003–E-010 trace implementation and verification history. `PROGRESS.md` / `NEXT_PROMPT` state **owner acceptance pending** and forbid A2/ZIP without sign-off.

## Owner review follow-up — F-01 (credential ambiguity)

| ID | Severity | Status | Resolution |
|---|---|---|---|
| F-01 | Medium (owner review) | **Closed** at `72f6597` | Duplicate principal cookies and operator API key masquerading as principal cookie no longer fail open. |

| Topic | Location | Behavior |
|---|---|---|
| Duplicate cookie names | `docker/http_credentials.py` `parse_principal_cookie` ~21–42 | More than one `principal_cookie_name=` in `Cookie` → `principal_cookie_malformed`; `resolve_principal` ~212 → `401 Invalid authorization`; no mint on POST. |
| API key as principal cookie | `docker/access_policy.py` `resolve_principal` ~212–216, `_supplied_principal_credential` ~165–175 | Cookie equal to `DIFFMAGIC_API_KEY` without operator bearer → `401 Invalid or expired principal token`; not treated as absent (blocks mint). Operator bearer unchanged (`test_post_ambiguous_principal_cookie_does_not_mint`, `test_api_key_as_principal_cookie_invalid_not_absent`). |
| Regression tests | `scripts/test-access-policy.py` (`test_parse_principal_cookie_rejects_duplicates`, `test_duplicate_cookie_resolves_fail_closed`, `test_api_key_as_principal_cookie_invalid_not_absent`, `test_malformed_supplied_principal_cookie_blocks_mint`); `scripts/test-a1-http-security.py` `test_post_ambiguous_principal_cookie_does_not_mint` | Policy + REST POST paths exercised in E-009 transcript. |

## Owner review follow-up — F-02 (multi Cookie header fields + expired test)

| ID | Severity | Status | Resolution |
|---|---|---|---|
| F-02 | Medium (owner review post–E-009) | **Closed** at `7d1a7de` | Split `Cookie` header fields no longer silently use the first value; expired-token mint block tested on policy + REST POST. |

| Topic | Location | Behavior |
|---|---|---|
| Multiple `Cookie` fields | `docker/http_credentials.py` `combine_cookie_header_fields`; `docker/serve.py` `_request_context`; `docker/mcp_server.py` `_http_request_context` | `Message.get` / Starlette `Headers.get` returned only the first field; merged fields feed `parse_principal_cookie` → `401` when principal name duplicates across fields. |
| REST raw HTTP regression | `scripts/test-a1-http-security.py` `test_rest_duplicate_cookie_header_fields_reject`, `HttpHarness.post_cookie_fields` | `putheader("Cookie", …)` twice on POST `/api/runs` → 401, no `Set-Cookie`. |
| MCP streamable HTTP regression | `test_mcp_duplicate_cookie_header_fields_reject`, `_mcp_raw_tools_call` | Raw POST `/mcp` `tools/call` with two `Cookie` fields → tool `isError` + `401 Invalid authorization`. |
| Expired principal cookie | `scripts/test-access-policy.py` `test_expired_principal_cookie_blocks_mint`; `test-a1-http-security.py` `test_post_expired_principal_cookie_does_not_mint` | Time-mocked HMAC expiry; `allow_mint=True` → 401, no mint. |
| Docs | `PHASE_A_DESIGN.md`, `README.md` | Fail-closed invalid/expired contract; removed stale “no implementation” README line. |

## Remaining findings (post–7d1a7de)

| Severity | Location | Finding |
|---|---|---|
| Low | `scripts/test-a1-http-security.py` ~244–250 (`_assert_auth_error_payload`) | Malformed **401** MCP auth tests still accept nested `"code": 401` substring inside error text; not used for cross-principal 404 proofs. |
| Low | `scripts/test-a1-http-security.py` `HttpHarness` + `_fixture_source_fetcher` | `get_source` owner-success uses injected bytes, not a real git cache checkout under `DIFFMAGIC_REPO_CACHE`. |
| Low | `scripts/test-a1-http-security.py` | Malformed `Authorization: Bearer ` not exercised over MCP HTTP (client may reject illegal header); covered on REST POST. |
| Info | `docker/run_queue.py` ~214–219 | Restart marks in-flight jobs failed; clients must poll/handle terminal failure after deploy/restart. |
| Info | Branch-wide | No Docker rebuild, TLS/`Secure` cookie integration test, or internet E2E in executed suite. |
| Info | `scripts/test-semantic-report.py` | Real archived-run path not executed in transcript (explicit SKIP line). |

No **medium** or **high** unresolved security issues were identified in the reviewed diff relative to stated A1 goals. **Owner acceptance is still required**; this document is not sign-off.

## Final independent review addendum — current branch tip

| Field | Value |
|---|---|
| Review snapshot before final documentation reconciliation | `50c2bcd978a061345a5c2863ed208e494357efa1` |
| Code/test HEAD | `7d1a7de5edaf1d0e486d557fcb758a7fd8ebe14e` |
| Evidence commit | `2e22ff5b55734421180e0df0eb78479774c44818` |
| Current base-to-tip inventory | 29 paths (10 docker, 7 scripts, 12 hosted-service docs/evidence) |
| Code/test changes after E-010 | None; base-to-tip compare from code HEAD shows only documentation/evidence paths |
| Verification performed in this review | GitHub branch/compare/commit metadata and remote source/document inspection; no local checkout or test execution |

### F-01 / F-02 independent conclusions

- **F-01 — closed.** `parse_principal_cookie` counts every exact principal-cookie name occurrence and rejects more than one, including identical values, and rejects an empty value. In multi mode `resolve_principal` treats malformed/supplied credentials as present and rejects the operator API key in the principal-cookie slot. Operator bearer authentication remains a separate accepted path; the HTTP POST regression asserts a successful operator-bearer response.
- **F-02 — closed for the exercised HTTP stacks.** `iter_cookie_header_field_values` uses `getlist` (Starlette) or `get_all` (email.message-compatible headers), and `combine_cookie_header_fields` joins all values before principal parsing. REST and Streamable MCP both call the combiner. `HttpHarness.post_cookie_fields` emits one `putheader("Cookie", field)` call per field, so the tests send distinct HTTP header fields rather than a pre-combined value. The REST test covers differing and identical duplicate credentials and asserts 401 with no `Set-Cookie`; the MCP test checks the tool error contains 401 and `isError`.
- Expired supplied cookies are rejected by policy resolution and REST POST. The REST POST test asserts 401 and no replacement `Set-Cookie`. Malformed Authorization is rejected before minting; REST tests include Basic, empty Bearer, and whitespace Bearer. MCP tests exercise Basic and Bearer-without-token; the client limitation for an empty Bearer is recorded.
- **HTTP-stack boundary:** the fallback branch in `iter_cookie_header_field_values` uses single-value `get` only for header containers that expose neither `getlist` nor `get_all`. The actual REST and Starlette MCP request-header types used by the service expose multi-value accessors, and the raw transport regressions exercise those supported paths. Other custom header-container implementations are not integration-tested.

### Cumulative review — coverage and residual limitations

The source paths reviewed in depth for this pass were credential parsing/policy/token verification, request-scoped principal binding, REST/MCP scope entry points, ownership metadata validation, queue load/recovery/active-list filtering, and the corresponding F-01/F-02 and cross-principal tests. The API service's authorization-before-discovery pattern, REST route delegation, MCP tool/resource wrappers, and local/operator mode behavior were checked against the implementation and recorded tests. The review was not a line-by-line audit of every API method, every queue worker/subprocess failure path, every artifact filesystem edge case, or every static route.

No new A1 security blocker was identified in the inspected paths. The remaining items are:

| Item | A1 contract impact | Blocker? | Disposition |
|---|---|---|---|
| MCP 401 helper accepts nested JSON substring | Weakens precision of malformed-auth assertion only; cross-principal 404 checks use strict structured parsing | No | Defer; tighten if helper is reused for ownership assertions |
| `get_source` owner-success uses injected fetcher, not real Git cache checkout | Does not weaken ownership denial; leaves cache-origin success path less directly integration-tested | No | Defer; add a cache-backed fixture in broader integration testing |
| Empty `Bearer ` not exercised over MCP | REST rejects it; MCP client may reject construction before request transmission | No | Defer; raw MCP HTTP test could cover if transport behavior becomes material |
| No TLS/`Secure` cookie integration test | Deployment cookie attribute/termination behavior is not demonstrated | No for A1's current application-level contract | Defer to deployment/security integration |
| No Docker rebuild or public-network E2E | Deployment packaging and edge/network behavior remain unverified | No for code-level A1 acceptance; required before deployment | Defer; explicitly outside this review |
| Semantic real-run test skipped without archived data root | Does not affect principal identity/ownership logic; fixture semantics ran | No | Defer until archived-run test data is available |
| Queue restart marks `running`/`resolving` jobs failed | Availability/retry semantics, not cross-principal confidentiality or ownership | No | Accept as documented behavior for A1; reconsider if durable job resumption is required |

### Acceptance recommendation

**Ready for owner acceptance**, subject to the explicit limits above. F-01 and F-02 are addressed by implementation and targeted policy/REST/MCP tests; the cumulative reviewed paths show no identified unresolved medium/high A1 security finding. This recommendation is not owner approval. **A1 remains pending explicit owner acceptance.** No PR, merge, rebase, A2, ZIP, deployment, or release action is authorized by this review.


## Owner acceptance record

**Accepted:** 2026-12-19. The repository owner explicitly replied “yes, continue” to the direct question asking whether A1 (LIN-21) was accepted as complete with the documented limitations. This records acceptance of the reviewed A1 scope and the limitations above; it does not claim that A1 was merged, deployed, or re-audited. The accepted implementation code remains at `7d1a7de5edaf1d0e486d557fcb758a7fd8ebe14e`; later A1 branch commits are documentation/evidence only. A2 proceeds on a separate fresh branch based on the accepted A1 tip.