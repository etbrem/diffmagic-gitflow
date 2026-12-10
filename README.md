# diffmagic-gitflow

GitHub Actions and tooling around [Diffmagic](https://github.com/peleghila/diffmagic) — semantic diff reports for Java (and related) changes.

## Docker (local CLI + viewer)

**Operator guide:** [docker/README.md](docker/README.md) — build, `run`, `serve`, volumes, PUID/PGID, networking, troubleshooting.

**HTTP API:** [docker/API.md](docker/API.md) — local `/api/*` routes and OpenAPI subset.

Conversation workspace (design, decisions, evidence): [misc/conversations/docker/diffmagic-docker/](misc/conversations/docker/diffmagic-docker/).

## GitHub App / gitflow POC (paused)

The viewer web app and reusable workflows under `app/` and `.github/workflows/` remain for the cache-backed Action path. See [misc/conversations/engineering/diffmagic-gitflow/](misc/conversations/engineering/diffmagic-gitflow/).