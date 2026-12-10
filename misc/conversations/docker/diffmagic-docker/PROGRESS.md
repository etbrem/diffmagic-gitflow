# Progress

**Snapshot (2026-12-10):** Phase 3 + MCP on `cursor/docker-phase3-api-hardening-c5ae` (draft PR #26). `main` at `82668f9`. REST hardening, Q-003 pipeline, MCP layer (stdio + `/mcp`).

**Image:** ~656 MB with `mcp==1.30.0` ([EVIDENCE](EVIDENCE.md)).

## Completed

- [x] API hardening (auth, rate limit, dedupe, retention, `/healthz`, persistence).
- [x] Q-003 `run-diffmagic.yml` → `diffmagic-pipeline.sh`.
- [x] MCP (`docker/mcp_server.py`, `ApiService`, tools/resources, [MCP.md](../../../../docker/MCP.md)).
- [x] CI green on PR #26 (pre-MCP push); MCP tests in `docker-ci.yml` smoke.

## Open

- [ ] `install-diffmagic.yml` dispatch after I B approval.
- [ ] Public multi-tenant website (D-004 remainder).
- [ ] Podman port-map / nested `userns=host` notes for MCP stdio clients.

## Gates

Draft PR only; no merges, registry publish, or workflow dispatches.