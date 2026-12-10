# Progress

**Snapshot (2026-12-10):** Phase 1 merged to `main` (`e003377`). Phase 2 in draft PR on `cursor/docker-phase2-api-ci-docs-c7fb`: operator docs, Docker CI workflow, `POST /api/runs` single-job queue (P-004 groundwork), OpenAPI subset, viewer run form.

**Image:** ~631 MB slim runtime ([EVIDENCE](EVIDENCE.md)).

## Completed (phase 1 — merged)

- [x] D-005 layout, pipeline script, Dockerfile, `run` / `serve` / `version`, P-003 local viewer, PUID/PGID (D-007), slim install tree (D-008).

## Completed (phase 2 — this branch)

- [x] `docker/README.md` + root `README.md` link; `docker/API.md` OpenAPI-ish subset (MCP noted as future).
- [x] `.github/workflows/docker-ci.yml` — build + `scripts/docker-ci-smoke.sh` (no registry push). Smoke script binds `0.0.0.0` for published ports + JSON readiness retries (fixes GHA empty `/api/config`).
- [x] P-004 groundwork: `docker/run_queue.py`, `POST /api/runs`, `GET /api/runs/{id}` status + log tail; `DIFFMAGIC_ALLOW_POST_RUNS=0` read-only serve.
- [x] Viewer local form + polling (`app/viewer-local*.mjs`).
- [x] E2E VM: POST `apache/kafka` `911dc8d2`→`7ac0725f` (~20 s), viewer screenshot ([EVIDENCE](EVIDENCE.md)).

## Open

- [ ] Q-003 optional workflow → shared pipeline script.
- [ ] `install-diffmagic.yml` dispatch after I B approval.
- [ ] Podman bridge DNS / port-map on some VMs (`--network=host` workaround, D-006).
- [ ] MCP layer on REST API (D-004 future).
- [ ] `novel_components.py` `QualifiedName` rename limitation ([EVIDENCE](EVIDENCE.md)).

## Gates

Draft PR only; no merges, registry publish, or workflow dispatches. App/gitflow POC preserved.