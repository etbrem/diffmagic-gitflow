# Progress

**Snapshot (2026-12-10):** Draft PR #24 (`cursor/docker-phase1-7781`). Docker image **VERIFIED** (build, `run`, `serve`, P-003 local viewer). Image slimmed to **~631 MB** (from **~3.3 GB**). Bind mounts work with **PUID/PGID** (no manual `chown`).

## Completed

- [x] P-003 local viewer: `/api/config`, `viewer.html`, `startLocalViewer`, index auto-redirect when served by Docker (`VERIFIED` headless + screenshot).
- [x] `serve`: tolerant `/data` layouts, rescan per request, flat artifact ZIP from extracted dir, optional `/api/runs/.../files/...` source reads from git cache (`VERIFIED`).
- [x] Entrypoint: root + `gosu`, `PUID`/`PGID`, writable `HOME` for Maven, flat ZIP packaging (`VERIFIED`).
- [x] Slim runtime: builder `/build/install` tree only (JRE in runtime; no Rust/JDK in final image) (`VERIFIED`).
- [x] E2E `apache/kafka` `911dc8d2`→`7ac0725f` (~16 s run with cache), offline tests (`VERIFIED`).

## Open

- [ ] P-004 browser-started runs + queue.
- [ ] Q-003 optional workflow → shared pipeline script.
- [ ] `install-diffmagic.yml` dispatch after I B approval (cache republish).
- [ ] Podman bridge DNS on cloud VM: still needs `--network=host` (documented D-006); not fixable in-repo.
- [ ] `novel_components.py` `QualifiedName` rename on `diffmagic` `bbb72dd`→`f3a7d4` — upstream limitation (`OPEN`, see EVIDENCE).

## Gates

Unchanged: draft PR only, no merges, no registry publish, no workflow dispatches, App/gitflow POC preserved.