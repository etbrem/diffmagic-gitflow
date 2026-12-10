# Progress

**Snapshot (2026-12-10):** Phase 1 implementation on branch `cursor/docker-phase1-7781` off `ac9fd2e`. Repository layout reorganization (D-005) is done. Shared `scripts/diffmagic-pipeline.sh`, `scripts/materialize-public-git.py`, and `docker/` (Dockerfile, entrypoint, serve) are in place. GitHub App / gitflow POC code remains under `app/` and workflows are path-updated only.

`main` at start: `ac9fd2e`.

## Completed this round

- [x] D-005 layout: `app/`, `scripts/`, `docker/`; workflows and tests updated (`VERIFIED` offline).
- [x] P-001 shared pipeline script used by Docker entrypoint (`REPORTED` in repo; Actions still inline per Q-003).
- [x] P-002 git-clone materializer for public repos (`REPORTED` empty-diff smoke).
- [x] Multi-stage `docker/Dockerfile` with pins from DESIGN.md (`OPEN` — not built on this VM).

## Next actions

1. Build the image on a Docker host; run `diffmagic run` on two adjacent commits of a small public Java repo; compare artifact layout and manifest schema 2 to an Actions run (`OPEN`).
2. Exercise `serve` + viewer local-mode adapter (P-003) against `/data` (`OPEN`).
3. Optionally switch `run-diffmagic.yml` to call `scripts/diffmagic-pipeline.sh` after cache restore (Q-003).
4. Re-run `install-diffmagic.yml` after merge so consumer central-support caches repopulate at `.diffmagic-central/scripts/` (`OPEN` — needs workflow dispatch approval).

## Gates

- No merges, force-pushes or history rewrites without I B's okay.
- Do not remove the App/gitflow POC; do not touch gh-pages or the GitHub App.
- Do not publish an image to any registry.
- No credentials in the image, docs or logs.