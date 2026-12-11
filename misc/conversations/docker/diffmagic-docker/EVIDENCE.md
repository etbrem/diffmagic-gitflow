# Evidence — Docker

## 2026-12-10 — Phase 1 (`cursor/docker-phase1-7781`, merged `e003377`)

See entries below from phase 1 verification.

### Image size (slim runtime)

**VERIFIED**

| Build | `docker images diffmagic:local` | Notes |
|---|---|---|
| Before slim (prior commit) | **3.29 GB** | Full `Diffmagic` tree + dev artifacts in runtime |
| After `/build/install` copy | **631 MB** | JRE + Maven + Python site + compiled binaries only |
| Rebuild time | **~139–151 s** | `sudo docker build --network=host` on cloud VM |

### PUID/PGID mounts (no manual chown)

**VERIFIED** — `PUID=1000` / `PGID=1000`, kafka `run` ~16 s, `/tmp/e2e-out` owned uid 1000.

### P-003 local viewer

**VERIFIED** — `/api/config`, headless viewer screenshot (phase 1), serve rescan without restart.

### Offline tests (phase 1)

**VERIFIED** — `scripts/test-serve-discovery.py`, `app/test-viewer-local-static.mjs`, full `app/test-*.mjs` + Python suites.

---

## 2026-12-10 — Phase 2 (`cursor/docker-phase2-api-ci-docs-c7fb`)

### POST /api/runs E2E (kafka)

**VERIFIED**

```text
POST http://127.0.0.1:18080/api/runs
  apache/kafka 911dc8d2663813a59d2b47364d1807c709bedf4b → 7ac0725f2d8bda9bba7a6f2656c902860f568bf5
run id: b9201ee53c21
status timeline: running (~15s) → done
wall clock: ~20s (warm cache under /cache/repos)
artifact_name: diffmagic-1fc90a7e4604e1e2
```

### Viewer after POST run

**VERIFIED** — headless screenshot `/opt/cursor/artifacts/diffmagic-post-run-viewer-kafka.png` (`viewer.html?run=b9201ee53c21`): report loaded, 2 paths / 4 components, local run form visible.

### Docker CI smoke (VM)

**VERIFIED** — `DIFFMAGIC_SMOKE_HOST_NETWORK=1 DIFFMAGIC_IMAGE=diffmagic:local bash scripts/docker-ci-smoke.sh` (host networking required on this Podman VM when port-map CNI fails).

**VERIFIED (bridge / port-publish, GHA-like)** — `DIFFMAGIC_IMAGE=diffmagic:local bash scripts/docker-ci-smoke.sh` without host network: serve must bind `0.0.0.0:8080` inside the container (not `127.0.0.1`, which breaks `-p host:8080`). Readiness waits for non-empty JSON via `curl -fsS` with container-running guard and logs on failure.

**VERIFIED (GitHub Actions)** — PR #25 workflow run [48664083602](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48664083602) **success** after commit `51d418d` (prior run 48662885317 failed on empty `/api/config`).

Includes: `version`, Python offline tests, `test-run-queue.py`, `test-viewer-local-static.mjs`, fixture `GET /api/config` + `/api/runs` + `viewer.html`.

### Read-only `/data` serve

**VERIFIED** — with `DIFFMAGIC_ALLOW_POST_RUNS=0`, serve starts without writing `.jobs` on a read-only volume (smoke fixture).

### Offline tests (phase 2 additions)

**VERIFIED** — `scripts/test-run-queue.py`; updated `app/test-viewer-local-static.mjs`; all `app/test-*.mjs` PASS.

### `novel_components` QualifiedName

**OPEN (unchanged)** — upstream semantic limitation; not Docker-specific.

---

## 2026-12-10 — Phase 3 (`cursor/docker-phase3-api-hardening-c5ae`)

### API hardening E2E (VM, Podman host network)

**VERIFIED** — `scripts/e2e-api-phase3.sh` with `DIFFMAGIC_API_KEY`, rate limit burst 4:

| Check | Result |
|---|---|
| POST without Bearer | HTTP **401** |
| First kafka run | **18 s** wall clock (`4ef8ecf24c47`) |
| Repeat same revs (short SHAs) | HTTP **200**, `"cached": true` |
| POST spam | HTTP **429** |
| After `podman restart` | `GET /api/runs/{id}` still **done** |
| Image size | **601 MB** |

### Offline / smoke

