# Diffmagic Docker (operators)

Phase 1 packages the Diffmagic pipeline as a single image with a CLI (`run`), a local viewer (`serve`), and optional `POST /api/runs` to queue public-repo runs from the browser. Public GitHub repositories only — no tokens or GitHub App credentials.

## Quick install

Everything the image runs is in this repository, but the build fetches pinned toolchains (Temurin, Rust 1.75.0, Maven 3.8.7, difftastic, PyPI, Maven Central), so the fastest path on a fresh machine is the prebuilt image:

```bash
git clone https://github.com/etbrem/diffmagic-gitflow && cd diffmagic-gitflow
./install.sh --pull          # ghcr.io/etbrem/diffmagic-gitflow:latest, serves 127.0.0.1:8080
```

`./install.sh` without `--pull` builds `docker/Dockerfile` first (10–25 min, needs outbound HTTPS). Both steps are also available separately:

```bash
docker compose up -d --build   # docker-compose.yml: ports, ./data + ./cache mounts, healthcheck
podman compose up -d --build   # same file; podman-compose is the podman 5 provider
docker pull ghcr.io/etbrem/diffmagic-gitflow:latest
```

`install.sh` picks Docker or Podman, passes `--network host` to `podman build` automatically, waits for `/healthz`, and only passes `PUID`/`PGID` when you export them (otherwise the entrypoint adopts the owner of `/data`, else 10001). It skips `--restart` under rootless Podman, where restart policies need `systemctl --user enable podman-restart`.

Image tags are published by `.github/workflows/publish-image.yml` on `main` pushes touching `docker/`, `app/`, `scripts/` or `misc/files/diffmagic/diffmagicmaven/pom.xml`: `latest`, `main`, `sha-<full sha>`, and `vX.Y.Z` for git tags (`linux/amd64` only). If the pull gets `denied`/`unauthorized`, set the package visibility to public (Packages → diffmagic-gitflow → Package settings) — for a public repository the token-published package should already be public.

`serve` installs SIGTERM/SIGINT handlers, so `docker stop` / `compose down` exit 0 in about a second instead of waiting out the grace period for a SIGKILL.

## Uninstall

From the checkout, run `./uninstall.sh` to stop its Compose project when available, remove the named Diffmagic container and known Diffmagic images, then empty the contents of the configured data/cache bind-mount directories while keeping both directories. Pass `--keep-data` to retain runs and cached repositories; it skips every filesystem change to either path. The script accepts the same `DIFFMAGIC_REPO`, `DIFFMAGIC_NAME`, `DIFFMAGIC_IMAGE`, `DIFFMAGIC_DATA_DIR` and `DIFFMAGIC_CACHE_DIR` overrides, plus matching `--repo`, `--name`, `--image`, `--data` and `--cache` flags. `--prune-build` explicitly opts into global build-cache pruning. See `./uninstall.sh --help` for all options.

## Build

From the repository root:

```bash
docker build -f docker/Dockerfile -t diffmagic:local .
```

On some Podman hosts (including the project cloud VM), the default bridge network cannot resolve DNS during build or `git clone`. Use host networking:

```bash
sudo docker build --network=host -f docker/Dockerfile -t diffmagic:local .
```

Fully qualify base images if your registry config requires it (`docker.io/library/eclipse-temurin:…` — already set in `docker/Dockerfile`).

`misc/files/<repo>/` is a local overlay: each file there, in the upstream repo's own layout, replaces the pinned upstream file in the image (for example `misc/files/diffmagic/diffmagicmaven/src/main/java/Main.java` and `misc/files/difftastic_for_diffmagic/diffmagic.sh`). `misc/files/diffmagic/diffmagicmaven/pom.xml` replaces the pinned `diffmagicmaven/pom.xml` the same way. `--build-arg OVERLAY=off` builds the pristine pins. The overlay is applied after the instrumentation patches, so use `--build-arg INSTRUMENTATION=off` when building overlaid code.

## Commands

| Command | Purpose |
|---|---|
| `diffmagic version` | Pinned tool SHAs and runtime versions |
| `diffmagic run …` | Clone a public repo, diff two commits, write artifact dir + ZIP |
| `diffmagic run-upload …` | Diff two local LHS/RHS source trees (`--lhs DIR --rhs DIR --out DIR [--prefix] [--source-id]`) |
| `diffmagic serve` | HTTP server for `app/`, `/api/*`, and `/mcp` (streamable HTTP) |
| `diffmagic mcp` | MCP server over stdio (tools + resources) |

Entrypoint: `/usr/local/bin/diffmagic` (see `docker/entrypoint.sh`).

### `run` (CLI)

