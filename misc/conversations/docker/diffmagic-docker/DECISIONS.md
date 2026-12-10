# Decisions

## D-001 — Docker is the current focus; the App/gitflow POC is kept and paused

**Status:** Accepted (I B, 2026-12-10).

Docker is the current product focus. The GitHub App, OAuth, gh-pages viewer and reusable-gitflow work was a POC; it is **kept and paused**, not removed. We may still use it. Do not delete or disable its code, workflows, branches, the gh-pages site or the GitHub App.

## D-002 — Package Diffmagic as a Docker image with CLI and serve modes

**Status:** Accepted.

One image supports both a local CLI (`run`, `version`) and an optional local web host (`serve`) for the viewer. Details are proposals in [DESIGN.md](DESIGN.md#proposed-design).

## D-003 — Public repositories first, no credentials

**Status:** Accepted.

Phase 1 handles public repositories only. The container must not need a GitHub login, token or GitHub App credentials. Proposed input method: `git clone` + `git diff` rather than the unauthenticated GitHub REST API ([P-002](#p-002--git-clone--git-diff-input-picker-for-public-repos)).

## D-004 — Future self-hosted website, REST API and MCP server, deferred

**Status:** Accepted as a future direction; not in phase 1.

Later we will host our own Docker deployment that serves Diffmagic as a website plus a REST API plus an MCP server. Keep phase 1 interfaces (CLI, artifact layout, local server endpoints) simple enough to extend, but do not build these now.

## D-005 — Repository directory layout

**Status:** Accepted (I B, 2026-12-10).

Organize the repository into separate directories:

| Directory | Contents |
|---|---|
| `docker/` | Dockerfile, entrypoint, local server |
| `app/` | The viewer web app plus the GitHub App/auth pages |
| `scripts/` | Shared pipeline and helper scripts (materialize, staging, `diffmagic-pipeline.sh`) |
| `.github/workflows/` | Workflows stay here, as GitHub requires |

Do the reorganization on its own branch. Move rather than delete, and keep the existing workflows working by updating the paths they reference. See [DESIGN.md](DESIGN.md#target-repository-layout).

## P-001 — Shared pipeline script

**Status:** Accepted (2026-12-10). Docker and GitHub Actions.

`scripts/diffmagic-pipeline.sh` implements layout setup, `mvn exec:java`, and `stage-diffmagic-artifact.sh`. The Docker entrypoint and `run-diffmagic.yml` call it (Q-003). Central support cache includes `diffmagic-pipeline.sh` beside `materialize.py` / `stage-diffmagic-artifact.sh`.

## D-009 — Public-hosting API hardening (env-configurable)

**Status:** Accepted (agent, 2026-12-10).

Optional `DIFFMAGIC_API_KEY` (Bearer), configurable GET protection, per-IP POST rate limiting, queue length cap, dedupe on `(repo, before, after)`, retention envs, persisted `.jobs` state with interrupted runs failed on restart, `/healthz`, structured stderr logs, and security tests. Defaults preserve localhost-friendly behavior when no API key is set.

## P-002 — git clone + git diff input picker for public repos

**Status:** Implemented for Docker (`scripts/materialize-public-git.py`); Actions still use `materialize.py`. See [DESIGN.md](DESIGN.md#input-preparation).

## P-003 — Viewer local-mode data adapter

**Status:** Implemented for Docker serve (2026-12-10). `app/viewer-local*.mjs`, `app/viewer.html`, `/api/config`, `/api/runs`, local ZIP load via `verifyArtifactOffline`. GitHub sign-in path unchanged for gh-pages/auth.

## P-004 — Browser-started runs with a single-job queue

**Status:** Implemented (groundwork, 2026-12-10). `POST /api/runs` + worker in `docker/run_queue.py`; viewer form in local mode; single concurrent job. Hosted/MCP layers still deferred ([D-004](#d-004--future-self-hosted-website-rest-api-and-mcp-server-deferred)).

## D-006 — Podman host networking for image build and `run`

**Status:** Accepted (agent, 2026-12-10).

On the cloud VM, Podman’s default container network could not resolve DNS for `apt`/`git` during `docker build` and `diffmagic run`. Document and use `--network=host` for build and for `run` when cloning public repos. Fully qualify base image references (`docker.io/library/eclipse-temurin:…`) because unqualified registries are not configured in `/etc/containers/registries.conf`. Passing `--dns 8.8.8.8` did not fix DNS on this VM; treat `--network=host` as the portable workaround here, not a universal requirement.

## D-007 — Runtime identity for bind mounts (PUID/PGID + gosu)

**Status:** Accepted (agent, 2026-12-10).

The container entrypoint starts as **root**, aligns writable dirs (`/data`, `/cache/repos`, workspace, Files, `HOME/.m2`), then drops to `PUID`/`PGID` (default: ownership of `/data`, else `10001`) via **gosu**. Avoids host `chown` before `docker run`.

## D-008 — Slim runtime artifact tree

**Status:** Accepted (agent, 2026-12-10).

The builder stage assembles `/build/install/Diffmagic` with only the `difft` binary, Java Maven outputs, and Python scripts. The runtime stage copies that tree instead of full git checkouts/build sources, reducing image size from ~3.3 GB to ~631 MB on the verified VM build.
