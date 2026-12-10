# Roadmap (phased, PR-sized)

Assumes branch off `main`, Docker API/MCP already landed (`0c1c445`). Each phase is independently shippable.

## Phase 1 — Hosted run composer + status (web)

**Goal:** Complete journey J1 without CLI.

| PR | Scope |
|---|---|
| 1a | `/api/config` driven composer on `viewer.html`; API key in sessionStorage; validate repo/SHA form |
| 1b | Status panel with poll `GET /api/runs/{id}`; handle queued/running/done/failed/cached |
| 1c | Tests: `test-viewer-hosted-run.mjs` mock fetch |

**Acceptance:** From browser against `diffmagic serve`, queue `apache/kafka` SHAs, see progress, land on report.

---

## Phase 2 — Report parity + deep links

| PR | Scope |
|---|---|
| 2a | URL sync `component`, `file` query params |
| 2b | File tree sidebar from `precomputed_diffs.json` keys |
| 2c | Port minimal line-dimming for selected component (from change_viewer algorithms) |
| 2d | “Analysis health” banner when zero components but non-zero changed paths |

**Acceptance:** Share link opens same component/file; misc mode matches classifyDiffLine behavior.

---

## Phase 3 — MCP review tools

| PR | Scope |
|---|---|
| 3a | `summarize_changes` + `list_components` in `api_service.py` / MCP |
| 3b | `explain_component`, `list_novel_markers` |
| 3c | Extend `scripts/test-mcp-api.py`; document in MCP.md |

**Acceptance:** Agent can answer “what changed?” without `get_file` on full JSON.

---

## Phase 4 — UX polish + scale

| PR | Scope |
|---|---|
| 4a | Virtualized component list; web worker ZIP parse |
| 4b | PR/compare URL parser for composer |
| 4c | Optional `analyze_repository` composite tool + MCP prompts |
| 4d | Accessibility audit fixes |

---

## Phase 5 — Convergence (optional)

| PR | Scope |
|---|---|
| 5a | Unify GitHub OAuth report shell with hosted layout (single `viewer-report` entry) |
| 5b | Producer-side `report.json` if approved — switch MCP summaries to read projection |

---

## Dependencies

- Phase 2c benefits from a small extracted module `app/viewer-highlight.mjs` (no Electron).  
- Phase 3 should not duplicate parsing — share Python helpers between `get_results` and new tools.  
- GitHub OAuth mode can lag Phase 1–2 if resources are tight ([docker D-001](../../docker/diffmagic-docker/DECISIONS.md#d-001--docker-is-the-current-focus-the-appgitflow-poc-is-kept-and-paused)).

## Out of scope (for now)

- Private repos, non-GitHub hosts  
- Multi-tenant auth beyond API key  
- Publishing images to a registry