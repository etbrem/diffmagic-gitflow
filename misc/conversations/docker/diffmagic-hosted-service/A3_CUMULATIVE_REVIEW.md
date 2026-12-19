# A3 implementation self-assessment (same session)

**Not an independent security review.** The owner-required independent cumulative review gate remains **open** until a separate reviewer/session inspects the cumulative diff from accepted A2 HEAD `6b3b5043ed26601ab980bb7ec938022355cdb2de` through the corrected A3 branch HEAD.

## Executable coverage summary (this session)

| Area | What runs | Gap |
|------|-----------|-----|
| MCP `get_source` cache-backed | `test-a3-integration.py::test_mcp_get_source_cache_backed_without_injected_fetcher` | Not live GitHub |
| REST `GET .../files/...` cache-backed | `test_rest_cache_backed_source_owner_success_foreign_denied` (owner + foreign 404; auth before `resolve_run`) | Not github fallback path in this test |
| Orphan list/get | `test_orphan_operator_visible_anonymous_denied` | — |
| Orphan `artifact.zip` + REST source | `test_orphan_artifact_zip_and_rest_source_routes` | Orphan MCP resources/tools not separately re-listed |
| Legacy missing principal | get + `artifact.zip` operator vs anonymous; **no** legacy `.../files/...` REST case yet | Add if owner wants parity |
| Worker failure secrets | `test_worker_failure_sanitized_no_secrets_in_job_meta_or_worker_log` (job JSON + worker `.log` + patched `log_event`) | Not full HTTP access logs / Docker |
| E-013 (1) HTTP proxy | Characterization test only | **Not fixed** |
| E-013 (2) Git hooks | Sentinel + positive control in `test-git-security.py` | Not proof for all Git verbs |
| Manual LHS/RHS ZIP | **Blocked** — not implemented | No server contract |

## E-013 limitations (unchanged)

1. Ambient HTTP proxy may affect urllib admission/public-source clients.  
2. Hook isolation: strengthened verification; not a complete remediation claim.

## Residual risks

Live GitHub clone/fetch, full pipeline E2E, Docker/deployment, and manual ZIP upload remain out of scope or blocked.