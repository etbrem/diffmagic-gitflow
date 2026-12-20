# Selective port plan

This is a proposed follow-up, not authorization to implement. Re-check current source and tests before editing.

## Phase 0 — Baseline the current behavior

- Run the existing app viewer tests and Docker smoke tests.
- Select real schema-v2 artifacts that cover additions, deletions, renames, multi-line node spans, multiple files, and a non-empty diff with no semantic components.
- Capture current behavior for All, each component, Miscellaneous, file selection, source detail, unified/split mode and mobile panel behavior.
- Record the exact commit and outputs in EVIDENCE.md.

## Phase 1 — Pure semantic position mapping

Extract or implement a small browser-safe module that maps component/node source positions to normalized line/column ranges.

Requirements:
- before/after side must be explicit;
- support single-line and multi-line spans;
- validate malformed/negative/out-of-range positions;
- normalize file paths without basename-only matching or path traversal;
- preserve rename semantics and old/new file paths;
- derive Miscellaneous as changed lines not claimed by any component;
- do not infer semantic ownership when the artifact has no supporting node/range evidence.

Add unit tests for mapping before changing the UI.

## Phase 2 — Component-focused diff presentation

Use the existing renderer rather than transplanting upstream React components.

- Selecting a component should focus the relevant files and emphasize its exact source/diff ranges.
- Unrelated changed lines should remain discoverable (dim or collapse rather than silently remove).
- Selecting Miscellaneous should show only genuinely unassigned changed lines.
- Selecting a node should navigate to the corresponding file/line and populate the existing detail/source panel.
- Preserve All mode as the unfiltered full diff.

## Phase 3 — Context expansion and navigation

- Add explicit controls to reveal surrounding context around filtered hunks.
- Maintain unified and split view consistency.
- Synchronize scrolling only where the two sides have a stable row mapping; avoid brittle DOM coupling.
- Ensure collapsed/expanded context remains keyboard-accessible and screen-reader understandable.

Do not copy `folder-compare-repack.ts` wholesale: it is designed around ReactVirtualized's internal DOM and ResizeObserver/CellMeasurer cache.

## Phase 4 — Search and usability parity (only if still missing)

Audit the existing `q` state and current controls first. Add or improve in-diff search only if there is a real gap. Consider file tree collapse, panel resize and font controls only when justified by a concrete use case and testable behavior.

## Verification gates

- Unit tests for position parsing, range normalization, path matching, side mapping and unassigned-line classification.
- DOM-level tests for component switching, hunk expansion, keyboard navigation and stale render cleanup.
- Regression tests against actual Kafka/Maven/Flink fixture-derived artifacts.
- Existing `app/test-viewer-*.mjs` tests.
- Docker route tests and full Docker CI smoke.
- Browser checks at desktop and narrow viewport sizes.
- No changes to report schema, artifact verification, Docker auth, queue semantics, upload API or MCP unless separately scoped and approved.
