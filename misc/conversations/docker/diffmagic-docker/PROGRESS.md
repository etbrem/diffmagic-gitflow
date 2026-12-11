# Progress

**Snapshot (2026-12-11):** Rich report + SHA inference on `cursor/diffmagic-rich-report-impl-d343` (draft PR #28). Live Kafka/junit4 E2E on agent VM — [EVIDENCE.md](EVIDENCE.md) (2026-12-11 section).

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