```bash
docker run --rm --network=host \
  -v "$PWD/out:/data" \
  -v "$PWD/cache:/cache/repos" \
  diffmagic:local run apache/kafka \
  911dc8d2663813a59d2b47364d1807c709bedf4b \
  7ac0725f2d8bda9bba7a6f2656c902860f568bf5 \
  --out /data/kafka-demo
```

Repository argument: `OWNER/REPO` or `https://github.com/OWNER/REPO` (https `github.com` only).

Outputs under `--out`:

- `diffmagic-<hash>/` — extracted artifact (manifest, outputs, provenance)
- `diffmagic-<hash>.zip` — flat ZIP at archive root (viewer-friendly)
- `timings.json` — per-step pipeline timings (`materialize`, `provenance`, `java`, `stage`, `package`) with `duration_ms`/`status` and `total_ms`, plus the same `[timing]` lines in the run log

The local viewer's report header has a **Pipeline** button that shows those step durations and the captured run/diffmagic logs (`GET /api/runs/{id}/pipeline`, `?tail=` to cap).

### `serve` (viewer + API)

```bash
docker run --rm --network=host -p 8080:8080 \
  -v "$PWD/data:/data" \
  -v "$PWD/cache:/cache/repos" \
  diffmagic:local serve --host 0.0.0.0 --port 8080
```

Open `http://127.0.0.1:8080/` — `serve` responds with **302 → `/viewer.html`** (no GitHub sign-in; legacy `/auth/*` URLs redirect the same way). API reference: [API.md](API.md).

Environment (see [API.md](API.md) for full list):

| Variable | Default | Meaning |
|---|---|---|
| `DIFFMAGIC_AUTH_MODE` | inferred: `operator` with API key, otherwise `local` | Explicit `local`, `operator`, or `multi`; multi requires a session secret |
| `DIFFMAGIC_API_KEY` | (unset) | Operator all-runs credential; protects POST, and GET only when configured below |
| `DIFFMAGIC_SESSION_SECRET` | (unset) | Required in `multi`; rotating it invalidates outstanding principal tokens |
| `DIFFMAGIC_GET_REQUIRES_API_KEY` | `0` | Protect `GET /api/*` in operator mode when key is set |
| `DIFFMAGIC_ALLOW_POST_RUNS` | `1` | Set `0` for read-only serve |
| `DIFFMAGIC_RATE_LIMIT_POST_PER_MIN` / `DIFFMAGIC_RATE_LIMIT_BURST` | `6` / `3` | Per-client POST token bucket |
| `DIFFMAGIC_MAX_QUEUE_LENGTH` | `32` | Queued+running cap (`503` when full) |
| `DIFFMAGIC_MAX_PARALLEL_RUNS` | `4` | Analysis runs executed concurrently (each with its own workspace/Files dir) |
| `DIFFMAGIC_RUN_TIMEOUT_SEC` | `7200` | Max seconds per queued run |
| `DIFFMAGIC_MAX_RUNS` / `DIFFMAGIC_MAX_DATA_BYTES` / `DIFFMAGIC_MAX_RUN_AGE_SEC` | `0` | Retention bounds; zero disables that bound |
| `DIFFMAGIC_MAX_REPO_BYTES` | `0` | Clone cache size cap for `run` / queue |
| `DIFFMAGIC_MATERIALIZER` | `auto` | `auto`: GitHub API tree walk with `GITHUB_TOKEN`/`GH_TOKEN`, else the `.diff` + raw-download mode (no clone); falls back to git on failure. `api`, `diff` or `git` forces one |
| `DIFFMAGIC_MATERIALIZE_WORKERS` | `16` | Concurrent blob downloads (1-64) |
| `DIFFMAGIC_REPO_CACHE` | `/cache/repos` | Git clone cache |
| `DIFFMAGIC_GITHUB_FETCH` | `1` | Per-file GitHub fallback when the cache cannot serve a source file (`0` = cache only) |
| `DIFFMAGIC_UPLOAD_*` | documented defaults in [API.md](API.md) | Request, archive, file, tree, entry-count, ratio, TTL and active-session bounds |
| `GITHUB_TOKEN` / `GH_TOKEN` | (unset) | Optional token for API/diff materialization (private repos, higher rate limit) and the fallback |
| `PUID` / `PGID` | ownership of `/data`, else `10001` | User after privilege drop |

Compose forwards these settings from the invoking shell or its interpolation `.env` file.

## Local source uploads

For code that is not a public GitHub repository, `serve` accepts two uploaded source trees and runs the same diff pipeline over them. Each side (LHS/RHS) is either one ZIP archive or a set of individual files:

