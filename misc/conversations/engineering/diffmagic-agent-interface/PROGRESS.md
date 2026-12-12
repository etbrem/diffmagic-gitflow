# Progress

**Status:** IMPLEMENTATION ADDED TO PR #32 (2026-12-12); Docker CI **passed** on implementation head `39552afc` (run #37). The branch wires compact MCP views, member pagination, file inventory, path/query filters, and bounded coverage excerpts through the existing `ApiService` + `Projection` path. Post-change 17-run corpus measurements remain pending. PR remains open/unmerged.

## Verified baseline (`3dfcd89f` on `main`)

- **MCP baseline:** 11 tools + 2 resources at `3dfcd89f`; this PR adds `list_files` and `get_coverage` (13 tools + 2 resources after the implementation commit).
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

## Implemented in this PR (verification pending)

- Compact default `get_component` with `summary`/`members`/`full`, 50-member default pages (up to 250 per call), explicit verbose/evidence/node opt-ins, and text rendering.
- Compact default `get_briefing`; `verbose=true` restores explanatory prose. Text renderers for component list/detail.
- `list_components` path-prefix/glob and label/member-content query filters; `include_imports=true` remains unchanged so inventory does not hide import-only batches.
- `list_files` exposes paginated existing per-file coverage statistics.
- `get_coverage` exposes bounded Add/Delete excerpts, unassigned by default; unknown line numbers remain separately identified and are included only with `only_unassigned=false`.
- Tests added to semantic projection and MCP stdio integration suites; operator docs updated.

## Next actions

1. Run the implementation against the 17-run archive if it becomes accessible, measure JSON/text bytes and coverage excerpts, and append exact results to [EVIDENCE.md](EVIDENCE.md). Do not reuse baseline numbers as post-change measurements.
2. Review the new MCP tool contracts and any remaining UX gaps; keep `start_run(wait=True)`, `viewer_url`, `get_source` fallbacks, and generic `max_bytes` deferred pending separate design/tests.

## Acceptance gates (unchanged)

- Every summary statement is traceable to raw component/node/edge/diff evidence.
- No invented causal root, old/new symbol pairing, impact claim or confidence score.
- Source ranges preserve before/after side and line/column semantics; malformed/unmapped positions are explicit.
- Miscellaneous/unassigned textual changes are represented rather than silently omitted.
- Output limits and pagination prevent large MCP responses.
- REST and MCP call the same projection/service implementation.
- Existing tools, raw artifact access and static viewer behavior remain compatible.
- Tests cover: empty analysis, empty input, malformed positions, duplicate basenames, large components, partial/missing artifacts, and one real run.