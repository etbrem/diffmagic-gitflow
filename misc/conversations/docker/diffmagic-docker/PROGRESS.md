# Progress

**Snapshot (2026-12-10):** Phase 3 draft on `cursor/docker-phase3-api-hardening-c5ae`. `main` at `82668f9` (phase 1–2 merged). Hardened REST API (auth, rate limit, dedupe, retention, persistence, `/healthz`); Q-003 shared pipeline in `run-diffmagic.yml`.

**Image:** ~601 MB on VM rebuild after `COPY docker/*.py` ([EVIDENCE](EVIDENCE.md)).

## Completed (phase 3 — this branch)

- [x] Task A: API hardening modules (`server_config`, auth, rate limit, dedupe, retention, `repo_git`), docs `docker/API.md` + `docker/README.md`, `scripts/test-api-hardening.py`.
- [x] Task B: `run-diffmagic.yml` → `diffmagic-pipeline.sh`; central cache + `install-diffmagic.yml` verify paths; `test-diffmagic-pipeline-offline.sh` + updated `test-run-workflow-cache.py`.
- [x] VM E2E: API key 401/200 cached kafka ~18s, 429 rate limit, persist after restart ([EVIDENCE](EVIDENCE.md)).
- [x] Offline smoke: `docker-ci-smoke.sh` + host-network on Podman VM.

## Open

- [ ] MCP layer on REST API (D-004 future).
- [ ] `install-diffmagic.yml` dispatch after I B approval.
- [ ] Podman port-map CNI on some VMs (`DIFFMAGIC_SMOKE_HOST_NETWORK=1` workaround).
- [ ] `novel_components.py` `QualifiedName` limitation ([EVIDENCE](EVIDENCE.md)).

## Gates

Draft PR only; no merges, registry publish, or workflow dispatches. App/gitflow POC preserved.