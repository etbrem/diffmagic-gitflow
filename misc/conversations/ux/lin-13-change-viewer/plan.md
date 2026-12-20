# LIN-13 execution plan — selective change_viewer behavior port

**Status:** Proposed implementation plan; not authorization to begin implementation. The investigation and recommendation are documented in PR #46. This plan turns the recommended selective port into a sequenced, testable follow-up while keeping the existing browser application and service contracts intact.

## Objective

Bring the most valuable semantic-review interactions from the pinned `Bitroix1/change_viewer` folder-compare implementation into Diffmagic's existing static browser viewer. Prioritize accurate component-to-diff navigation and highlighting, followed by focused context presentation where the current renderer demonstrably lacks it.

The upstream reference remains pinned at `e726e9a64ebe5a889d9015d28ce3e6665394c279`. Treat it as a behavioral and algorithmic reference, not as an application or dependency to transplant.

## Non-negotiable boundaries

- Keep `app/` as the browser viewer for Docker and GitHub OAuth modes.
- Preserve the validated schema-v2 artifact/manifest contract and its checksum and provenance validation.
- Preserve existing REST, upload, run queue, source retrieval and MCP boundaries.
- Preserve All, component and Miscellaneous/unassigned semantics; never silently hide changed lines that are not assigned to a selected component.
- Preserve current responsive/mobile behavior, deep links and unified/split diff modes.
- Do not introduce Electron, React, GitHub Desktop components, Node filesystem access, a second server, or a duplicate run pipeline.
- Do not copy the upstream ReactVirtualized-dependent repacking implementation or couple new behavior to its DOM structure.
- Keep any upstream-derived code minimal, independently browser-safe, and accompanied by the required MIT attribution/notices.
- Do not broaden into report-schema, producer, queue, API, authentication, upload or MCP changes. Such work requires a separate scope and approval.

## Execution sequence

Phases may be combined when the same owner can complete them efficiently without weakening the review gates. Do not create an agent/task boundary for every phase. Keep one accountable implementation owner; delegate only a bounded, independently reviewable task when parallel work has a clear benefit. The implementation owner integrates all delegated changes and owns the final regression run.

### Phase 0 — Authorization and current-baseline refresh

**Purpose:** Confirm the proposed port is still useful against the current code, rather than implementing historical gaps.

1. Obtain explicit authorization for the selective implementation; this document and PR #46 alone do not grant it.
2. Re-read the current `app/viewer-core.mjs`, `app/viewer-diff-render.mjs`, `app/viewer-report.mjs`, related CSS, tests, and relevant Docker/API documentation at the implementation base commit.
3. Inspect the existing `q` state and current filtering/search behavior before proposing any additional search UI.
4. Run the existing viewer tests and relevant Docker route/smoke tests; record exact commands, commit SHA and results in `EVIDENCE.md`.
5. Select representative real schema-v2 artifacts/fixtures covering additions, deletions, renames, multi-line node spans, multiple files, and changed files with no semantic component ownership.
6. Write down the concrete behavior gaps that remain after this audit. Remove or defer any proposed feature already adequately supported.

**Exit gate:** Explicit authorization recorded; baseline is reproducible; each implementation item maps to a verified current gap. If there is no material gap, stop and recommend closing the implementation follow-up without code changes.

### Phase 1 — Browser-safe semantic range mapping

**Purpose:** Make semantic node/component positions map deterministically to current diff rows before changing presentation.

1. Define a small normalized range representation with explicit before/after side, repository-relative path, start/end line and column, and validated bounds.
2. Reuse existing normalized artifact projection where correct; avoid creating a parallel artifact parser or weakening validation.
3. Implement/adjust pure mapping helpers for node positions to changed-file and diff-row coordinates.
4. Handle additions, deletions, renames and old/new paths explicitly; do not match files by basename alone.
5. Reject or safely ignore malformed, negative, reversed, out-of-range or ambiguous positions with diagnosable behavior.
6. Derive component ownership from actual artifact evidence. Compute Miscellaneous from changed lines not claimed by any component; absence of evidence must not be treated as proof of ownership.
7. Keep the helper independent of browser DOM and upstream ReactVirtualized implementation details.

**Tests:** position parsing; line/column normalization; before/after side mapping; multi-line spans; path normalization and traversal rejection; rename handling; overlapping component ranges; malformed positions; unassigned-line classification; empty semantic data.

**Exit gate:** Pure tests pass and mapping is demonstrated against real representative artifacts. No renderer changes until this gate passes.

### Phase 2 — Component-focused diff navigation and emphasis

**Purpose:** Connect existing component selection to precise diff locations without losing context or discoverability.

