# diffmagic-gitflow

GitHub Actions and tooling around [Diffmagic](https://github.com/Diffmagic/Diffmagic) — semantic diff reports for Java (and related) changes.

## Docker (local CLI + viewer)

The `app/viewer.html` report view (also used from GitHub OAuth `index.html`) shows semantic components, a per-file diff with Java highlighting, unified/side-by-side toggle, and deep links (`?run=&component=&file=&line=`). `POST /api/runs` accepts optional before/after SHAs and infers the missing end from git (parent or next commit on the default branch); see [docker/API.md](docker/API.md).

## Install

Fresh machine, nothing prebuilt (Docker ≥20.10 or Podman ≥4):

```bash
git clone https://github.com/etbrem/diffmagic-gitflow && cd diffmagic-gitflow
./install.sh                        # builds the image, serves http://127.0.0.1:8080/
```

Or use the published image instead of building Rust + Maven yourself (≈688 MB pull, no toolchain):

```bash
./install.sh --pull                 # ghcr.io/etbrem/diffmagic-gitflow:latest
# or: docker run -d --name diffmagic -p 127.0.0.1:8080:8080 \
#       -v "$PWD/data:/data" -v "$PWD/cache:/cache/repos" \
#       ghcr.io/etbrem/diffmagic-gitflow:latest serve --host 0.0.0.0
```

Or with Compose (`docker compose up -d --build`, `podman compose up -d --build`):

```bash
docker compose up -d --build        # ports/volumes/env in docker-compose.yml
```

`./install.sh --help` lists the flags (`--port`, `--bind`, `--data`, `--cache`, `--image`, `--replace`, `--foreground`, `--no-serve`). `serve` handles SIGTERM, so `docker stop` / `compose down` exit cleanly in about a second.

### Uninstall

Run `./uninstall.sh` from this checkout to stop its Compose project when available, remove the named Diffmagic container and known image refs, and empty the contents of its `data/` and `cache/` directories while keeping those directories. `./uninstall.sh --keep-data` skips every filesystem change to both paths. See `./uninstall.sh --help` for `--repo`, `--name`, `--image`, `--data`, `--cache` and `--prune-build` options.

The image is published to GHCR by [`.github/workflows/publish-image.yml`](.github/workflows/publish-image.yml) on every `main` push that touches `docker/`, `app/`, `scripts/` or `misc/files/diffmagic/diffmagicmaven/pom.xml` (tags `latest`, `main`, `sha-<sha>`, and `vX.Y.Z` for git tags; `linux/amd64` only — the build compiles difftastic and the Java modules).

**Operator guide:** [docker/README.md](docker/README.md) — build, `run`, `serve`, volumes, PUID/PGID, networking, troubleshooting.

**HTTP API:** [docker/API.md](docker/API.md) — local `/api/*` routes and OpenAPI subset. [REST integration guide](docker/REST-API-INTEGRATION.md) — complete upload/run workflow, request/response examples and a shell client.

**MCP client config:** [mcp.json.example](mcp.json.example) — stdio and streamable HTTP examples.

Conversation workspace (design, decisions, evidence): [misc/conversations/docker/diffmagic-docker/](misc/conversations/docker/diffmagic-docker/).

## GitHub App / gitflow POC (paused)

The viewer web app and reusable workflows under `app/` and `.github/workflows/` remain for the cache-backed Action path. See [misc/conversations/engineering/diffmagic-gitflow/](misc/conversations/engineering/diffmagic-gitflow/).
