# Evidence ledger

## E-001 — Serving source audit (read-only)

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Commit | `e3e5c1526f15ed0a45f4052efada817b0b94fbe4` (`main`) |
| Environment | Cursor cloud VM, `diffmagic-gitflow` checkout |
| Method | Static code trace + scoped `scripts/test-*.py` (no image build, no deploy) |
| Result | Findings recorded in [AUDIT.md](AUDIT.md); workspace docs updated |
| Limitations | `mcp` Python package not installed on VM; no network E2E; engine not executed |

### Commands and outcomes

- `python3 scripts/test-api-hardening.py` — **VERIFIED** pass  
- `python3 scripts/test-run-queue.py` — **VERIFIED** pass  
- `python3 scripts/test-run-queue-defer.py` — **VERIFIED** pass  
- `python3 scripts/test-mcp-api.py` — **VERIFIED** pass (skip: mcp package missing for one HTTP auth case)  
- `python3 scripts/test-semantic-report.py` — **VERIFIED** pass (skip: `DIFFMAGIC_DATA` real-run)  
- `python3 scripts/test-repo-git-resolution.py` — **VERIFIED** pass  

## E-002 — Phase A design review and work tracking

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Design base | `cursor/hosted-service-audit-606f` at `0d81b52d2a67b6d88d64284d116563787cfd9a3a` before review amendments |
| Result | Six required security/operational refinements recorded in [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md); canonical Linear parent and three phase issues created |
| Tracking | [LIN-20](https://linear.app/linear-personal34/issue/LIN-20/implement-phase-a-public-multi-tenant-hosted-service-mvp), [LIN-21](https://linear.app/linear-personal34/issue/LIN-21/phase-a1-principal-identity-and-run-ownership), [LIN-22](https://linear.app/linear-personal34/issue/LIN-22/phase-a2-public-repository-admission-and-credential-isolation), [LIN-23](https://linear.app/linear-personal34/issue/LIN-23/phase-a3-security-integration-and-regression-verification) |
| Implementation | Not started; issue creation and documentation updates only |
| Verification | GitHub branch and updated documentation fetched after writes; no application tests run because no application code changed |

## E-003 — Phase A1 principal identity and run ownership (LIN-21)

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Base | `main` @ `54175651691e33ecaeedb831a350b38d1443195e` |
| Branch | `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` |
| Environment | Cursor cloud VM; Python venv `/tmp/dm-venv`; `mcp==1.30.0` |
| Method | Unit tests via `scripts/test-*.py`; static diff review |

### Commands and outcomes

- `python3 -m venv /tmp/dm-venv && pip install 'mcp==1.30.0'`
- `/tmp/dm-venv/bin/python scripts/test-access-policy.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-multi-tenant.py` — **VERIFIED** pass (cross-principal REST denial)
- `/tmp/dm-venv/bin/python scripts/test-mcp-multi.py` — **VERIFIED** pass (HTTP MCP resource denial)
- `/tmp/dm-venv/bin/python scripts/test-mcp-api.py` — **VERIFIED** pass (no skipped MCP auth)
- `/tmp/dm-venv/bin/python scripts/test-api-hardening.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-semantic-report.py` — **VERIFIED** pass (real-run skip only)

### Limitations

- No Docker image rebuild, network E2E, or live `diffmagic serve` HTTP harness in this session.
- A2 public-repo admission and ambient Git credential stripping not implemented (out of A1 scope).
- Secure cookie `Secure` flag not set (local HTTP serve); clients may use Bearer principal tokens.

## E-004 — A1 security remediation (review blockers)

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Parent commit | `1f87072efbd2626e86fb03a199aa2ad89ea97c2b` |
| Branch | `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` (follow-up commit) |
| Python | 3.12; venv `/tmp/dm-venv`; **mcp==1.30.0** (`pip show mcp`) |
| Method | contextvars request scope, credential validation hardening, list/source ordering, live `ThreadingHTTPServer` + streamable HTTP MCP client |

### Commands and outcomes

- `/tmp/dm-venv/bin/python scripts/test-access-policy.py` — **VERIFIED** pass (conflicts, malformed tokens/metadata, invalid auth mode)
- `/tmp/dm-venv/bin/python scripts/test-a1-concurrency.py` — **VERIFIED** pass (two-thread principal isolation)
- `/tmp/dm-venv/bin/python scripts/test-a1-http-security.py` — **VERIFIED** pass (REST handler + `streamablehttp_client` tools/resources)
- `/tmp/dm-venv/bin/python scripts/test-multi-tenant.py` — **VERIFIED** pass (service-layer regressions)
- `/tmp/dm-venv/bin/python scripts/test-mcp-api.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-mcp-multi.py` — **VERIFIED** pass (delegates to HTTP suite)
- `/tmp/dm-venv/bin/python scripts/test-api-hardening.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-semantic-report.py` — **VERIFIED** pass (real-run skip only)
- `/tmp/dm-venv/bin/python scripts/test-serve-pipeline.py` — **VERIFIED** pass

### Limitations

- Superseded for transport coverage by E-005 (`/mcp` proxy harness + expanded tool/resource proofs).
- No TLS termination integration test in CI; `Secure` cookie flag relies on `DIFFMAGIC_HTTPS` / `X-Forwarded-Proto` per request.

## E-005 — A1 second-pass security corrections (review blockers)

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Parent commit | `cd4c06f2d68e5a9509bc6ae63658b21066e4ade8` |
| Branch | `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` (follow-up commit) |
| Python | 3.12.3 (`python3 --version`); venv `/tmp/dm-venv`; **mcp==1.30.0** (`pip show mcp`) |
| Method | `http_credentials` parsing, strict job metadata binding, strict base64url tokens, live REST `/mcp` proxy + streamable HTTP MCP |

### Commands and outcomes

- `/tmp/dm-venv/bin/python scripts/test-access-policy.py` — **VERIFIED** pass (malformed Authorization mint rejection, job id stem binding, queue active kind filter, forged foreign `get_run` deny, strict token fuzz)
- `/tmp/dm-venv/bin/python scripts/test-a1-http-security.py` — **VERIFIED** pass (POST malformed auth 401/no cookie; absent auth mint+cookie on enqueue; all run-derived MCP tools incl. `wait_for_run`/`get_component`; cookie auth; concurrent cross-principal MCP HTTP; manifest+artifact resource deny/allow; REST `/mcp` proxy)
- `/tmp/dm-venv/bin/python scripts/test-a1-concurrency.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-multi-tenant.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-mcp-api.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-mcp-multi.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-api-hardening.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-serve-pipeline.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-semantic-report.py` — **VERIFIED** pass (real-run skip only)

### Limitations

- No Docker image rebuild or public-network E2E.
- **A1 not accepted** — awaiting human security review; do not start A2.

## E-006 — A1 queue binding + MCP denial test tightening

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Parent commit | `f1cb0a42a9acf162885d5d339d0e0da2af3a48ae` |
| Branch | `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` (follow-up commit) |
| Python | 3.12.3; venv `/tmp/dm-venv`; **mcp==1.30.0** |
| Method | Queue load stem/id binding; principal active list reads canonical `.jobs/{id}.json`; MCP HTTP tests require exact `404` tool denials and JSON `404` resource denials |

### Commands and outcomes

- `/tmp/dm-venv/bin/python scripts/test-access-policy.py` — **VERIFIED** pass (mismatched job filename cannot overwrite in-memory job or appear in `list_active_for_principal`; invalid job filenames skipped)
- `/tmp/dm-venv/bin/python scripts/test-a1-http-security.py` — **VERIFIED** pass (REST list/get for forged queue metadata; all run-derived MCP tools assert `code==404` cross-principal; manifest+artifact resource `404`; full exercise via sidecar and REST `/mcp` with bearer+cookie)
- `/tmp/dm-venv/bin/python scripts/test-a1-concurrency.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-multi-tenant.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-mcp-api.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-mcp-multi.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-api-hardening.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-serve-pipeline.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-semantic-report.py` — **VERIFIED** pass (real-run skip only)

### Limitations

- MCP Streamable HTTP may reject `Authorization: Bearer ` at the client stack; malformed Authorization is still proven on REST POST and for `Basic`/`Bearer` over MCP HTTP.
- **A1 not accepted** — awaiting owner acceptance; do not start A2 or ZIP work.

## E-007 — MCP test helper + fixture hardening; evidence alignment

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Parent commit | `1c843f14964893ecc95a854f04c9d152822bdcfe` |
| Branch | `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` (follow-up commit) |
| Python | 3.12.3; venv `/tmp/dm-venv`; **mcp==1.30.0** |

### Commands and outcomes

Each command runs the script `main()` (not isolated definitions).

- `/tmp/dm-venv/bin/python scripts/test-access-policy.py` — **VERIFIED** pass; includes `test_queue_mismatched_filename_cannot_overwrite_active`, `test_queue_skips_invalid_job_filename` (registered in `main()`)
- `/tmp/dm-venv/bin/python scripts/test-a1-http-security.py` — **VERIFIED** pass; `test_non_json_tool_error_does_not_fake_404`; foreign tool denials parse structured MCP errors and require explicit `code==404`; owner bearer success exercised per tool in `RUN_DERIVED_TOOL_CASES`; fixtures seed semantic artifacts + injected source fetcher for `get_source`
- `/tmp/dm-venv/bin/python scripts/test-a1-concurrency.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-multi-tenant.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-mcp-api.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-mcp-multi.py` — **VERIFIED** pass (delegates to HTTP suite)
- `/tmp/dm-venv/bin/python scripts/test-api-hardening.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-serve-pipeline.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-semantic-report.py` — **VERIFIED** pass (real-run skip only)

### Limitations

- **A1 not accepted** — awaiting owner acceptance.

## E-008 — Final review gate (resource parser + cumulative verification)

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| HEAD at verification | `68ee637486169bb9e84b5a1f6f3ecbc642db4ec9` |
| Review base | `54175651691e33ecaeedb831a350b38d1443195e` |
| Cumulative diff | 27 paths (10 `docker/*`, 7 `scripts/*` A1 tests, 10 hosted-service docs incl. E008 transcript and cumulative review); no ZIP/A2/deployment |
| Python | 3.12.3; venv `/tmp/dm-venv`; **mcp==1.30.0** |

### Commands executed — verbatim transcript

Environment and **full stdout/stderr** for all nine E-007 scripts (including long MCP/Uvicorn logs for `test-a1-http-security.py` and the second pass inside `test-mcp-multi.py`) are committed at:

**[E008-test-transcript.txt](E008-test-transcript.txt)** (`recorded_at_utc=2026-12-18T21:06:12Z`, `git_head=68ee637486169bb9e84b5a1f6f3ecbc642db4ec9`). Commit `47af257` committed the prior transcript at `7c8fe4a`; that run showed an uncaught `diffmagic-run-queue` thread `FileNotFoundError` after harness temp-dir teardown. Code fix `68ee637` adds `RunQueue.shutdown_and_join` and harness cleanup; re-run transcript contains no queue thread traceback.

Environment lines from that file:

```
Python 3.12.3
Name: mcp
Version: 1.30.0
```

Per-command summary lines extracted from the same transcript (not reconstructed):

```
=== command: /tmp/dm-venv/bin/python scripts/test-access-policy.py ===
exit_code=0
access policy tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-a1-concurrency.py ===
exit_code=0
a1 concurrency tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-a1-http-security.py ===
exit_code=0
… (Uvicorn/MCP HTTP log lines — see transcript file) …
a1 http security tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-multi-tenant.py ===
exit_code=0
multi-tenant tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-mcp-api.py ===
exit_code=0
mcp api tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-mcp-multi.py ===
exit_code=0
a1 http security tests passed
mcp multi tests passed (via HTTP transport suite)

=== command: /tmp/dm-venv/bin/python scripts/test-api-hardening.py ===
exit_code=0
api hardening tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-serve-pipeline.py ===
exit_code=0
serve pipeline tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-semantic-report.py ===
exit_code=0
SKIP real-run test: set DIFFMAGIC_DATA to a data root with archived runs
semantic report tests passed
```

### Independent cumulative review report

Substantive review (source, tests, docs, compatibility, queue, REST/MCP, findings with file/line): **[A1_CUMULATIVE_REVIEW.md](A1_CUMULATIVE_REVIEW.md)**. The gate matrix below is a checklist only; it does not replace that report.

### Cumulative review gate matrix (base → HEAD)

| Gate | Status | Notes |
|---|---|---|
| Principal scope / no shared mutable principal | Pass | `request_scope.py` contextvars; concurrency test |
| Malformed Authorization/cookie never mints | Pass | `http_credentials.py` + policy; REST POST + MCP HTTP |
| Run access centralized / auth before discovery | Pass | `authorize_run_access`, source route ordering test |
| Anonymous list no `discover_runs` | Pass | `list_trusted_job_run_ids`; HTTP list mock |
| Job filename stem == id for trust + queue load | Pass | `_trusted_job_record`, `_load_jobs_from_disk`, regressions |
| Active queue listing canonical owner | Pass | `trusted_anonymous_owner` on `.jobs/{id}.json` |
| Legacy/orphan operator-only (multi) | Pass | policy + unit tests |
| MCP tools/resources ownership | Pass | streamable HTTP + REST `/mcp` proxy; exact tool `404`; resource denial parsed only from `mcp.shared.exceptions.McpError.error.message` embedded ApiError JSON |
| Bearer + cookie forwarding | Pass | proxy + cookie tool calls |
| local/operator compatibility | Pass | mode inference + operator tests |
| Test quality (no synthetic 404) | Pass | tool + resource parsers hardened |

### Unresolved / out-of-scope (not A1 blockers in branch)

| Severity | Item |
|---|---|
| Low | HTTP harness `get_source` uses injected fetcher, not live git cache |
| Low | `_assert_auth_error_payload` still accepts wrapped JSON substring for **401** auth tests only |
| Info | No Docker image rebuild, TLS cookie integration, or public-network E2E |
| Info | `RunQueue` marks interrupted `running` jobs `failed` on startup (by design) |

**Acceptance:** A1 remains **pending explicit owner approval**. No PR opened. No merge/rebase. No A2/ZIP/deployment work.

### Parser follow-up (7c8fe4a)

`_resource_error_code` (`scripts/test-a1-http-security.py`) parses embedded ApiError JSON only from nested `mcp.shared.exceptions.McpError.error.message`, not generic `Exception` text. Re-verified in the transcript above at HEAD `68ee637`.

### Test harness teardown (68ee637)

`HttpHarness.stop()` joins the REST thread then `api.queue.shutdown_and_join()` when `allow_post_runs` started a worker. Access-policy queue tests use the same join in `finally` blocks. Not a production `serve` lifecycle change in this commit; production graceful queue stop remains a follow-up if desired.

## E-009 — Owner F-01 credential ambiguity (duplicate cookie / API-key-as-cookie)

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Code HEAD | `72f6597679a43d9815feda724ca10fc7220e8717` (`72f6597` credential parsing/policy) |
| Evidence commit | `08a24487e00879029b1827ed5fbdc99fde51305c` — committed E009 transcript and doc updates |
| Review base | `54175651691e33ecaeedb831a350b38d1443195e` |
| Branch | `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` |
| Python | 3.12.3; venv `/tmp/dm-venv`; **mcp==1.30.0** |
| Scope | LIN-21 owner review F-01 only: reject duplicate `diffmagic_principal` cookies; operator API key in principal cookie slot is invalid supplied credential, not absent; operator `Authorization: Bearer` unchanged |

### Change summary

- `docker/http_credentials.py` — `parse_principal_cookie` collects all name matches; `len(values) > 1` → malformed (fail closed).
- `docker/access_policy.py` — `_supplied_principal_credential`; reject `cookie == DIFFMAGIC_API_KEY` without operator bearer.
- `docker/API.md` — document duplicate cookie and operator-cookie rules.
- `scripts/test-access-policy.py`, `scripts/test-a1-http-security.py` — focused regressions.

### Commands executed — verbatim transcript

Full stdout/stderr for nine suite commands: **[E009-test-transcript.txt](E009-test-transcript.txt)** (`recorded_at_utc=2026-12-18T21:41:30Z`, `git_head=72f6597679a43d9815feda724ca10fc7220e8717`). All `exit_code=0`.

```
=== command: /tmp/dm-venv/bin/python scripts/test-access-policy.py ===
exit_code=0
access policy tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-a1-concurrency.py ===
exit_code=0
a1 concurrency tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-a1-http-security.py ===
exit_code=0
a1 http security tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-multi-tenant.py ===
exit_code=0
multi-tenant tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-mcp-api.py ===
exit_code=0
mcp api tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-mcp-multi.py ===
exit_code=0
mcp multi tests passed (via HTTP transport suite)

=== command: /tmp/dm-venv/bin/python scripts/test-api-hardening.py ===
exit_code=0
api hardening tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-serve-pipeline.py ===
exit_code=0
serve pipeline tests passed

=== command: /tmp/dm-venv/bin/python scripts/test-semantic-report.py ===
exit_code=0
SKIP real-run test: set DIFFMAGIC_DATA to a data root with archived runs
semantic report tests passed
```

### Gate matrix delta (F-01)

| Gate | Status | Notes |
|---|---|---|
| Duplicate / ambiguous principal cookies | Pass | `parse_principal_cookie`; POST `test_post_ambiguous_principal_cookie_does_not_mint` |
| Operator API key not accepted as principal cookie | Pass | `resolve_principal` + unit/HTTP tests |
| Malformed Authorization/cookie never mints | Pass | unchanged + extended ambiguity cases |

**Acceptance:** A1 remains **pending explicit owner approval**. No PR opened. No merge/rebase. No A2/ZIP/deployment work.

## E-010 — Multi Cookie header fields + expired principal (F-02)

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Code HEAD | `7d1a7de5edaf1d0e486d557fcb758a7fd8ebe14e` (`7d1a7de`) |
| Evidence commit | `2e22ff5b55734421180e0df0eb78479774c44818` — E010 transcript + doc updates |
| Review base | `54175651691e33ecaeedb831a350b38d1443195e` |
| Branch | `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` |
| Python | 3.12.3; venv `/tmp/dm-venv`; **mcp==1.30.0** |

### Change summary

- `combine_cookie_header_fields` merges all `Cookie` header fields before principal parse (`serve.py`, `mcp_server.py`).
- Raw HTTP regressions: REST `test_rest_duplicate_cookie_header_fields_reject`; MCP `test_mcp_duplicate_cookie_header_fields_reject`.
- Expired token: `test_expired_principal_cookie_blocks_mint`, `test_post_expired_principal_cookie_does_not_mint`; renamed malformed mint test for clarity.
- Docs: `README.md`, `PHASE_A_DESIGN.md` fail-closed contract.

### Commands executed — verbatim transcript

**[E010-test-transcript.txt](E010-test-transcript.txt)** (`recorded_at_utc=2026-12-18T21:49:26Z`, `git_head=7d1a7de5edaf1d0e486d557fcb758a7fd8ebe14e`). All nine commands `exit_code=0` (semantic real-run SKIP only).

### Gate matrix delta (F-02)

| Gate | Status | Notes |
|---|---|---|
| Duplicate principal across multiple Cookie fields | Pass | `combine_cookie_header_fields` + REST/MCP raw HTTP |
| Expired supplied principal never mints | Pass | policy + REST POST with time mock |
| Malformed Authorization/cookie never mints | Pass | includes split-field + single-field cases |

**Acceptance:** A1 remains **pending explicit owner approval**. No PR/merge/A2/ZIP/deployment.


## E-011 — A2 initial implementation snapshot (verification pending)

| Field | Value |
|---|---|
| Date | 2026-12-19 |
| Branch | `cursor/lin-22-phase-a2-public-repository-admission-and-credential-isolation` |
| A1 base | `eca239034d6e2e79d1bccf14de1b60c977f1cba9` |
| Initial implementation snapshot | `63eefe30801ac944749842efce7216ec8d03d043` |
| Linear issue | [LIN-22](https://linear.app/linear-personal34/issue/LIN-22/phase-a2-public-repository-admission-and-credential-isolation) |
| Status | **Implementation in progress; not validated; not accepted** |

### Change summary

- Added `docker/repo_admission.py`: unauthenticated GitHub metadata lookup, redirect rejection, strict visibility checks, bounded response size, timeout, and sanitized reason classification.
- Added `docker/git_security.py`: multi-mode environment sanitization, explicit credential-helper/SSH/askpass restrictions, separate public cache selection, and local Git configuration scrubbing for credential helpers, includes, URL rewrites, extra headers, and credential-bearing remotes.
- Wired enqueue admission in `docker/api_service.py`; worker admission before commit resolution and immediately before pipeline launch in `docker/run_queue.py`.
- Updated `docker/github_source.py` to omit ambient GitHub tokens in multi mode.
- Applied Git isolation to `docker/repo_git.py`, `scripts/materialize-public-git.py`, and multi-mode source reads.
- Added `scripts/test-repo-admission.py` and `scripts/test-git-security.py`; extended `scripts/test-github-source.py`, `scripts/test-source-fallback.py`, and `scripts/test-run-queue.py` for explicit public-only fallback and principal-scoped dedupe.
- Updated `docker/API.md`, `PHASE_A_DESIGN.md`, `PROGRESS.md`, and `NEXT_PROMPT`.

### Verification status

**No A2 tests have been executed for this snapshot.** The tests are authored but remain unverified. There is no claim of passing syntax checks, unit tests, integration tests, or end-to-end behavior. In particular, the complete Git config/transport boundary, compatibility behavior, dedupe isolation, and all worker paths still require independent review and execution.

No PR, merge, rebase, deployment, A3, or ZIP work was performed.

## E-012 — A2 security remediation and executable validation (LIN-22)

| Field | Value |
|---|---|
| Date | 2026-12-19 |
| Branch | `cursor/lin-22-phase-a2-public-repository-admission-and-credential-isolation` |
| A2 base | `eca239034d6e2e79d1bccf14de1b60c977f1cba9` |
| Starting HEAD | `445b61b8dce7f19cae9f4fad4c4b1772530471bf` |
| Verified HEAD | `561625f1b34f3f54bbfc71eb7d96bd70de5756b9` |
| Environment | Cursor cloud VM; Python **3.12.3**; venv `/tmp/dm-venv`; **mcp==1.30.0** |
| Method | Independent static review + real-subprocess Git security tests + mocked admission/HTTP tests + A1 regression suites |

### Review findings addressed

| Finding | Severity | Status |
|---|---|---|
| `GITHUB_PAT` / broader `GITHUB_*`/`GH_*` env not stripped | High | **Fixed** — `docker/git_security.py`; `test_github_pat_and_proxy_environment_are_removed` |
| Git subprocess proxy / `NETRC` inheritance | Medium | **Fixed** — explicit denylist in the sanitized Git subprocess environment; Python HTTP proxy inheritance remains a documented limitation (E-013) |
| Cache hooks / `core.hooksPath` | High | **Fixed** — per-invocation disable + cache scrub + hook chmod |
| Source fallback redirect / off-host fetch | Medium | **Fixed** — `github_source.py` no-redirect + host allowlist for `public_only` |
| Semantic report cache fixture drift | Medium | **Fixed** — `repo_cache` on `ServerConfig` in test |

### Commands (all exit 0; `/tmp/dm-venv/bin/python scripts/...`)

`test-repo-admission.py`, `test-git-security.py` (real git), `test-github-source.py`, `test-source-fallback.py`, `test-run-queue.py`, `test-run-queue-defer.py`, `test-access-policy.py`, `test-multi-tenant.py`, `test-api-hardening.py`, `test-mcp-api.py`, `test-mcp-multi.py`, `test-a1-concurrency.py`, `test-a1-http-security.py`, `test-serve-pipeline.py`, `test-repo-git-resolution.py`, `test-semantic-report.py` (optional `DIFFMAGIC_DATA` real-run **SKIP** only), `test-materialize.py`.

### Residual limitations

- No Docker rebuild; no live github.com git fetch/clone in `multi` over the network.
- Admission and most GitHub HTTP paths are mocked; redirect policy is not live-probed.
- A2 is **not owner-accepted**; next gate: independent cumulative security review on the branch diff.


## E-013 — Independent A2 review: accepted residual limitations

| Field | Value |
|---|---|
| Date | 2026-12-19 |
| Branch | `cursor/lin-22-phase-a2-public-repository-admission-and-credential-isolation` |
| Reviewed HEAD | `561625f1b34f3f54bbfc71eb7d96bd70de5756b9` |
| Review scope | Cumulative A2 implementation and E-012 validation evidence |
| Result | Two residual limitations recorded for explicit owner acknowledgement; no further remediation requested at this stage |

### Known limitations

1. **Ambient HTTP proxy configuration is not isolated.** The anonymous Python HTTP clients in repository admission and public-source retrieval use urllib openers that may inherit proxy settings from the process environment. Git subprocess environment sanitization does not cover these HTTP clients. If the service process has `HTTP_PROXY`, `HTTPS_PROXY`, or related proxy variables configured, anonymous requests may be routed through that proxy; credentials embedded in a proxy URL may consequently be disclosed to the configured proxy. E-012's proxy-removal evidence applies to Git subprocesses only and must not be read as proof of HTTP proxy isolation.
2. **Git hook non-execution lacks a direct sentinel test.** Existing tests inspect the Git invocation/configuration and hook-path hardening, but do not execute a real Git operation with a sentinel hook installed and assert that the hook did not run. This is a verification-coverage limitation; the configured per-invocation hook disabling remains the implementation defense.

### Acceptance and follow-up

- These limitations are knowingly retained for the current A2 review; they are not represented as fixed or fully tested.
- A2 remains **pending explicit owner acceptance**. The owner should acknowledge these limitations when deciding whether to accept A2.
- Revisit HTTP proxy isolation and real-operation hook sentinel coverage in a later security-hardening pass, or earlier if the deployment threat model requires stronger proof.
- No live-network clone/fetch, Docker rebuild, deployment, PR, merge, or A3 implementation is claimed by this review.


## E-014 — A2 owner acceptance and A3 planning baseline

| Field | Value |
|---|---|
| Date | 2026-12-19 |
| Accepted A2 HEAD | `6b3b5043ed26601ab980bb7ec938022355cdb2de` |
| A3 branch | `etbrem3/lin-23-phase-a3-security-integration-and-regression` |
| A3 planning commit | `0ffe031fbdb826ae95cbc3f5ee79ae6c870787c9` (initial `A3_TEST_PLAN.md`; subsequent progress reconciliation is recorded in branch history) |
| Owner decision | Explicit A2 acceptance, retaining both E-013 limitations, recorded in LIN-22 discussion comment `2c7bb88d-e53a-4f48-8641-c7ccaa68c2d3` |
| LIN-23 | Moved from Backlog to In Progress |
| Method | GitHub branch/commit inspection, Linear issue/dependency inspection, source/document reads and static integration-gap analysis |
| Test execution | **None in this entry.** No A3 application tests have been run. |
| Runtime versions | Not measured in this planning session; A3 runs must record Python and exact MCP package versions |
| Limitations | No local checkout/working-tree inspection in this session; no live GitHub, full pipeline, Docker or deployment validation |

### A2 acceptance scope

The owner accepted A2 complete with both E-013 limitations retained:
1. Python urllib admission/public-source clients may inherit ambient HTTP proxy settings, including proxy URL credentials.
2. Git hook isolation lacks a real-operation sentinel non-execution test.

This acceptance is not remediation, proof of production safety, or deployment approval.

### A3 plan and source review

- Added `A3_TEST_PLAN.md` with requirement-to-evidence matrix, source-trace observations, layered test classifications and staged execution sequence.
- Inspected A1 cumulative review, Phase A design, E-012/E-013 evidence, current API contract, and A2 implementations in `serve.py`, `api_service.py`, `mcp_server.py`, and `run_queue.py`.
- A1 review explicitly identifies incomplete method/artifact-edge and worker-path tracing; A2 E-012 is predominantly mocked for GitHub HTTP and does not establish a live public clone or full pipeline execution.
- Identified need for cache-backed `get_source` owner-success coverage, explicit MCP tool/resource inventory, legacy/orphan filesystem fixtures, and actual upload-entrypoint discovery before upload test implementation.

### Next evidence gate

No test is marked passed by this planning entry. The next entry must record the source inventory and first executable A3 validation at an exact commit, with command, exit status, relevant test names/assertions, Python/MCP versions, skips and evidence classification.


### E-014 source-inventory addendum — manual upload contract

- Inspected the complete REST handler route dispatch in `docker/serve.py`: `POST` accepts only `/api/runs` (apart from MCP proxying), parses JSON and invokes repository-based `ApiService.start_run`. No multipart or ZIP upload route exists.
- Inspected `RunQueue.enqueue`: its inputs are repository URL and commit/ref values; there is no uploaded LHS/RHS tree input.
- Inspected `docker/entrypoint.sh` run argument parsing: current `cmd_run` accepts a GitHub repository and before/after revisions; it does not implement the older design-note `--lhs/--rhs` form.
- `app/artifact-proof.html` downloads and inspects a GitHub Actions artifact ZIP. It is not an anonymous source-upload workflow.
- **Conclusion:** the requested manual LHS/RHS ZIP workflow is not present in the accepted A2 hosted-service implementation. A3 must not claim it verified. Do not introduce a new upload endpoint/platform without a narrow owner scope decision. Other A3 workstreams may proceed.
- This is static source inspection only; no runtime test was run.

## E-015 — A3 integration tests and cumulative regression (LIN-23)

| Field | Value |
|---|---|
| Date | 2026-12-19 |
| Branch | `etbrem3/lin-23-phase-a3-security-integration-and-regression` |
| Accepted A2 base | `6b3b5043ed26601ab980bb7ec938022355cdb2de` |
| Verified HEAD | `5be939b19ba95ef485113a6d7f52bca1ad0807ea` |
| Environment | Cursor cloud VM; Python **3.12.3**; venv `/tmp/dm-venv`; **mcp==1.30.0** |
| Method | HTTP/MCP integration (`test-a3-integration.py`), Git sentinel hook test, cumulative A1/A2 script re-run |

### New/changed verification

- `scripts/test-a3-integration.py` — inventory guard, E-013 urllib proxy characterization, MCP `get_source` cache-backed (no injected fetcher), orphan/legacy operator vs anonymous, bearer/cookie conflict, REST route matrix, admission-denied generic error, mocked public POST→queue→done, local mode list, worker failure without secret in job JSON.
- `scripts/test-git-security.py` — `test_sentinel_post_checkout_hook_does_not_run_on_real_git_operation` (verification-only; E-013 limitation #2 not claimed fully remediated).
- Docs: `A3_INVENTORY.md`, `A3_CUMULATIVE_REVIEW.md`; plan/progress updates.

### Commands (all exit 0 unless noted)

`/tmp/dm-venv/bin/python scripts/test-a3-integration.py` — **VERIFIED** pass (real REST + streamable HTTP MCP; mocked admission/worker in public-path case).

Cumulative suite (same venv): `test-access-policy.py`, `test-repo-admission.py`, `test-git-security.py`, `test-github-source.py`, `test-source-fallback.py`, `test-run-queue.py`, `test-run-queue-defer.py`, `test-multi-tenant.py`, `test-api-hardening.py`, `test-mcp-api.py`, `test-mcp-multi.py`, `test-a1-concurrency.py`, `test-a1-http-security.py`, `test-serve-pipeline.py`, `test-repo-git-resolution.py`, `test-semantic-report.py`, `test-a3-integration.py`, `test-materialize.py` — **VERIFIED** pass.

### Skips and classifications

- `test-semantic-report.py`: optional **SKIP** when `DIFFMAGIC_DATA` unset (real-run only).
- Public-path test: **service integration** with mocked `admit_public_repository` and mocked `diffmagic` subprocess; not live GitHub or full pipeline E2E.
- E-013 (1): characterization test only; ambient HTTP proxy **not** claimed isolated.
- Manual LHS/RHS ZIP: **blocked** — not implemented; no runtime verification claimed.

### Residual / out of scope

- No Docker rebuild, deployment, PR, merge, rebase, or force-push.
- Live github.com clone/fetch and full worker pipeline E2E not executed.

## E-016 — A3 correction pass (LIN-23)

| Field | Value |
|---|---|
| Date | 2026-12-19 |
| Branch | `etbrem3/lin-23-phase-a3-security-integration-and-regression` |
| Base | accepted A2 `6b3b5043ed26601ab980bb7ec938022355cdb2de` (ancestor verified) |
| Environment | Python **3.12.3**; venv `/tmp/dm-venv`; **mcp==1.30.0** |
| Verified HEAD | `2effe74a8188d98eb288acf4f888926067f3a7b0` |
| Independent review | **Not performed in this session** — gate open; see `A3_CUMULATIVE_REVIEW.md` |

### Corrections

- Fixed inventory test substrings; added POST `/api/runs` regression guard.
- REST cache-backed `GET .../files/...` owner/foreign tests; orphan/legacy direct `artifact.zip` routes; worker log + metadata secret assertions; strengthened git hook sentinel with positive control.
- Docs aligned: MCP vs REST source coverage, orphan list/get vs artifact/source routes, metadata vs log sanitization.

### Validation transcript

Implementation agent reported a machine-readable cumulative run at `/opt/cursor/artifacts/a3-validation-transcript.txt` on the **ephemeral cloud VM**. That path is **not** a durable repository artifact; **E-018** records retention limits. Re-run suites locally with commands listed in E-015/E-016 to reproduce.

### Skips

- `test-semantic-report.py`: **SKIP** without `DIFFMAGIC_DATA` (unchanged).
- Live GitHub, Docker, full pipeline E2E: not run.
- Manual ZIP: blocked.
- E-013 limitations: unchanged and visible.

## E-017 — Independent cumulative security review (separate agent)

| Field | Value |
|---|---|
| Date | 2026-12-19 |
| Reviewer agent | `bc-6f88fab6-b9f9-5fa5-9102-01b47a18cc89` (not implementation agent `bc-c7d23ba7`) |
| Reviewed HEAD | `2effe74a8188d98eb288acf4f888926067f3a7b0` |
| Diff base | accepted A2 `6b3b5043ed26601ab980bb7ec938022355cdb2de` |
| Scope | Full cumulative diff A2→HEAD (tests/docs only; no `docker/` production changes) |
| Reviewer re-ran at HEAD | `scripts/test-a3-integration.py`, `scripts/test-git-security.py` — exit 0 |
| Result | No high/critical new defects in diff; E-013 residuals unchanged; findings low/info (worker log vs pipeline API sanitization, legacy REST `files/` test gap, E-015 wording). |
| Report retention | **Full reviewer report text and Cursor session URL were not copied into this repository.** Summary only; reviewer agent id above. Do not fabricate archives or URLs. |
| LIN-23 complete? | Reviewer: **no** for live GitHub, full pipeline E2E, manual ZIP — owner disposition E-018 accepts documented residuals to proceed |

## E-018 — Owner disposition and evidence alignment (LIN-23)

| Field | Value |
|---|---|
| Date | 2026-12-19 |
| Branch | `etbrem3/lin-23-phase-a3-security-integration-and-regression` |
| Doc HEAD | `9420f98ec382342f99ceacfcbb62006823e71df8` |
| Method | Documentation-only; no production or test code changes |

### Owner direction

Accept remaining review gaps as **documented known limitations** and move on. Limitations remain visible; not claimed fixed.

### Recorded limitations

1. **Worker log / pipeline disclosure (confirmed behavior):** Worker failure or verbose subprocess output can be stored in `.jobs/{run_id}.log`. Owner-authorized `GET /api/runs/{id}/pipeline` (`ApiService.get_pipeline` after `_authorize_run_id`) includes a tail of that log in multi mode for the **run owner** or **operator** only — not foreign anonymous principals (404). Response redaction/sanitization is **deferred**.
2. **Legacy missing-principal REST `GET .../files/...`:** No dedicated A3 HTTP regression; expected deny-anonymous / allow-operator contract follows `access_policy` (same as other run-derived reads).
3. **E-017 artifact:** Independent reviewer `bc-6f88fab6…` at `2effe74`; in-repo evidence is summary only.
4. **Validation transcript:** Agent-reported cumulative passes (E-015/E-016) are not replaced by an in-repo transcript file; reproduce with documented `python scripts/...` invocations.
5. **E-013 / git hooks:** E-013 remains the historical A2 accepted limitation text; A3 sentinel test is additive verification without rewriting A2 acceptance.
6. **Live GitHub, full pipeline E2E, manual ZIP:** Still open or blocked; not completed.

### Workflow

No PR, merge, rebase, deploy, or Docker rebuild by this entry.
