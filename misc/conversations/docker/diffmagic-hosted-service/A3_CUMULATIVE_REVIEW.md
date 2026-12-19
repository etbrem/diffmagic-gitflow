# A3 implementation self-assessment (same session)

**Not an independent security review.** Independent cumulative review was performed by a **separate agent** — see **E-017** (`bc-6f88fab6-b9f9-5fa5-9102-01b47a18cc89`, reviewed HEAD `2effe74a8188d98eb288acf4f888926067f3a7b0`). The full reviewer report was **not** archived in this repository (E-018).

## Executable coverage summary

| Area | What runs | Limitation (accepted for next phase) |
|------|-----------|--------------------------------------|
| MCP `get_source` cache-backed | `test_mcp_get_source_cache_backed_without_injected_fetcher` | Not live GitHub |
| REST `GET .../files/...` cache-backed | `test_rest_cache_backed_source_owner_success_foreign_denied` | Not legacy-job fixture; not github fallback in that test |
| Orphan list/get | `test_orphan_operator_visible_anonymous_denied` | — |
| Orphan `artifact.zip` + REST source | `test_orphan_artifact_zip_and_rest_source_routes` | Operator only for orphan disk data |
| Legacy missing principal | get + `artifact.zip` | **No** REST `.../files/...` regression; contract from `access_policy` only |
| Worker / pipeline diagnostics | Metadata + `log_event` asserts in A3 tests | **Confirmed behavior:** owner-visible `get_pipeline` may include raw worker log tail; redaction **deferred** |
| E-013 (1) HTTP proxy | Characterization | **Not fixed** (accepted A2) |
| E-013 (2) Git hooks | Sentinel + positive control (`test-git-security.py`) | A3 verification only; **E-013** remains A2 acceptance record |
| Manual LHS/RHS ZIP | Blocked | No server contract |
| Live GitHub / full pipeline E2E | Not run | Open per plan |

## Owner disposition (2026-12-19)

Owner accepts the table above as **known limitations** for proceeding; none are treated as silently fixed. See `A3_TEST_PLAN.md` (Owner disposition) and **E-018** in `EVIDENCE.md`.