# Progress

**Snapshot (2026-12-10):** Phase 1 image builds and runs on Podman (Docker CLI emulation) with `sudo docker build --network=host`. `diffmagic run` and `diffmagic serve` are **VERIFIED** on this VM for public repos. Draft PR #24 on `cursor/docker-phase1-7781`.

`main` at start: `ac9fd2e`. Branch HEAD: `035ab884` (pre-push).

## Completed this round

- [x] D-005 layout (`VERIFIED` offline tests).
- [x] Docker image build with pinned toolchain (`VERIFIED` — ~151s build, image ~3.3 GB reported by `docker images`).
- [x] `diffmagic version` prints pinned SHAs and runtime versions (`VERIFIED`).
- [x] `diffmagic run` end-to-end on `apache/kafka` (2 Java files, adjacent commits) and `Bitroix1/diffmagic` (`VERIFIED` artifact layout schema 2).
- [x] `diffmagic serve` + `curl` `/`, `/api/runs`, artifact ZIP (`VERIFIED`).
- [x] `test-viewer-core.mjs` offline path via `DIFFMAGIC_ARTIFACT_ZIP` (`VERIFIED` on Kafka Docker artifact).

## Next actions

1. Optional: document Podman rootless (`uidmap`) vs `sudo podman` and `--network=host` in operator docs (Q-005).
2. P-003: viewer `serve` local adapter in the browser (hide GitHub sign-in when using `/api/runs`).
3. Q-003: optionally wire `run-diffmagic.yml` to `scripts/diffmagic-pipeline.sh`.
4. After I B approves: dispatch `install-diffmagic.yml` for `.diffmagic-central/scripts/` cache refresh.

## Gates

Unchanged: no merges, force-pushes, gh-pages/App changes, or registry publish; no secrets in repo.

## Blockers / caveats

- **Mount permissions:** bind-mount `/out` and `/cache/repos` writable by UID `10001` (`diffmagic` user).
- **change_viewer@e726e9a same-SHA smoke:** empty diff is expected (`before` = `after`); not a materializer bug.
- **Some commit pairs fail pipeline semantics** (e.g. `Bitroix1/diffmagic` `bbb72dd`..`f3a7d44` — `novel_components.py` `QualifiedName` assertion); use known-good pairs or curated fixtures.
- **Curated Kafka fixture** (`change_viewer` `diff-files/0-kafka`) is not the same as arbitrary `apache/kafka` SHAs; Docker run used live `apache/kafka` commits `911dc8d2`..`7ac0725f` (2 `.java` files).