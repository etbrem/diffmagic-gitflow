# Evidence — Docker phase 1 (`cursor/docker-phase1-7781`)

## Layout reorganization (D-005)

**VERIFIED (local):** `git mv` moved `misc/conversations/engineering/diffmagic-gitflow/proof/` → `app/` and `.github/scripts/` → `scripts/`; added `docker/`. Workflows now reference `scripts/` and `.diffmagic-central/scripts/`; historical smoke assertions for old commit paths (`.github/scripts/...` at `5ab9e75`..`04a7dc8`) unchanged per DESIGN.md.

## Offline tests

| Suite | Result | Notes |
|---|---|---|
| `python3 scripts/test-materialize.py` | PASS | 14 tests |
| `python3 scripts/test-run-workflow-cache.py` | PASS | cache contract |
| `python3 scripts/test-stage-diffmagic-artifact.py` | PASS | manifest schema 2 staging |
| `app/test-*.mjs` (except skip) | PASS | `test-viewer-core.mjs` SKIP without `DIFFMAGIC_ARTIFACT_DIR` |
| `app/test-workflow-contract.mjs` | PASS | updated cache-key count (5) to match workflows |

## Git materializer (P-002 partial)

**REPORTED:** `scripts/materialize-public-git.py` clones `Bitroix1/change_viewer` and materializes an empty diff for `e726e9a`..`e726e9a` without credentials.

## Docker image

**OPEN:** `docker` CLI is not installed on this cloud VM (`docker: command not found`). Multi-stage `docker/Dockerfile`, `docker/entrypoint.sh` (`run` / `serve` / `version`), `docker/serve.py`, and `scripts/diffmagic-pipeline.sh` are present but **not** build-verified here.

## End-to-end `run` on a public repo

**OPEN:** Needs a machine with Docker (or a local toolchain build) to compile pinned Difftastic/Java and compare output to an Actions artifact (Kafka or adjacent Java commits).