1. Selecting a component identifies its relevant files and exact supported source/diff ranges.
2. Highlight the selected component's ranges in the existing renderer; preserve side-aware behavior in split mode and correct line mapping in unified mode.
3. Selecting a semantic node navigates to its corresponding file/range and updates the existing detail/source panel.
4. Keep unrelated changed lines discoverable. Prefer clear dimming or explicitly reversible filtering over removing lines without indication.
5. Keep All as the complete unfiltered diff.
6. Keep Miscellaneous limited to genuinely unassigned changed lines, and make the classification explainable from the range mapping.
7. Preserve deep-link state and ensure component/file/line selection does not leave stale highlights after rerendering.

**Tests:** component switching; node-to-diff navigation; All/Miscellaneous invariants; overlapping ranges; deleted/added sides; unified/split consistency; deep links; rerender cleanup.

**Exit gate:** UI behavior is covered by focused tests and confirmed against real artifacts; no semantic changes are made to artifact interpretation beyond the documented mapping.

### Phase 3 — Context expansion and navigation refinement

**Purpose:** Improve focused review while retaining surrounding source context.

1. Add explicit, reversible controls to reveal surrounding context around a focused/filtered hunk only if the current renderer lacks an equivalent.
2. Preserve file/hunk collapse and expansion behavior.
3. Synchronize scrolling only where stable row correspondence exists; otherwise use explicit navigation rather than approximate synchronization.
4. Avoid hidden-row measurement/repacking tricks tied to ReactVirtualized.
5. Ensure controls are keyboard-operable, have accessible names/states, and remain usable at narrow viewport sizes.
6. Keep unified and split modes behaviorally consistent.

**Tests:** expand/collapse state; keyboard interaction; accessible state; stable navigation across both diff modes; narrow viewport behavior; stale state cleanup.

**Exit gate:** Context controls do not lose changed lines, break navigation, or introduce renderer/measurement coupling.

### Phase 4 — Optional parity items, only when justified

Audit existing behavior before implementing each item. Search, file-tree controls, panel resizing, font controls and further scroll synchronization are not automatic deliverables. Implement only a specific user-visible gap that is still present, small enough to test, and within LIN-13's semantic-review scope.

**Exit gate:** Every optional item has a verified gap, a focused acceptance test and no duplication of existing controls. Otherwise record it as deferred.

### Phase 5 — Full regression and integration review

Run and record:

- focused semantic range/mapping tests;
- relevant `app/test-viewer-*.mjs` tests and the full viewer test set;
- artifact validation and manifest/checksum regression tests;
- representative Kafka, Maven-SCM and Flink fixture-derived artifact checks where available;
- Docker route/API smoke tests and the applicable Docker CI workflow;
- browser checks for desktop and narrow/mobile layouts;
- All/component/Miscellaneous, additions/deletions/renames, unified/split modes, deep links and source detail.

Review the final diff for accidental changes to report schema, artifact validation, API/authentication, uploads, queue semantics, MCP, OAuth, or mobile layout. Confirm license notices if any upstream code was copied or adapted.

**Exit gate:** All required checks pass, results and exact commands are recorded in `EVIDENCE.md`, and an independent reviewer confirms the invariants and test coverage.

### Phase 6 — Documentation and issue closure decision

1. Update `PROGRESS.md` with completed work, remaining limitations and exact verification results.
2. Update `EVIDENCE.md` with implementation commit(s), test outputs and artifact cases.
3. Update `DECISIONS.md` only if implementation evidence changes a recommendation or invariant.
4. Keep `PORT_PLAN.md` as the technical breakdown/reference; keep this `plan.md` as the execution sequence and gates.
5. Update LIN-13 with the implementation PR and evidence. Close it only when the agreed acceptance criteria are satisfied; otherwise leave it open with explicit remaining work.

## Acceptance criteria

1. Existing static `app/` remains the sole browser viewer; no Electron runtime or wholesale upstream dependency tree is added.
2. Semantic component/node positions map correctly to before/after diff ranges, including multi-line spans and renames.
3. Component selection and node navigation focus the correct files/ranges without hiding unassigned changes.
4. All remains the complete diff; Miscellaneous represents only changed lines not assigned to a component.
5. Context expansion/navigation is accessible and consistent across supported diff modes, if implemented.
6. Existing artifact, report, API, Docker, OAuth, upload, MCP, queue and mobile behavior remains intact.
7. Focused tests, existing viewer tests and applicable Docker/CI checks pass against representative real artifacts.
8. Evidence, documentation and LIN-13 status accurately reflect what was actually implemented and verified.

## Stop conditions

Stop and report rather than silently expanding scope if the current artifact model cannot represent the required mapping, real fixtures contradict the assumptions, a proposed change requires report-schema or service-contract changes, upstream code licensing is unclear, or a regression cannot be resolved within this scope. Do not weaken artifact validation or hide data to make a test pass.
