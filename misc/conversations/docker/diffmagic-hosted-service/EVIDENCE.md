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
| Parent commit | `4857f59b01bf907e00b4079389dde9bc71565c7d` |
| Review base | `54175651691e33ecaeedb831a350b38d1443195e` |
| Cumulative diff | 25 files (docker serve/API/MCP/queue/policy + A1 tests + hosted-service docs); no ZIP/A2/deployment |
| Python | 3.12.3; venv `/tmp/dm-venv`; **mcp==1.30.0** |

### Commands executed (exit 0 unless noted)

- `/tmp/dm-venv/bin/python scripts/test-access-policy.py` — pass (`access policy tests passed`)
- `/tmp/dm-venv/bin/python scripts/test-a1-concurrency.py` — pass
- `/tmp/dm-venv/bin/python scripts/test-a1-http-security.py` — pass (includes `test_resource_error_code_rejects_false_positives`)
- `/tmp/dm-venv/bin/python scripts/test-multi-tenant.py` — pass
- `/tmp/dm-venv/bin/python scripts/test-mcp-api.py` — pass
- `/tmp/dm-venv/bin/python scripts/test-mcp-multi.py` — pass (HTTP delegate)
- `/tmp/dm-venv/bin/python scripts/test-api-hardening.py` — pass
- `/tmp/dm-venv/bin/python scripts/test-serve-pipeline.py` — pass
- `/tmp/dm-venv/bin/python scripts/test-semantic-report.py` — exit 0 (`semantic report tests passed`; logs `SKIP real-run test` when `DIFFMAGIC_DATA` unset)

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
