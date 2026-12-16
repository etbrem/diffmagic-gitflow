# MCP token-efficiency audit

**Status:** VERIFIED (code + corpus measurements at recorded baseline)  
**Baseline commit:** `3dfcd89f2919ad4f3ce5c60c81e7668b9716f129` (`main`, post PRs #28–#31)  
**Scope:** Diffmagic Gitflow MCP surface — [`docker/mcp_server.py`](../../../../docker/mcp_server.py), [`docker/semantic_report.py`](../../../../docker/semantic_report.py) (`SCHEMA_VERSION = "0.2.0"`), [`docker/api_service.py`](../../../../docker/api_service.py), [`docker/MCP.md`](../../../../docker/MCP.md). Corpus stats reuse the 17-run archive documented in [EVIDENCE.md](EVIDENCE.md) §10–18.

## Context and objective

Agents should analyze semantic diffs through MCP **without** reading full pipeline artifacts (`lhs.json` / `rhs.json`, large `result.txt`, or whole `precomputed_diffs.json`) and burning context on repetitive JSON. The semantic projection on `main` already provides a bounded path (`get_briefing` → `list_components` / `get_component` → `get_source`), but large gaps remain for unassigned textual changes, payload verbosity, discovery filters, and run-input scope.

Canonical producer/schema facts remain [EVIDENCE.md](EVIDENCE.md) §8–15. This document audits the **MCP tool contract** and token costs at `3dfcd89f`.

## 1. Current MCP surface (11 tools)

Source: [`docker/mcp_server.py`](../../../../docker/mcp_server.py) `build_mcp()`.

| Tool | Delegates to | Role |
|---|---|---|
| `start_run` | `ApiService.start_run` | Enqueue public-repo diff (`repo_url`, `before` / `after` / `commit`) |
| `get_run` | `get_run` | Status, log tail, timings when present |
| `wait_for_run` | `wait_for_run` | Block until `done` / `failed` or timeout |
| `list_runs` | `list_runs` | Recent runs |
| `get_results` | `get_results` | Manifest, output summaries, HTTP / `diffmagic://` links |
| `get_file` | `get_output_file` | Sliced artifact read (`offset`, `max_bytes`; default cap 1 MiB) |
| `get_pipeline` | `get_pipeline` | Step timings + bounded log tails |
| `get_briefing` | `get_semantic_briefing` | Size-ranked highlights, coverage summary, warnings; `format` `json` / `text` |
| `list_components` | `list_semantic_components` | Paginated batch inventory |
| `get_component` | `get_semantic_component` | One batch: members, nodes, causality, coverage spans |
| `get_source` | `get_source_context` | Numbered lines at pinned revision (`side` `before` / `after`) |

**Resources** (same module): `diffmagic://runs/{run_id}/manifest`, `diffmagic://runs/{run_id}/artifact.zip` (base64 ZIP).

Server instructions in `build_mcp()` direct agents to `get_briefing` first, then drill-down tools; `get_results` / `get_file` remain for raw artifacts ([`docker/MCP.md`](../../../../docker/MCP.md) documents the same set).

### 1.1 Measured response and artifact sizes (17-run corpus)

From [EVIDENCE.md](EVIDENCE.md) §17–18 (streamable HTTP `tools/call` on archived runs under `DIFFMAGIC_DATA`; post–schema-0.2.0 `get_component` dedup):

| Surface | Observation |
|---|---|
| `get_briefing` JSON | Total 111.6 KiB, mean **6.6 KiB** per run (2.1–13.7 KiB range in §17 pre-text pass) |
| `get_briefing` `format="text"` | Total 42.8 KiB, mean **2.5 KiB** (~38% of JSON bytes) |
| `get_component` | Mean **9.0 KiB**, max **34.8 KiB** (hadoop `cmp-000002`); **234** components → **~1.53 MiB** if all fetched |
| `diff_components.json` | 8–118 KiB |
| `diff_nodes.json` | 3–34 KiB |
| `precomputed_diffs.json` | Up to **553 KiB** (projection input cap `MAX_ARTIFACT_BYTES` = 64 MiB in code) |
| `result.txt` | 373 KiB–1.6 MiB; whole-file `get_file` returns **413** above `DIFFMAGIC_MCP_MAX_OUTPUT_BYTES` (default **1 MiB**) |
| `lhs.json` / `rhs.json` | **6–25 MiB** each |

Exhaustive semantic drill-down (~1.53 MiB of `get_component` JSON) is still far smaller than downloading tree JSON, but agents that also pull raw diffs or `result.txt` can exceed practical context quickly.

### 1.2 Semantic projection schema

[`docker/semantic_report.py`](../../../../docker/semantic_report.py) reads only `diff_components.json`, `diff_nodes.json`, and `precomputed_diffs.json`. Briefing coverage omits per-file tables (see gap 3 below). Member caps: `MAX_MEMBERS` / `MAX_NODES_PER_SIDE` = **250**; briefing `MAX_HIGHLIGHTS` = **50** (MCP default `max_components` = **8**).

## 2. Gaps and token-burn hotspots

Each item names the verified behavior on `main` and why it costs tokens or forces extra round trips.

### 2.1 Unassigned changes lack a dedicated tool

**Facts:** Line-level coverage is computed in `Projection.coverage()` from `precomputed_diffs` hunk `Add` / `Delete` lines vs `semantic_lines()` ([`semantic_report.py`](../../../../docker/semantic_report.py) ~515–575). Corpus: **1202 / 2494** changed lines covered (~**48%**), per-run **13–77%**; **11 / 62** file entries have no semantic component ([EVIDENCE.md](EVIDENCE.md) §10).

**Gap:** `briefing()` returns only aggregate coverage keys — `changed_lines`, `covered_lines`, `unassigned_lines`, `files_without_components` — and **drops** `coverage["files"]` ([`briefing()`](../../../../docker/semantic_report.py) ~653–655). There is **no** `get_coverage` (or equivalent) MCP tool to list unassigned hunks/lines.

**Token impact:** Agents fall back to `get_file("outputs/precomputed_diffs.json")` (up to 553 KiB) or slicing `result.txt` (often blocked at 1 MiB without manual `offset`/`max_bytes`).

### 2.2 `get_component` payloads are heavy and repetitive

**Facts (per location via `_location()`):** Every endpoint carries `file` (producer basename) **and** `path_index` into the deduped `files` table, plus `raw_position`, redundant `position_parsed` (duplicate of `range is not None`), `node_type`, and clipped `content` ([`semantic_report.py`](../../../../docker/semantic_report.py) ~278–298).

**Members:** Each change includes `evidence.edge_label` clipped to **400** characters (`_clip(..., 400)`). **Nodes:** Full `nodes.items` repeats scored node locations (up to 250 per side) in addition to `members` and `causality.sides[].top`.

**Causality:** Every `get_component` response embeds static strings `score_meaning` and `likely_source_note` ([`_causality()`](../../../../docker/semantic_report.py) ~392–404).

**API shape:** `get_component(run_id, ref)` exposes **no** `format`, `detail` tier, `include_evidence`, or `member_offset` / `member_limit` ([`mcp_server.py`](../../../../docker/mcp_server.py) ~210–220).

**Token impact:** Mean 9 KiB / max 34.8 KiB per call; redundant fields dominate on large batches (§17 noted ~25% path/file repetition before dedup; basename + raw position still repeat per member).

### 2.3 No file-centric or symbol-search entry points

**Facts:** `Projection.coverage()["files"]` is built but not exposed via MCP. `list_components` accepts only `component_kind`, `offset`, `limit`, `include_imports` — **no** `path` prefix/glob or `query` / symbol substring ([`mcp_server.py`](../../../../docker/mcp_server.py) ~193–207). No `list_files` or `find_symbol` tools exist.

**Token impact:** Agents list paginated components and scan labels client-side, or download artifacts to search paths/symbols.

### 2.4 `get_source` is one-sided and chatty

**Facts:** [`get_source`](../../../../docker/mcp_server.py) / [`get_source_context`](../../../../docker/api_service.py) support `side` **`before`** or **`after`** only (default `after`). Window up to **`MAX_SOURCE_LINES` = 400**; each line is `{"line": n, "text": ...}` with `text` capped at **`MAX_SOURCE_LINE_CHARS` = 400**. **No** `context_lines`, **no** batched `ranges`, **no** plain-text numbered output mode.

On cache miss, `git_show_file` returns `None` → **404** with no fallback to `precomputed_diffs.json` `text` for the after side ([`api_service.py`](../../../../docker/api_service.py) ~489–495), even though [EVIDENCE.md](EVIDENCE.md) §13 notes after-side text exists in artifacts for New/Modified files.

### 2.5 No compact mode on list/detail semantic tools

**Facts:** `get_briefing` alone supports `format="text"` / `markdown"` ([`mcp_server.py`](../../../../docker/mcp_server.py) ~167–190). `list_components` and `get_component` are JSON-only. Each `list_components` page repeats full `run` identity ([`list_components()`](../../../../docker/semantic_report.py) ~687–697).

### 2.6 No token budget on semantic reads; no viewer URL handoff

**Facts:** `max_bytes` / `truncated` / `next_offset` exist only on **`get_file`** ([`api_service.get_output_file`](../../../../docker/api_service.py) ~335–374). Semantic tools have no `max_bytes` and no pagination cursor beyond `list_components` offset/limit.

`DIFFMAGIC_PUBLIC_BASE_URL` feeds HTTP links in **`get_results`** ([`api_service.py`](../../../../docker/api_service.py) ~78, [`MCP.md`](../../../../docker/MCP.md)); semantic tool responses include **no** `viewer_url`.

FastMCP tools do not declare MCP **`outputSchema`** hints in [`mcp_server.py`](../../../../docker/mcp_server.py).

### 2.7 Input scope limits for `start_run`

**Facts:** [`normalize_public_repo`](../../../../docker/run_queue.py) accepts **public GitHub** `https://github.com/OWNER/REPO` (or `OWNER/REPO`) only. [`parse_github_refs`](../../../../docker/repo_git.py) handles commit and **compare** URLs with **40-char SHAs** — not `/pull/N`, not branch names (short SHAs trigger async resolution via `needs_async_resolution` / `coalesce_run_shas`). No MCP path for local working trees, uncommitted diffs, or uploaded patches.

### 2.8 Extra round trips for the happy path

**Facts:** Documented flow is `start_run` → `wait_for_run` → `get_briefing` (**three** calls). `start_run` has **no** `wait=True` (or similar) to return a briefing when the run completes.

### 2.9 Novel markers not exposed

**Facts:** `result.txt` carries Difftastic **Novel** / **Unchanged** lines ([EVIDENCE.md](EVIDENCE.md) §8). No MCP tool surfaces novel IDs, per-file novel counts, or an analysis-gap flag cheaply (agents must slice `result.txt` or infer from empty components + coverage).

### 2.10 Minor inconsistencies and boilerplate

| Issue | Verified default / behavior |
|---|---|
| `include_imports` | **`false`** in `get_briefing` ([`mcp_server.py`](../../../../docker/mcp_server.py) ~171); **`true`** in `list_components` (~198) and `list_semantic_components` ([`api_service.py`](../../../../docker/api_service.py) ~443) |
| Briefing boilerplate | Every JSON briefing includes full `terminology`, `ranking`, and coverage `method` strings ([`briefing()`](../../../../docker/semantic_report.py) ~648–664) |
| `get_pipeline` | Present on `main` (§17 tool list predates it); agents doing pure semantic review may still pay a tool-discovery tax unless instructions/docs steer around it |

## 3. What already works (baseline strengths)

On `main`, agents **should** prefer:

1. `get_briefing(format="text")` for an ~2.5 KiB mean overview with size-ranked highlights and coverage aggregates.
2. Targeted `get_component(ref)` instead of parsing `diff_components.json` / `diff_nodes.json`.
3. `get_source` when `DIFFMAGIC_REPO_CACHE` holds both SHAs (verified for all 17 corpus runs per [EVIDENCE.md](EVIDENCE.md) §13).
4. `get_file` with **`offset` / `max_bytes`** for capped artifact slices (only semantic path fits whole-run narrative for large `result.txt`).

## 4. Related material

- Prioritized changes: [MCP_IMPROVEMENT_ROADMAP.md](MCP_IMPROVEMENT_ROADMAP.md)
- Implementation roadmap vs design intent: [DESIGN.md](DESIGN.md)
- Operator tool reference: [`docker/MCP.md`](../../../../docker/MCP.md)
- Measurements ledger: [EVIDENCE.md](EVIDENCE.md) §17–19