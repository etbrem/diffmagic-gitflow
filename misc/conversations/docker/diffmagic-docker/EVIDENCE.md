# Evidence — Docker phase 1 (`cursor/docker-phase1-7781`)

## 2026-12-10 — Image size (slim runtime)

**VERIFIED**

| Build | `docker images diffmagic:local` | Notes |
|---|---|---|
| Before slim (prior commit) | **3.29 GB** | Full `Diffmagic` tree + dev artifacts in runtime |
| After `/build/install` copy | **631 MB** | JRE + Maven + Python site + compiled binaries only |
| Rebuild time | **~139–151 s** | `sudo docker build --network=host` on cloud VM |

## 2026-12-10 — PUID/PGID mounts (no manual chown)

**VERIFIED**

```bash
rm -rf /tmp/e2e-out /tmp/e2e-cache && mkdir -p /tmp/e2e-out /tmp/e2e-cache
sudo podman run --rm --network=host -e PUID=1000 -e PGID=1000 \
  -v /tmp/e2e-out:/out -v /tmp/e2e-cache:/cache/repos \
  diffmagic:local run apache/kafka \
  911dc8d2663813a59d2b47364d1807c709bedf4b \
  7ac0725f2d8bda9bba7a6f2656c902860f568bf5 --out /out
# RUN ~16 s; /tmp/e2e-out owned by uid 1000
```

Requires `HOME=/opt/diffmagic/var/home` (writable `.m2` for Maven) and `chmod 0777` on `Diffmagic/` for pipeline symlinks.

## 2026-12-10 — P-003 local viewer

**VERIFIED**

- `GET /api/config` → `{"mode":"local","schema_version":1}`
- `index.html` redirects to `/viewer.html` when local config is present (gh-pages unchanged if `/api/config` missing)
- Headless Chrome: `kafka` run loads report after flat ZIP fix (screenshot `/opt/cursor/artifacts/diffmagic-local-viewer-kafka-success.png`)

**VERIFIED** curl:

```bash
curl -sS http://127.0.0.1:18080/api/runs
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:18080/viewer.html
```

**VERIFIED** serve rescans without restart: adding `/data/second/` increased `GET /api/runs` count from 1 → 2 without container restart.

## 2026-12-10 — ZIP layout

**VERIFIED** — artifact ZIP entries at archive root (`manifest.json`, `outputs/...`):

```bash
unzip -l /tmp/e2e-out/diffmagic-1fc90a7e4604e1e2.zip | grep manifest.json
```

`serve` rebuilds ZIP from extracted directory on each download so nested host zips are normalized.

## 2026-12-10 — Networking (VM-specific)

**VERIFIED**

- `sudo podman run --rm alpine:3.20 wget …` on default bridge: **DNS failure** (`bad address`)
- `sudo docker build --network=host` / `run --network=host`: **works**
- `sudo podman run --rm --dns=8.8.8.8 alpine:3.20 wget …`: still failed on this VM (**OPEN** environment)

Rootless Podman still needs `uidmap` / `sudo` on this VM.

## 2026-12-10 — `novel_components` QualifiedName (`bbb72dd`→`f3a7d44`)

**OPEN (documented, no code change)** — `generate_rename_name` in pinned `novel_components.py` handles parent classes `TypeDeclaration`, `VariableDeclarationFragment`, `SingleVariableDeclaration`, `MethodDeclaration` only; rename under `QualifiedName` hits `assert False, parent_class`. Not Docker-specific; fixing would change semantic reporting (out of phase 1 scope).

## 2026-12-10 — Offline tests

**VERIFIED** — `scripts/test-serve-discovery.py`, `app/test-viewer-local-static.mjs`, full prior Python + `app/test-*.mjs` suite PASS.