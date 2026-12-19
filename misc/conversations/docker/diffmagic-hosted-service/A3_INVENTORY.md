# Phase A3 serving-layer inventory

Accepted A2 base: `6b3b5043ed26601ab980bb7ec938022355cdb2de`. Static trace of `docker/serve.py`, `docker/mcp_server.py`, `docker/api_service.py`, and `docker/run_queue.py`.

## REST routes (`serve.Handler`)

| Method | Path | Auth | Behavior |
|--------|------|------|----------|
| GET | `/healthz` | none | `api.health_payload()` |
| GET | `/api/config` | per GET policy | `api.config_payload()` |
| GET | `/api/runs` | per GET policy | `api.list_runs()` |
| GET | `/api/runs/{id}` | per GET policy | `api.get_run(id)` |
| GET | `/api/runs/{id}/pipeline` | per GET policy | `api.get_pipeline(id)` |
| GET | `/api/runs/{id}/artifact.zip` | per GET policy | raw ZIP bytes |
| GET | `/api/runs/{id}/files/{path}?ref=` | per GET policy; auth before filesystem | `api.fetch_run_source_at_revision` |
| POST | `/api/runs` | mint allowed on POST | JSON `repo_url`/`repository`, `before`, `after`, `commit` → `api.start_run` |
| * | `/mcp`, `/mcp/*` | forwarded | Streamable HTTP MCP proxy to sidecar |
| GET | `/`, static | none | viewer static files under `--app` |

**No** multipart upload, ZIP LHS/RHS POST, or queue input for uploaded trees.

## MCP tools (`build_mcp`)

`start_run`, `get_run`, `wait_for_run`, `list_runs`, `get_results`, `get_file`, `get_pipeline`, `get_briefing`, `list_components`, `get_component`, `get_source`.

## MCP resources

`diffmagic://runs/{run_id}/manifest`, `diffmagic://runs/{run_id}/artifact.zip`.

## Run-derived `ApiService` reads (authorization before queue/fs)

`get_run`, `wait_for_run`, `list_runs`, `get_results`, `get_output_file`, `get_pipeline`, `get_semantic_briefing`, `list_semantic_components`, `get_semantic_component`, `get_source_context`, `fetch_run_source_at_revision`, `artifact_zip_bytes`, `read_resource`.

## Queue / worker (`RunQueue`)

- Inputs: repository URL, before/after SHA (or commit-derived parent), optional `principal_id` / `principal_kind` in multi.
- Transitions: enqueue → queued → running → done/failed; dedupe per principal scope in multi.
- Worker: subprocess `diffmagic` CLI; execute-phase public admission recheck.

## Supported input contract (anonymous public path)

JSON `POST /api/runs` with public GitHub `repo_url` and revisions only. Manual LHS/RHS ZIP upload is **not implemented** (see `A3_TEST_PLAN.md`).

## Test map (A3)

| Stream | Scripts | Notes |
|--------|---------|-------|
| Inventory (substring guards + POST regression) | `test-a3-integration.py` | `test_inventory_matches_implementation`, `test_inventory_regression_absent_post_runs_route` |
| REST/MCP HTTP (baseline cross-principal) | `test-a1-http-security.py` | All MCP tools/resources + REST proxy |
| MCP cache-backed `get_source` | `test-a3-integration.py::test_mcp_get_source_cache_backed_without_injected_fetcher` | Streamable HTTP MCP; not REST |
| REST cache-backed `GET .../files/...` | `test-a3-integration.py::test_rest_cache_backed_source_owner_success_foreign_denied` | Real handler + cache; foreign 404 before `resolve_run` |
| Orphan list/get | `test_orphan_operator_visible_anonymous_denied` | Not artifact/source routes |
| Orphan `artifact.zip` + REST source | `test_orphan_artifact_zip_and_rest_source_routes` | Operator bearer only |
| Legacy missing principal | `test_legacy_job_missing_principal_operator_only` | get + `artifact.zip`; **no** `.../files/...` case |
| Worker failure sanitization | `test_worker_failure_sanitized_no_secrets_in_job_meta_or_worker_log` | Asserts **job JSON** and **`log_event`** omit secrets; **`.log` may contain raw subprocess output** (owner-visible via `get_pipeline` — see Known limitations) |
| Service-layer source fallback | `test-source-fallback.py` | ApiService + one viewer route |
| Public POST → queue (mocked) | `test_public_post_mocked_admission_reaches_queue` | Not live GitHub |
| Git sentinel + positive control | `test-git-security.py` | E-013 (2) verification only |
| E-013 (1) proxy | `test_e013_urllib_may_install_proxy_handler_from_environment` | Characterization; **not fixed** |

**Gap:** manual LHS/RHS ZIP upload — blocked, no server contract.

## Known limitations (owner disposition 2026-12-19)

### Worker log exposure via pipeline route

- **Behavior:** `run_queue.py` appends worker subprocess output to `data/.jobs/{run_id}.log` (stdout+stderr). `api_service.py::get_pipeline` reads a tail of that file into `logs["run"]` after `_authorize_run_id`.
- **REST:** `GET /api/runs/{id}/pipeline` (`serve.py` pipeline branch).
- **Authorization:** Multi-mode anonymous principals see **404** for runs they do not own; operators with API key see all runs. **No** claim that foreign users receive log tails; **do** claim that **authorized owners** may receive secret-bearing worker output until redaction is implemented.

### Legacy missing-principal REST source (`/files/`)

- **Test coverage:** `test_legacy_job_missing_principal_operator_only` covers **get** and **`artifact.zip` only** — no `GET /api/runs/{legacy_id}/files/{path}?ref=...`.
- **Expected contract (static):** same as other run-derived reads — `fetch_run_source_at_revision` → `_authorize_run_id` → `authorize_run_access`; legacy jobs without valid anonymous ownership metadata deny anonymous principals (**404**); operator bearer succeeds.

### Evidence retention

- E-017 independent review: reviewer id and summary in `EVIDENCE.md`; full report not in-repo.
- Cumulative test transcript: agent-reported only unless re-run locally (see E-018).