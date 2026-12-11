# Progress

**Status:** DESIGN + PRODUCER/SCHEMA AUDIT COMPLETE; slice implemented and hardened on `feat/agent-interface-semantic-report` (PR #30, stacked on #29, CI green). Schema 0.2.0 adds `get_source`, a deduped `files` table, size-ranked highlights without import-only batches, a text form and `isError: true` errors. Offline tests pass; no build, no cloud run, no deploy.

## Verified baseline

- Current MCP implementation is a thin FastMCP layer over the same ApiService used by docker/serve.py. Tools: start_run, get_run, wait_for_run, list_runs, get_results, get_file; resources: run manifest and base64 ZIP.
- ApiService.get_results() returns the manifest, bounded output summaries and links; get_output_file() permits allowlisted artifact reads with a byte cap; git_show_file() can read a pinned revision from the local repo cache and is not yet exposed.
- Semantic outputs are diff_components.json, diff_nodes.json and precomputed_diffs.json beside lhs.json, rhs.json, result.txt and log.txt.
- app/viewer-core.mjs parses positions, maps component records to files, projects components/nodes and classifies changed lines. Its projection is a viewer payload, not an MCP contract.

## Producer/schema audit (2026-12-11, see EVIDENCE.md §8–15)

- One `diff_components` record **is** the paper's final merged change batch (`novel_components.py:831`), and `diff_nodes` joins it on `component_id`. Verified identical in all 17 archived runs.
- `component_kind` is only `add | delete | rename`; there is no `modify`/`substitution`.
- `diff_nodes[].reachable_by` **is** the paper's causality score (ancestor count in the collapsed per-side graph), sorted `-score, java_id` per side. LHS and RHS scores come from separate graphs and are not comparable.
- Likely source is **derivable but not emitted**: unique maximum per side only; ties must be reported as a set, and no cross-side pairing may be inferred (the producer's `unify_comps` pairs are not persisted).
- Relationships exist only as intra-component edges (`changes[]` = retained causality edges with direction, endpoints and producer edge label). There is no persisted cross-component graph, so inter-batch relations and impact must not be claimed.
- Positions are uniform (`line:col-endcol` / `startLine:startCol-endLine:endCol`, 1-based line, 0-based column, exclusive end), zero malformed values in the corpus, and were verified against pinned source slices.
- Coverage is computable from `precomputed_diffs`: 1202 / 2494 changed lines (48 %) fall inside semantic spans; the rest is Miscellaneous. 11 files in 6 runs carry no semantic component at all.
- Projection needs only three small JSONs (≤ 553 KB vs a 189 MB bundle); on-demand is fast enough, so no caching in increment 1.

## First vertical slice (implemented, not merged)

Deterministic projection in one shared Python module over the raw artifacts, exposed through ApiService and thin MCP wrappers:

- `get_semantic_briefing(run_id, limit)` — run identity and pinned revisions, counts by real category, bounded highlights, coverage/miscellaneous summary, explicit warnings (missing artifacts, id mismatch, unmapped basenames, malformed positions).
- `list_semantic_components(run_id, kind?, limit, offset)` — compact paginated inventory with report-local refs.
- `get_semantic_component(run_id, ref)` — label, category, members with relation family and before/after endpoints, per-side scored nodes, unique-max likely source or tie set, evidence pointers.
- No source-context tool in increment 1 (it needs its own bounds/authorization review); §13 shows it is feasible on the existing service.

Landed on the implementation branch: `docker/semantic_report.py` (stdlib-only projection), the three ApiService methods, MCP tools `get_briefing` / `list_components` / `get_component`, `scripts/test-semantic-report.py`, `scripts/audit-semantic-artifacts.py`, and the smoke-script hook. Verified locally on 17 archived runs: 234 components, 6 with tied maxima (no likely source claimed), coverage 1202/2494 lines. Not verified: MCP registration end to end (`mcp` package absent on this box), Docker build, CI.

## Next actions

1. Run the slice in CI (`scripts/docker-ci-smoke.sh` now runs `scripts/test-semantic-report.py`) and confirm MCP tool registration in a build; then review the stacked PR.
2. Keep the REST surface and the source-free Pages report untouched; document the MCP surface in docker/MCP.md when the slice lands.
3. Then evaluate, in order: source context (pinned revision, bounded excerpt), REST routes, viewer-facing parity test against viewer-core.mjs.

## Acceptance gates

- Every summary statement is traceable to raw component/node/edge/diff evidence.
- No invented causal root, old/new symbol pairing, impact claim or confidence score.
- Source ranges preserve before/after side and line/column semantics; malformed/unmapped positions are explicit.
- Miscellaneous/unassigned textual changes are represented rather than silently omitted.
- Output limits and pagination prevent large MCP responses.
- REST and MCP call the same projection/service implementation.
- Existing tools, raw artifact access and static viewer behavior remain compatible.
- Tests cover: empty analysis, empty input, malformed positions, duplicate basenames, large components, partial/missing artifacts, and one real run.
