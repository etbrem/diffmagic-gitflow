# MCP improvement roadmap (token efficiency)

**Status:** PARTIALLY IMPLEMENTED IN PR #32; Docker CI run #37 passed on implementation head `39552afc`; corpus measurements remain pending. See [PROGRESS.md](PROGRESS.md) and [EVIDENCE.md](EVIDENCE.md) §20  
**Targets:** [`docker/mcp_server.py`](../../../../docker/mcp_server.py), [`docker/semantic_report.py`](../../../../docker/semantic_report.py), [`docker/api_service.py`](../../../../docker/api_service.py), [`docker/MCP.md`](../../../../docker/MCP.md)  
**Audit:** [MCP_TOKEN_AUDIT.md](MCP_TOKEN_AUDIT.md) at baseline `3dfcd89f`  
**Constraints:** [DECISIONS.md](DECISIONS.md) — same `ApiService` for MCP/REST, evidence-backed fields, miscellaneous changes must stay visible, no semantic-algorithm rewrite.

Each item should land with tests in `scripts/test-semantic-report.py` and/or `scripts/test-mcp-integration.py` (and `scripts/test-mcp-api.py` when auth-sensitive), plus an [EVIDENCE.md](EVIDENCE.md) entry with before/after byte counts on the 17-run corpus where applicable.

## Tier 1 — Quick wins

Low-risk projection/MCP parameter changes; mostly default payload slimming and format parity.

| # | Change | Rationale (audit ref) | Touch points |
|---|---|---|---|
| T1.1 | **Implemented in PR #32:** slim default `get_component` locations; `verbose=true` restores omitted location fields | 2.2 | `Projection._location`, `component_detail`; optional `verbose=True` restores fields |
| T1.2 | **Implemented in PR #32:** omit `nodes.items` by default; keep counts + `causality.sides[].top` | 2.2 | `component_detail`; `detail="members"` or `include_nodes=True` |
| T1.3 | **Implemented in PR #32:** put full `edge_label` behind `include_evidence=false` default | 2.2 | `component_detail` members |
| T1.4 | **Implemented in PR #32:** omit repeated explanatory strings from default MCP JSON; docs and verbose options retain the explanations | 2.2, 2.10 | `semantic_report.briefing`, `_causality`; [`docker/MCP.md`](../../../../docker/MCP.md) |
| T1.5 | **Implemented in PR #32:** add `format="text"` to `list_components` and `get_component` | 2.5 | `mcp_server` + text renderers beside `render_briefing_text` |
| T1.6 | **Implemented in PR #32:** add `verbose=false` on `get_briefing` | 2.10 | `Projection.briefing`, `get_briefing` |
| T1.7 | **Rejected:** keep `include_imports=true` on `list_components`; inventory must retain import-only batches. `get_briefing` remains a ranked highlights view with its separate `false` default. | 2.10 | `mcp_server.list_components`, `ApiService.list_semantic_components` default |
| T1.8 | `start_run(..., wait=True)` returning `get_briefing(format="text")` (or structured briefing) when run reaches `done` | 2.8 | `ApiService.start_run` + `wait_for_run`; MCP wrapper |
| T1.9 | Include `viewer_url` in semantic responses when `DIFFMAGIC_PUBLIC_BASE_URL` is set (mirror `get_results` link pattern) | 2.6 | `ApiService` link helper, briefing/list/detail payloads |

**Tier 1 exit criteria:** Corpus mean `get_component` size drops measurably (target: closer to pre-dedup §17 mean reduction plus field omission); `list_components` / `get_component` text mode ≤ briefing text savings ratio; defaults documented in `docker/MCP.md`; no change to producer artifacts.

## Tier 2 — High-impact core

Closes the largest functional gaps for agents avoiding raw diffs.

| # | Change | Rationale | Touch points |
|---|---|---|---|
| T2.1 | **Implemented in PR #32:** `get_coverage` — `run_id`, optional `path`, `only_unassigned=True`, `offset`, `limit`, `format`; per-file stats + unassigned `Add`/`Delete` hunk excerpts from `precomputed_diffs.json` | 2.1 | New `Projection` method + `ApiService` + MCP tool |
| T2.2 | **Implemented in PR #32:** `list_files(run_id)` — paths, status, changed/covered/unassigned line counts (surface `coverage()["files"]`) | 2.3 | Expose existing `coverage()` table |
| T2.3 | **Implemented in PR #32:** `list_components` filters — `path` (prefix or glob on resolved paths), `query` (substring on `label` / member `content`) | 2.3 | `Projection.list_components` selection |
| T2.4 | **Implemented in PR #32:** `get_component` pagination — `member_offset`, `member_limit`; `detail="summary" \| "members" \| "full"` | 2.2 | `component_detail` |
| T2.5 | **Upgrade `get_source`** — `side="both"`, `context_lines`, batch `ranges=[{path, side, start_line, end_line}]`, plain numbered text output; **fallback** to `precomputed_diffs` `text` for `after` when repo cache missing (New/Modified only) | 2.4 | `get_source_context`, projection access to diff entry text |
| T2.6 | **Deterministic `max_bytes`** on read tools (`get_briefing`, `list_components`, `get_component`, `get_coverage`, `get_source`) returning `truncated` + `next_offset` (mirror `get_file` semantics) | 2.6 | `ApiService` + MCP params |

**Tier 2 exit criteria:** Agent can explain **all** changed lines (assigned + unassigned) without `precomputed_diffs.json` whole-file read; can navigate by path/symbol without scanning every component; `get_source` succeeds for after-side text on cache miss when artifact text exists; byte caps are predictable.

## Tier 3 — Power features

Broader inputs and agent ergonomics; larger product/security surface.

| # | Change | Rationale | Touch points |
|---|---|---|---|
| T3.1 | **`start_run` PR URL/number** — resolve `/pull/N` to base/head SHAs (GitHub API or git refs) | 2.7 | `repo_git` / `run_queue` |
| T3.2 | **Local repo / working tree / patch diffs** — materialize `lhs`/`rhs` trees for software-factory agents | 2.7 | Queue input model, manifest `input_references` |
| T3.3 | **`find_symbol(run_id, name)`** — search member `content` / labels with refs | 2.3 | Projection index |
| T3.4 | **`list_novel_markers(run_id)`** — parse `result.txt` Novel lines + counts (bounded) | 2.9 | New parser or artifact summary at pipeline end |
| T3.5 | **MCP prompt** `review_pr_semantically` (or documented prompt template) wiring start → briefing → coverage gaps | 2.8 | `mcp_server` `instructions` / registered prompt |
| T3.6 | Declared **`outputSchema`** on tools (MCP schema hints for clients) | 2.6 | FastMCP tool metadata |

## Suggested implementation order

```mermaid
flowchart LR
  T1[Tier 1 defaults and text formats] --> T2A[T2.1 get_coverage]
  T1 --> T2B[T2.2 list_files and filters]
  T2A --> T2C[T2.5 get_source upgrades]
  T2B --> T2D[T2.6 max_bytes]
  T2C --> T3[Tier 3 inputs and prompts]
```

CI and corpus measurements are the acceptance gate for the implementation in PR #32. T1.8–T1.9 and T2.5–T2.6 remain deferred; do not claim them as implemented.

## Non-goals (unchanged)

- Changing Diffmagic matching/batching (`novel_components.py` producer) except where new **derived** fields are explicitly labeled as heuristic.
- Replacing the source-free GitHub Pages report schema ([parent REPORT_SCHEMA.md](../diffmagic-gitflow/REPORT_SCHEMA.md)).
- Mandatory LLM summarization inside the server.