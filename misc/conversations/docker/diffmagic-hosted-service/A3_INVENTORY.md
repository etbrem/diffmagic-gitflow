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

| Stream | Scripts |
|--------|---------|
| Inventory constants | `scripts/test-a3-integration.py` (`test_inventory_matches_implementation`) |
| REST/MCP HTTP integration | `test-a3-integration.py`, `test-a1-http-security.py` (baseline) |
| Legacy/orphan/operator | `test-a3-integration.py` |
| Cache-backed `get_source` HTTP/MCP | `test-a3-integration.py`, `test-source-fallback.py` |
| Public POST → queue (mocked admission/worker) | `test-a3-integration.py` |
| Git adversarial + sentinel hook | `test-git-security.py` |
| E-013 proxy characterization | `test-a3-integration.py` (not isolation proof) |
| Failure / diagnostics | `test-a3-integration.py`, `test-api-hardening.py` |