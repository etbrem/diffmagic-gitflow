# Progress

**Snapshot (2026-12-16):** Rich report + SHA inference work on `cursor/diffmagic-rich-report-impl-d343` (draft PR #28). Live Kafka/junit4 REST/MCP E2E was verified on the agent VM — see [EVIDENCE.md](EVIDENCE.md) (2026-12-11 section). A separate investigation now documents the Docker run materializer and a proposed API-backed alternative in [MATERIALIZATION.md](MATERIALIZATION.md).

**Image:** ~656 MB with `mcp==1.30.0` ([EVIDENCE](EVIDENCE.md)).

## Completed
- [x] API hardening (auth, rate limit, dedupe, retention, `/healthz`, persistence).
- [x] Q-003 `run-diffmagic.yml` → `diffmagic-pipeline.sh`.
- [x] MCP (`docker/mcp_server.py`, `ApiService`, tools/resources, [MCP.md](../../../../docker/MCP.md)).
- [x] CI green on PR #26 (pre-MCP push); MCP tests in `docker-ci.yml` smoke.
- [x] Documented current clone-backed changed-file materialization and the API-backed alternative; no pipeline code changed. See [MATERIALIZATION.md](MATERIALIZATION.md).
- [x] API-backed changed-file materializer for Docker runs (`scripts/materialize-public-api.py`) + `auto|api|git` dispatcher (`scripts/materialize-public.py`, default `auto`, API with Git fallback, optional `GITHUB_TOKEN`), offline tests green in container, byte-identical trees on one live pair. See [MATERIALIZATION.md](MATERIALIZATION.md).

## Open
- [ ] Run the 10–20 pair git-vs-API benchmark from [GitHub issue #36](https://github.com/etbrem/diffmagic-gitflow/issues/36) and review the PR for `feat/api-materializer` ([MATERIALIZATION.md](MATERIALIZATION.md)).
- [ ] `install-diffmagic.yml` dispatch after I B approval.
- [ ] Public multi-tenant website (D-004 remainder).
- [ ] Podman port-map / nested `userns=host` notes for MCP stdio clients.

## Gates
Draft PR only; no merges, registry publish, or workflow dispatches. Materializer implementation remains proposed work; no implementation, benchmark, or default-backend switch has been authorized by this documentation task.
