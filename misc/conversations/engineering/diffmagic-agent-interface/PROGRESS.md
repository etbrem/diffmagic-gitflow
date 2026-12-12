# Progress

**Status:** SEMANTIC MCP ON `main` (schema **0.2.0**, commit **`3dfcd89f`**); **TOKEN-EFFICIENCY AUDIT DOCUMENTED** (2026-12-12). Next work is Tier 1–2 items in [MCP_IMPROVEMENT_ROADMAP.md](MCP_IMPROVEMENT_ROADMAP.md). No implementation on the audit-docs branch.

## Verified baseline (`3dfcd89f` on `main`)

- **MCP:** 11 tools + 2 resources in [`docker/mcp_server.py`](../../../../docker/mcp_server.py) — `start_run`, `get_run`, `wait_for_run`, `list_runs`, `get_results`, `get_file`, `get_pipeline`, `get_briefing`, `list_components`, `get_component`, `get_source`; manifest + artifact ZIP resources.
- **Projection:** [`docker/semantic_report.py`](../../../../docker/semantic_report.py) `SCHEMA_VERSION = "0.2.0"` over `diff_components.json`, `diff_nodes.json`, `precomputed_diffs.json`; shared [`ApiService`](../../../../docker/api_service.py) methods for MCP (REST semantic routes still absent).
- **Corpus:** 17 archived runs, 234 components, 2494 changed textual lines, **48%** line coverage by semantic spans ([EVIDENCE.md](EVIDENCE.md) §10).
- **Sizes:** Briefing JSON mean **6.6 KiB** / text mean **2.5 KiB**; `get_component` mean **9.0 KiB**, max **34.8 KiB**, ~**1.53 MiB** if all components fetched ([EVIDENCE.md](EVIDENCE.md) §18, [MCP_TOKEN_AUDIT.md](MCP_TOKEN_AUDIT.md) §1.1).

## Token-efficiency audit (2026-12-12)

Canonical write-up: [MCP_TOKEN_AUDIT.md](MCP_TOKEN_AUDIT.md). Top gaps blocking token-cheap agent workflows:

1. No **`get_coverage`** / unassigned-hunk tool — forces `precomputed_diffs.json` (up to 553 KiB) or `result.txt` (often > 1 MiB `get_file` cap).
2. **`get_component`** still heavy (redundant location fields, full `nodes.items`, repeated causality boilerplate, no text format / member pagination).
3. No **file/symbol entry points** (`list_files`, path/query filters on `list_components`).
4. **`get_source`** one-sided, JSON-per-line, no cache miss fallback to artifact text.
5. No **`max_bytes`** on semantic tools; no **`viewer_url`** in semantic payloads; **`start_run`** cannot **`wait`** into a briefing.

Roadmap: [MCP_IMPROVEMENT_ROADMAP.md](MCP_IMPROVEMENT_ROADMAP.md) (Tiers 1–3).

## Prior completed work (merged)

- Producer/schema audit: [EVIDENCE.md](EVIDENCE.md) §8–15.
- First semantic slice + usability pass (deduped `files`, size-ranked briefing, `format="text"`, `get_source`, `isError` consistency): [EVIDENCE.md](EVIDENCE.md) §16–18.
- MCP HTTP auth fix and run timings (`get_pipeline`): PRs #28–#31 on `main`.

## Next actions

1. Implement **Tier 1** roadmap items on a `feat/` branch — slim `get_component` defaults, text formats for list/detail, aligned `include_imports`, optional `wait=True` / `viewer_url` ([MCP_IMPROVEMENT_ROADMAP.md](MCP_IMPROVEMENT_ROADMAP.md) T1.1–T1.9).
2. Implement **`get_coverage`** + **`list_files`** (Tier 2.1–2.2) with tests and corpus byte measurements in [EVIDENCE.md](EVIDENCE.md).
3. Update [`docker/MCP.md`](../../../../docker/MCP.md) when tool contracts change; keep REST and Pages viewer boundaries per [DECISIONS.md](DECISIONS.md).

## Acceptance gates (unchanged)

- Every summary statement is traceable to raw component/node/edge/diff evidence.
- No invented causal root, old/new symbol pairing, impact claim or confidence score.
- Source ranges preserve before/after side and line/column semantics; malformed/unmapped positions are explicit.
- Miscellaneous/unassigned textual changes are represented rather than silently omitted.
- Output limits and pagination prevent large MCP responses.
- REST and MCP call the same projection/service implementation.
- Existing tools, raw artifact access and static viewer behavior remain compatible.
- Tests cover: empty analysis, empty input, malformed positions, duplicate basenames, large components, partial/missing artifacts, and one real run.