**VERIFIED** — `test-api-hardening.py`, `test-diffmagic-pipeline-offline.sh`, `test-run-workflow-cache.py` (pipeline in workflow, no inline `mvn exec:java`); `DIFFMAGIC_SMOKE_HOST_NETWORK=1 DIFFMAGIC_IMAGE=diffmagic:phase3 bash scripts/docker-ci-smoke.sh` PASS (includes `/healthz`).

### Q-003 pipeline wiring

**VERIFIED** — `run-diffmagic.yml` step `Execute shared Diffmagic pipeline and stage artifact` runs `.diffmagic-central/scripts/diffmagic-pipeline.sh` with same env as prior inline steps; central support cache lists `diffmagic-pipeline.sh`.

### MCP layer E2E

**VERIFIED** — `scripts/e2e-mcp-phase3.sh` (`localhost/diffmagic:phase3-mcp`):

| Check | Result |
|---|---|
| `POST /mcp` without Bearer | **401** |
| `POST /mcp` with Bearer (initialize) | **200** |
| Stdio `start_run` → `wait_for_run` kafka | **~21 s**, artifact `diffmagic-1fc90a7e4604e1e2` |
| Image size | **656 MB** |

Offline: `test-mcp-api.py`, `test-mcp-integration.py`; smoke includes MCP tests after `pip install mcp==1.30.0` in workflow.

---

## 2026-12-11 — Rich report E2E (PR #28, `cursor/diffmagic-rich-report-impl-d343`)

Environment: cloud agent VM, **247 GB** free on `/`, Podman `localhost/diffmagic:local` (**688 MB**), `serve` on `127.0.0.1:18080`.

### Kafka full range (REST)

**VERIFIED**

| Field | Value |
|---|---|
| Run id | `32fc511656e5` |
| SHAs | `911dc8d2…` → `7ac0725f…` |
| Timeline | `queued` → `running` → **done** |
| Wall clock | **~16 s** (warm blobless cache under `e2e-cache/`) |
| Artifact | `diffmagic-1fc90a7e4604e1e2` |
| Changed paths | **2** Java files (StreamsGroup + test) |
| Semantic components | **4** |
| Precomputed hunks | **2** files, **4** hunks, **124** diff lines total |

### Kafka single-`after` (REST + MCP)

**VERIFIED**

| Channel | Run id | Timeline | Notes |
|---|---|---|---|
| REST `POST` only `after=7ac0725f…` | `10a9d8c30306` | `resolving` → **done** (~2 s, dedupe cache hit) | Inferred `before=911dc8d2…`, `fetch_strategy=shallow-depth-2` |
| MCP `start_run` + `wait_for_run` | `4006f25e8d61` | **done** (~9 s stdio incl. container start) | Same artifact, `cached: true` |

### Smaller Java repo (junit4)

**VERIFIED**

| Field | Value |
|---|---|
| Run id | `dc05f1f685bd` |
| Request | only `after=890f3c97…` |
| Inferred `before` | `300468b1efd48…` |
| Pipeline | **done** in **~3 s** |
| Artifact | `diffmagic-40640e7a7f7abba1` |
| Changed paths | **2** (`MaxCore.java`, `MaxHistory.java`) |
| Semantic components | **0** (upstream `novel_components` produced empty merge; non-empty line diff) |

**REPORTED (prior VM, not reproduced here):** PR #28 draft noted junit4 inference succeeded then pipeline failed alongside `Resource temporarily unavailable` during `apache/kafka` `git pack` writes. On this VM kafka + junit4 clones and pipelines complete; root cause for the prior failure is **environment I/O during git fetch**, not junit4-specific materialization.

### Rich report UI (headless Chrome / Playwright)

**VERIFIED** on run `32fc511656e5`:

- Three-column layout, **4** components + Miscellaneous, **2** file tree entries, **614** novel markers in summary.
- Unified/side-by-side toggle (`u`), line numbers, Java highlighting.
- Component jump to lines **1566–1567** (`processIds` component).
- Deep link reload `?run=&view=split&file=&line=&component=` restores selection.
- Component filter search (`q=processids`).

Screenshots: `/opt/cursor/artifacts/viewer-report-overview-kafka.png`, `viewer-report-split-highlight-kafka.png`, `viewer-report-component-jump-kafka.png`, `viewer-report-deeplink-kafka.png`. Demo video: `viewer-report-kafka-demo.webm`.

**Bug fixed:** side-by-side columns previously overlapped on long lines; `app/viewer.css` constrains each column (`minmax(0,1fr)`, per-column horizontal scroll). Post-fix check: column boundary gap **0 px** overlap (`viewer-report-split-after-css-fix.png`).