```bash
# create a session (multi mode also sets the principal cookie)
curl -s -X POST http://127.0.0.1:8080/api/uploads \
  -H 'Content-Type: application/json' \
  -d '{"inputs":{"lhs":{"mode":"files"},"rhs":{"mode":"files"}}}'

# upload one file per PUT, then finalize to enqueue the run
curl -s -X PUT --data-binary @old/A.java \
  http://127.0.0.1:8080/api/uploads/<id>/lhs/files/A.java
curl -s -X PUT --data-binary @new/A.java \
  http://127.0.0.1:8080/api/uploads/<id>/rhs/files/A.java
curl -s -X POST http://127.0.0.1:8080/api/uploads/<id>/finalize
```

Archive mode uses `PUT …/<side>/archive` with a ZIP body instead. Uploaded runs join the same bounded run queue and are viewed like any other run; they skip GitHub admission, SHA resolution and dedupe, and their source files are read from the upload (`X-Diffmagic-Source: upload`). Upload ids are owner-checked, not credentials. Sessions expire after 2 hours by default; limits and the full route/status contract are in [API.md](API.md). The repository workflow (`POST /api/runs` with `{"repo_url","before","after"}`) is unchanged and separate.

## PUID / PGID and volumes

The entrypoint starts as **root**, fixes permissions on `/data`, `/cache/repos`, Maven `HOME/.m2`, and pipeline workspace paths, then drops to `PUID:PGID` via **gosu**. Bind mounts usually work without manual `chown` on the host:

```bash
mkdir -p ./data ./cache
docker run --rm -e PUID="$(id -u)" -e PGID="$(id -g)" \
  -v "$PWD/data:/data" -v "$PWD/cache:/cache/repos" \
  diffmagic:local version
```

## `/data` layout

`serve` rescans `/data` on every API request.

| Layout | Example | Listed run id |
|---|---|---|
| Nested job output | `/data/<job-id>/diffmagic-abc/` | `<job-id>` |
| Flat artifact dir | `/data/my-run/manifest.json` | `my-run` |
| ZIP only | `/data/my-run.zip` | `my-run` (stem) |
| Queue metadata | `/data/.jobs/*.json` | (not listed; drives `GET /api/runs/{id}` while queued) |

Prefer one artifact per subdirectory when using CLI `run --out /data/<name>` so the run id matches the folder name.

## Networking

- **`run`** needs outbound HTTPS/Git for `git clone` (public repos).
- **`serve`** defaults to `127.0.0.1`; use `--host 0.0.0.0` only with `DIFFMAGIC_API_KEY` and rate limits on untrusted networks.
- **Cloud VM / Podman:** if bridge DNS fails (`bad address`), use `--network=host` for build and run (see [D-006](../misc/conversations/docker/diffmagic-docker/DECISIONS.md)). `--dns 8.8.8.8` alone did not fix DNS on that VM.

## REST API (summary)

Read-only: `GET /api/config`, `GET /api/runs`, `GET /api/runs/{id}`, `GET /api/runs/{id}/pipeline`, artifact ZIP and source file routes.

Write (optional): `POST /api/runs` with `{"repo_url","before","after"}` — single-job queue (one run at a time; difft uses a fixed filesystem path). Local source trees use the staged `/api/uploads` routes instead (see above). Details in [API.md](API.md).

## Troubleshooting

| Symptom | Things to check |
|---|---|
| `apt` / `git clone` DNS errors during build or run | `--network=host`; qualified image names |
| Permission denied on `/data` or `.m2` | Set `PUID`/`PGID` to match mount ownership |
| Maven / pipeline symlink errors | Writable `Diffmagic/` tree (entrypoint chmod); do not run as wrong user without `PUID` |
| `POST /api/runs` → 409 | Another job queued or running — wait or inspect `GET /api/runs/{id}` |
| `POST /api/runs` → 403 | `DIFFMAGIC_ALLOW_POST_RUNS=0` |
| Viewer empty run list | Artifact must include `manifest.json`; refresh runs; check volume mount path |
| Source file 404 in report | Repo must be in `/cache/repos` from a prior `run` or queued run |

## Tests (offline)

```bash
python3 scripts/test-materialize.py
python3 scripts/test-serve-discovery.py
python3 scripts/test-serve-pipeline.py
python3 scripts/test-run-queue.py
python3 scripts/test-api-hardening.py
python3 scripts/test-mcp-api.py
python3 scripts/test-mcp-integration.py
python3 scripts/test-run-workflow-cache.py
bash scripts/test-diffmagic-pipeline-offline.sh
node --test app/test-viewer-local-static.mjs
node app/test-viewer-pipeline.mjs
```

CI runs a subset plus image build smoke — see `.github/workflows/docker-ci.yml`.
