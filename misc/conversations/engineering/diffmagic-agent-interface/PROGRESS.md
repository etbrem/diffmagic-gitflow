# Progress

**Status:** DESIGN / SOURCE AUDIT COMPLETE; implementation not started.

## Verified baseline

- Current MCP implementation is a thin FastMCP layer over the same ApiService used by docker/serve.py.
- Current MCP tools: start_run, get_run, wait_for_run, list_runs, get_results, get_file.
- Current MCP resources: run manifest and base64 ZIP.
- ApiService.get_results() returns the manifest, bounded output summaries, and links. get_output_file() permits individual allowlisted artifact reads with a configured byte cap.
- Semantic outputs include diff_components.json, diff_nodes.json and precomputed_diffs.json, alongside lhs.json, rhs.json, result.txt and log.txt.
- app/viewer-core.mjs already parses source positions, maps component records to diff files, projects components/nodes, collects component line ranges and classifies changed diff lines.
- The viewer projection currently includes raw component_name text and raw node type/file/position strings. It is not a safe or complete MCP API contract.
- The parent workspace REPORT_SCHEMA.md is a distinct source-free public viewer projection proposal. Do not conflate it with the local MCP response model.

## Key design direction

Introduce a shared deterministic semantic-report projection over existing outputs. Use it to provide an agent briefing, paginated component inventory, component detail, source context and coverage/miscellaneous-change reporting. Reuse ApiService; do not duplicate semantic algorithms.

## Next actions

1. Inspect the complete original Diffmagic paper and exact current pipeline/viewer data contracts. Verify whether current raw output contains batch root, causality score/order, batch members and explicit edge/relationship records; do not infer these from component names.
2. Trace the Kafka fixture through diff_components.json, diff_nodes.json, precomputed_diffs.json and result.txt; document precise endpoint-side/range semantics.
3. Inspect actual tests and source retrieval/cache behavior before designing source-context support.
4. Produce a schema and minimal MCP tool contract grounded in fields that are actually available.
5. Implement only the smallest vertical slice after confirming data availability: deterministic summary + component list/detail, with tests. Do not change the semantic pipeline.

## Acceptance gates

- Every summary statement is traceable to raw component/node/edge/diff evidence.
- No invented causal root, old/new symbol pairing, impact claim or confidence score.
- Source ranges preserve before/after side and line/column semantics; malformed/unmapped positions are explicit.
- Miscellaneous/unassigned textual changes are represented rather than silently omitted.
- Output limits and pagination prevent large MCP responses.
- REST and MCP call the same projection/service implementation.
- Existing tools, raw artifact access and static viewer behavior remain compatible.
- Tests cover the Kafka fixture, empty analysis, empty input, malformed positions, duplicate basenames, large components and partial/missing artifacts.

## Not yet verified

- Whether raw outputs expose a stable numeric causality score or likely-source marker.
- Whether each component record maps directly to a paper-level change batch in every case.
- Whether node/edge outputs expose enough structure to provide human-readable relationship descriptions.
- Whether the local Git cache always contains both revisions needed for source excerpts.
- Whether current tests cover all viewer projection edge cases.
