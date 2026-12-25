# Evidence ledger

## E-001 — Conversation playbook

**Status:** VERIFIED. Read `misc/playbooks/conversations.md` on 2026-12-20. Workspace location, concise bootstrap, canonical document ownership and no-duplicate-facts rules followed.

## E-002 — LIN-13 original issue

**Status:** VERIFIED. Linear issue LIN-13 title: “Use change_viewer”. Original description: “The old change_viewer code may be reused in the app/**/*.js so we get what the authors canonically wanted the diff view to look like”. The issue's broad wording is refined by this investigation; it does not imply wholesale application replacement.

## E-003 — Original upstream identity and runtime

**Status:** VERIFIED. Inspected pinned `Bitroix1/change_viewer@e726e9a64ebe5a889d9015d28ce3e6665394c279`, its root README, `app/package.json`, `app/src` and `app/src/ui/folder-compare/`.

- Root README identifies an Electron-based GitHub Desktop fork using TypeScript and React.
- `app/package.json` identifies DiffMagic 3.5.4, `main.js`, React/React DOM 16 and Desktop/Electron-specific dependencies.
- The correct folder-compare path is `app/src/ui/folder-compare/`, not `app/src/ui/changes/`.

## E-004 — Original folder-compare architecture

**Status:** VERIFIED. Inspected `folder-compare-view.tsx`, `folder-compare-highlight.ts`, `folder-compare-repack.ts`, `folder-compare-data.ts`, `diff-generator.ts` at the pinned revision.

The UI uses before/after/diffmagic output folders, a resizable three-region layout, component and file navigation, component-to-line highlights, a right-side node inspector, context expansion and a GitHub Desktop diff renderer. Highlight mapping supports side-aware single/multi-line positions. Repacking depends on ReactVirtualized internal DOM and measurement behavior.

## E-005 — Existing current app and Docker integration

**Status:** VERIFIED. Inspected current `app/viewer-report.mjs`, `app/viewer-diff-render.mjs`, `app/viewer-local.mjs`, `app/viewer-local-client.mjs`, `app/viewer-core.mjs`, `docker/serve.py`, `docker/API.md` and `docker/README.md`.

The browser viewer is already static, uses the Docker REST client, supports local runs and report rendering, and is shared with the GitHub OAuth entry. Docker serves `app/` and its API from the same service.

## E-006 — Relevant pull requests

| PR | State | Relevance |
|---|---|---|
| [#12](https://github.com/etbrem/diffmagic-gitflow/pull/12) | Merged | Original browser-based report viewer POC and artifact validation / GitHub OAuth flow. |
| [#24](https://github.com/etbrem/diffmagic-gitflow/pull/24) | Merged | Docker phase 1; static local viewer served by `diffmagic serve`. |
| [#25](https://github.com/etbrem/diffmagic-gitflow/pull/25) | Merged | Docker phase 2; local run form and polling groundwork. |
| [#26](https://github.com/etbrem/diffmagic-gitflow/pull/26) | Merged | Shared pipeline, REST/MCP hardening and Docker integration; no Electron replacement. |
| [#27](https://github.com/etbrem/diffmagic-gitflow/pull/27) | Merged | UX research/design workspace, including three-region change_viewer-inspired report design. |
| [#28](https://github.com/etbrem/diffmagic-gitflow/pull/28) | Merged | Rich local Docker viewer, responsive panels, report layout and mobile behavior; current baseline supersedes earlier design-only assumptions. |
| [#29](https://github.com/etbrem/diffmagic-gitflow/pull/29) | Merged | Agent-facing interface design; preserve separation between static viewer and richer MCP interface. |
| [#32](https://github.com/etbrem/diffmagic-gitflow/pull/32) | Open at inspection | MCP token-efficiency work explicitly leaves viewer and REST routes unchanged; not a dependency for LIN-13. |
| [#42](https://github.com/etbrem/diffmagic-gitflow/pull/42) | Merged | LIN-11 source uploads use the same existing run pipeline; report viewer remains a separate concern. |
| [#43](https://github.com/etbrem/diffmagic-gitflow/pull/43) | Merged | REST integration guide documents run/upload/API contract used by Docker clients. |
| [#45](https://github.com/etbrem/diffmagic-gitflow/pull/45) | Merged | Compose configuration forwarding; operational context only, no viewer implementation change. |

## E-007 — Existing UX workspace status correction

**Status:** VERIFIED. The older `misc/conversations/ux/diffmagic-ux/RESEARCH.md` was written 2026-12-10 and describes missing Docker composer/lifecycle/file-tree behavior. PR #28 subsequently added the local run form, polling and rich report UI. Do not treat those historical gaps as current.

## E-008 — Verification limitations

**Status:** OPEN. This was a source/documentation investigation. No local checkout, runtime browser session, Docker build, CI run, benchmark or code change was performed in this task. Implementation-level behavior must be verified in a follow-up before acceptance.

## E-009 — Authorization and audit baseline

**Status:** VERIFIED. The user authorized executing `PLAN.md` for LIN-13 (selective port) on 2026-12-21 (as relayed in the P0 phase brief; the system clock read 2026-12-20T20:35Z during this audit). Audit base commit: `c0cf1cf3447f31feb8a8a5d42086c08ca988c37a` on `work/lin-13-p0` (cut from `lin-13-selective-port`), Node v26.13.1.

## E-010 — Viewer test baseline (independently rerun)

**Status:** VERIFIED. Ran in this worktree at `c0cf1cf`:

- `for f in app/test-viewer-*.mjs; do node "$f"; done` — all 24 exit 0. `test-viewer-core.mjs` prints `SKIP: set DIFFMAGIC_ARTIFACT_DIR to an extracted real workflow artifact.`; the rest PASS (layout/mobile/scroll/ui-regression are static because Playwright is not installed).
- `node app/test-auth-static.mjs` PASS; `node app/test-workflow-contract.mjs` PASS; `node app/test-zip-guard.mjs` PASS.
- `node app/test-java-discovery.mjs` exit 1, `RESULT: FAIL (1 failing checks)` (generic-staging-listing) — pre-existing and unrelated to the viewer.

## E-011 — Existing `q` search/filter behavior (audited)

**Status:** VERIFIED, by reading `app/viewer-report.mjs` at `c0cf1cf`.

- `q` is URL state (`parseUrlState` line 143, written back in `pushUrlState` line 160) and is copied verbatim to `filterQuery` in `syncFromUrl` (line 350).
- The sidebar search input (line 577) places `filterQuery` and lowercases/trims only on user input (line 579).
- The only consumer filters **component names** (line 630, `component.name.toLowerCase().includes(filterQuery)`). It does not filter the file tree, does not filter or highlight diff lines, and does not hide the All or Miscellaneous entries.
- `resetSelection` clears `q` (line 897). No test covers `q` (`grep -n "q" app/test-viewer-*.mjs` found none).

## E-012 — Mapping helpers in `viewer-core.mjs` (audited)

**Status:** VERIFIED, by reading `app/viewer-core.mjs` at `c0cf1cf`.

- `parsePosition` accepts `line:col[-line:col]`; invalid input returns `null`.
- `filePath(name, files)` matches an exact path or a unique `/`-suffix, else `null`.
- `projectComponents` maps `change.from`/`change.to` endpoints and node positions; side comes only from `kind === 'Removal' ? 'before' : 'Addition' ? 'after' : null`.
- `collectComponentLines` expands each location's start..end line into a per-`file\0side` set, capped at `endLine <= startLine + 2000`.
- `classifyDiffLine` treats `Delete` as before side, `Add` as after side; for a selected component it tests membership in that component's locations; for `misc` it tests absence from `allComponentLines`.
- Only `app/test-viewer-core.mjs` covers these helpers, and it SKIPs without `DIFFMAGIC_ARTIFACT_DIR`.

## E-013 — Verified gaps for Phase 1 (browser-safe semantic range mapping)

**Status:** VERIFIED against the code above. Each item is a current behavior, not a historical assumption.

1. **Modification changes are dropped.** Only `Addition`/`Removal` produce a side; `Modification` endpoints get `side: null` and are discarded, so modified lines are classified unassigned (misc).
2. **Renames are not handled explicitly.** Files are keyed by the post-change path from `precomputed_diffs`; an endpoint referring to the pre-change (old) path resolves only if it uniquely suffix-matches, otherwise the location is silently dropped. No old→new path mapping exists.
3. **Ambiguous paths silently vanish.** `filePath` returns `null` for non-unique suffix matches; `loc` then drops the range with no diagnostic.
4. **Malformed positions are silently ignored.** `parsePosition` returning `null` produces no diagnosable output.
5. **Absence of evidence = unassigned.** `misc` is derived from not being in `allComponentLines`; a location that failed to map (items 1–4) or a line beyond the 2000-line cap is misreported as unassigned. This contradicts the PLAN requirement that absence of evidence must not be treated as proof of ownership.
6. **No per-component ownership index.** Overlaps are only a union set; there is no interval structure, and `classifyDiffLine` re-scans all locations per line.
7. **Column information is parsed but never used**; ranges are line-only.
8. **Side mapping depends on change kind alone**; a `Delete` diff row always maps to before and `Add` to after, with no validation that the artifact's ranges agree.
9. **No unit tests for mapping.** There are no tests for rename handling, ambiguous paths, overlapping ranges, multi-line spans, malformed positions, or unassigned classification; the only coverage needs an artifact env var and real artifact.
10. **`q` normalization is inconsistent** (lowercased on input, raw from URL) and `q` only filters component names; the PLAN's search-parity item (`PORT_PLAN` Phase 4) is therefore deferred until the mapping phase is done.

## E-014 — Fixtures available for mapping checks

**Status:** VERIFIED. `/tmp/dm_orig_f720d36ee196` contains `manifest.json`, `outputs/` (including `precomputed_diffs.json` and `diff_components.json`), `input-diff.patch` and `provenance.txt`; it is a real netty artifact with 9 components, kinds `{add, delete}`, change kinds `{Addition, Removal}` and two modified files. It can be read read-only for Phase 1 verification. `test-viewer-core.mjs` with only `DIFFMAGIC_ARTIFACT_DIR` set falls through to `/mnt/data/tmptest-report.zip` (ENOENT here); the offline path needs `DIFFMAGIC_ARTIFACT_ZIP` as well.

## E-015 — Phase 1 implementation: browser-safe semantic range mapping

**Status:** VERIFIED. Stage S1 (implementation owner) on branch `work/lin-13-p1`, base `059cfaa` (P0 evidence cherry-picked from `02ec666`). Code commit: `e9e2a68` `feat(lin-13): add browser-safe semantic range mapping`. Files: `app/viewer-semantics.mjs` (new pure module, no imports) and `app/test-viewer-semantics.mjs` (new unit test). No renderer, UI, Docker, schema, REST/MCP or auth file changed; no build, compiler, Docker or network command was run.

**Design recorded:**

- Normalized range `{side: before|after, file, startLine, startColumn, endLine, endColumn}`; `safeRelativePath` rejects absolute paths, backslashes, NULs and dot segments; `parsePosition` rejects malformed, reversed and non-positive spans.
- Diagnostics shape `{reason, file, position, side, candidates?}` with reason codes `missing-file`, `unsafe-path`, `unresolved-file`, `ambiguous-file`, `malformed-position`, `unknown-side`, `unknown-change-kind`, `ambiguous-side`. Exact duplicates are deduped. `projectSemanticLocations` returns `{locations, diagnostics}`; nothing is silently dropped.
- Sides: `Addition`/`Removal` map both endpoints to their kind side; `Modification` change maps `from`→before and `to`→after; a `Modification` node has one position and yields `ambiguous-side` instead of a guessed side.
- Renames: caller-supplied old→new pairs (`options.renames`, array/Map/object); an old path resolves only by exact path or a unique `/`-suffix that contains a directory separator, never a bare basename; ambiguity is diagnosed with candidate paths. No patch parsing.
- Ownership: merged line intervals per file/side, binary-search lookup. `classifyDiffLine` returns `misc` only for a changed row with a side, a line number and no component claim **and no mapping diagnostic for that file/side**; otherwise `unassigned`. Ambiguous/unresolved file diagnostics are registered under every candidate path, so a failed mapping cannot masquerade as proof of non-ownership.

**Commands and results (run in this worktree):**

- `node app/test-viewer-semantics.mjs` → exit 0. 30 named cases PASS; fixture check ran against `/tmp/dm_orig_f720d36ee196` (read-only): 9 components, 32 locations, 122 changed rows classified, deterministic on a second projection.
- `DIFFMAGIC_SEMANTICS_FIXTURE=/nonexistent node app/test-viewer-semantics.mjs` → exit 0, prints `SKIP fixture check: ...` (the fixture case is not registered).
- `for f in app/test-viewer-*.mjs; do node "$f" || echo "FAIL $f"; done` → 25/25 exit 0, no `FAIL` line. `test-viewer-core.mjs` still SKIPs without `DIFFMAGIC_ARTIFACT_DIR`.
- `node app/test-auth-static.mjs` → PASS; `node app/test-workflow-contract.mjs` → PASS; `node app/test-zip-guard.mjs` → PASS.
- `node app/test-java-discovery.mjs` → exit 1, `RESULT: FAIL (1 failing checks)`, `generic-staging-listing` only: unchanged pre-existing failure, not fixed here.
- `git status --short` before the code commit showed only the two new files; after the docs commit, `git diff --stat lin-13-selective-port...HEAD` shows only `app/viewer-semantics.mjs`, `app/test-viewer-semantics.mjs`, `EVIDENCE.md` and `PROGRESS.md`.

## E-016 — Phase 1 independent review and correction round

**Status:** VERIFIED. Stage S2 (independent review, separate delegated agent, read-only) returned **changes-requested**; findings were sent back to the S1 owner (`t3_thread_send`) and corrected before `e9e2a68`.

- MEDIUM (requirement 5): ambiguous/unresolved file diagnostics carried the raw reference, so they never attached to a diff row and both candidate files still classified as `misc`. Fixed by carrying `candidates` and registering the diagnostic under each candidate; a test proves rows in both `src/main/.../Alpha.java` and `src/test/.../Alpha.java` classify as `unassigned` after an ambiguous `Alpha.java` reference.
- LOW: added tests for rename-by-unique-suffix, rename target absent (`UNRESOLVED_FILE`), `lhs`/`rhs` aliases, optional end-line form `12:4-14`; `collectComponentLines` now normalizes the side; the fixture skip is explicit instead of a PASS with a SKIP log.
- S2 checked the 3 cross-file `Addition` endpoints against the artifact's `lhs`/`rhs` JDT trees: all are rhs (new-side) nodes, so kind-side mapping is correct for this artifact. This corrects an earlier assumption that `from` is always the old location.
- Requirements 1, 2, 4, 6, 7 pass; 3 and 8 pass after the test additions; 5 passes after the MEDIUM fix.

**Open limitations (not blockers):** the `Modification` from→before/to→after mapping is implemented but unverified against a real artifact (no available artifact contains a Modification change or node); position bounds are syntactic only (the module cannot know file length); renderer/UI wiring, `q`-search parity and context expansion are Phase 2+ work.

## E-017 — Phase 2 implementation: component-focused navigation and emphasis

**Status:** VERIFIED. Code commit `9fb3f72` `feat(lin-13): focus component diff navigation [P2]` on `t3/component-diff-navigation` (cut from `work/lin-13-p1` at `f215f7c`). No artifact schema, service, API, authentication, Docker or MCP file changed.

**Files:** `app/viewer-semantics.mjs` (adds pure `projectComponentSet`), `app/viewer-artifact.mjs` (semantic projection of the validated report), `app/viewer-diff-render.mjs` (side-aware classification through `classifyDiffLine`), `app/viewer-report.mjs` (component/node navigation, discoverability, All/Miscellaneous invariants, deep links), `app/viewer.css` (distinct unassigned/node styles), `app/test-viewer-semantics.mjs` (component-set coverage), `app/test-viewer-component-navigation.mjs` (new renderer test).

**Design recorded:**

- `withSemantics` keeps the artifact contract: it projects each raw component's changes and node group with `projectComponentSet`/`projectSemanticLocations`, replaces the legacy `locations` with exact semantic ranges (keeping `legacyLocations`), attaches per-node targets and diagnostics, and aggregates `locations`, `diagnostics`, an ownership index and a diagnostics index. No schema field changes.
- A component selection no longer sets `selectedFile`; every file stays rendered and unrelated changed lines are dimmed (`.diff-other-component`), so nothing is silently removed. An explicit node/file selection applies a reversible file filter with a visible clear control.
- Unified and split rows share one classifier: `Delete` uses the before side/`oldLineNumber`, `Add` uses the after side/`newLineNumber`, context stays context. Node focus adds `.diff-node-target` only on the node's explicit side/range.
- Node rows are buttons. A mapped node navigates to its file/range and shows that range in the source panel; an ambiguous node (for example a `Modification` node) navigates to its file/line but explains `ambiguous-side` instead of guessing. Source fetches keep the existing supersession guard.
- Miscellaneous uses the global ownership index plus the diagnostics index: a changed row is `misc` only when no component claims it **and** no mapping diagnostic exists for its file/side; otherwise it is `unassigned`. A short summary in the panel explains the counts. `All` remains classification `all` over every file.
- Deep links keep the existing `component`, `file`, `line`, `q`, `view`, `panels` state; transient node selection is cleared on component/file/All/Miscellaneous changes and every paint recomputes classes.

## E-018 — Phase 2 regression and real-artifact verification

**Status:** VERIFIED. Run in this worktree at `9fb3f72`:

- `for f in app/test-viewer-*.mjs; do node "$f"; done` → 26 files, 0 failures (25 existing + `app/test-viewer-component-navigation.mjs`). The new test prints 6 named PASS checks: component switching/stale cleanup, overlap ranges, All/Miscellaneous invariants, added/deleted sides + split consistency, node navigation/cleanup, deep-link state.
- `node app/test-viewer-semantics.mjs` → PASS (31 named cases incl. the new `projectComponentSet` case; fixture check: 9 components, 32 locations, 122 changed rows classified).
- `node app/test-auth-static.mjs` → `RESULT: PASS (0 failing checks)`.
- `node app/test-workflow-contract.mjs` → `RESULT: PASS (0 failing checks)`.
- `node app/test-zip-guard.mjs` → `RESULT: PASS (all checks)`.
- `node app/test-java-discovery.mjs` → exit 1, `RESULT: FAIL (1 failing checks)`, only `generic-staging-listing`: unchanged pre-existing failure E-010, not fixed or hidden.
- `git diff --check` → clean.

**Real artifact (read-only, no committed script):** built a report from the extracted netty artifact `/tmp/dm_orig_f720d36ee196` with `buildReportFromLocalZip` (dummy non-empty ZIP bytes; offline checksum validation over the extracted entries). Result: 2 diff files, 9 components, 32 semantic locations, 0 diagnostics, 22 node targets; Miscellaneous classification over all changed rows `{ misc: 73, other-component: 49 }`. This matches Phase 1's 32 mapped locations and shows no changed row was lost to the new pipeline.

## E-019 — Phase 2 delegation attempt (process deviation)

**Status:** RECORDED, not a code defect. `delegate_task` was called once for stage S1 (`clientRequestId: lin13-p2-s1`). The child run failed at `session_start` with:

`src failed during session_start. Profile already running: tmp-8f21e1b4 · PID 1162377 · vps-cf396f53 · /home/box/.t3/worktrees/agent-interface/t3-47e2c431-9b4e5940d8473305`

The temporary-profile wrapper defaults to `--optchat-connect off` and the `pi-optchat-temp` provider instance has empty `launchArgs`, so a second Pi cannot attach to the phase profile. `maxAgents` (2) and `subagentLevels` (1) were not the limit. No other provider/model was substituted (that would change the plan's provider), so the phase did S1 (implementation), S2 (focused tests) and S3 (self-review/regression) directly in this thread. Independent-agent review is therefore **not available** for this phase; the self-review covered the seven Phase 2 requirements, the new and existing tests, and the real-artifact check above.

## E-020 — Phase 3 implementation: accessible context expansion

**Status:** VERIFIED. Code commit `0f7d211` `feat(lin-13): add accessible hunk context expansion [P3]` on `work/lin-13-p3` (base `f9b78eb`, Phase 2 complete). No artifact schema, report schema, service, API, authentication, Docker, MCP or mobile-layout file changed; no build, compiler, Docker or network command was run.

**Gap audit (before changing anything):**

- File-level and hunk-level collapse/expand already exist (`viewer-diff-render.mjs` `.diff-file-title`, `.diff-hunk-bar`, `.diff-body.collapsed`, `.diff-body-wrap.collapsed`) and were preserved.
- The source panel shows only ±3 lines around a semantic range, and only for a selected component/node. There was no control to reveal unchanged lines around a diff hunk, so Phase 3 item 1 has a real gap and was implemented.

**Files:** `app/viewer-context.mjs` (new pure module), `app/viewer-diff-render.mjs`, `app/viewer-report.mjs`, `app/viewer.css`, `app/viewer-icons.mjs` (`chevron-up`), `app/test-viewer-context.mjs` (new test).

**Design recorded:**

- The artifact's `precomputed_diffs.json` file entry carries the full text of one side of the file (`file.diff.text`); `getDiffFiles` already preserves it as `file.diff`. Nothing new is fetched and no Node filesystem access is added.
- `detectTextSide` proves which side the text belongs to by aligning it with hunk rows that have a known side: `Add` rows on the new side, `Delete` rows on the old side, and `Context` rows where the old/new numbers diverge. A side is accepted only with at least one match and no mismatch; contradictory or absent evidence returns `null`, in which case no control is offered. The side is never guessed.
- `hunkExtent` derives each hunk's first/last line on that side (header fallback), and `contextGap` clamps the reveal interval to the file bounds **and to the neighbouring hunks**, so a revealed row can never be a changed line from another hunk. `contextLines` returns at most `CONTEXT_STEP` (20) per request and `MAX_CONTEXT_LINES` (200) per hunk/direction.
- Revealed rows are ordinary `Context` rows with `expandedContext: true` and `contextSide`. Because the artifact only ships one side's text, the other gutter is deliberately blank instead of being derived; in split view the missing side is an `aria-hidden` empty cell. The rows are classified `context`, never as selected/misc/unassigned.
- No hidden-row measurement or repacking is introduced. The split view already has one scrollport and pairs rows one-to-one; `pairSideBySideLines` now guarantees exactly one cell per pane per pair and keeps every `Delete` row (the old pairing silently dropped all but the last line of a consecutive delete run).
- Accessible state: file title and hunk bar expose `aria-expanded` + `aria-controls`; the hunk bar also has an accessible name with the hunk range and file. Context controls are native `<button>`s with `aria-expanded`, `aria-controls`, an accessible name including the file, and a reversible Show/Hide label. Repainting after a toggle restores keyboard focus to the successor control by stable id.
- Expansion state is keyed `${file}\0${hunkIndex}\0${direction}` and cleared when the component/file/node selection changes or when a file leaves the report; it is kept across unified/split toggles so both modes show the same state.
- No scroll synchronization was added: row correspondence in split mode is structural (one cell per pair), so approximate JS synchronization is unnecessary and would be the renderer coupling the plan forbids.

## E-021 — Phase 3 regression, real-artifact check and fixture limits

**Status:** VERIFIED. Run in this worktree at `0f7d211` (Node v26.13.1).

- Baseline before the change at `f9b78eb`: `for f in app/test-viewer-*.mjs; do node "$f"; done` → 26 files, 0 failures; `app/test-auth-static.mjs`, `app/test-workflow-contract.mjs`, `app/test-zip-guard.mjs` → exit 0; `app/test-java-discovery.mjs` → exit 1, only the pre-existing `generic-staging-listing` failure (E-010).
- After the change: `for f in app/test-viewer-*.mjs; do node "$f"; done` → 27 files, 0 failures. The new `app/test-viewer-context.mjs` prints 8 named PASS checks: `text-side-detection`, `gap-bounds-and-context-lines`, `split-pairing-keeps-every-row`, `expand-collapse-and-changed-lines`, `accessible-states-and-collapse`, `stale-context-cleanup`, `split-consistency-and-row-correspondence`, `narrow-viewport`.
- `node app/test-auth-static.mjs` → `RESULT: PASS (0 failing checks)`; `node app/test-workflow-contract.mjs` → `RESULT: PASS (0 failing checks)`; `node app/test-zip-guard.mjs` → `RESULT: PASS (all checks)`.
- `node app/test-java-discovery.mjs` → exit 1, `RESULT: FAIL (1 failing checks)`, `generic-staging-listing` only: unchanged pre-existing failure, not fixed or hidden.
- `git diff --check` → clean.
- Real artifact, read-only, no committed script: built a report from `/tmp/dm_orig_f720d36ee196` with `buildReportFromLocalZip` (offline checksum validation over the extracted entries). Result: 2 files, 9 components, 32 semantic locations, 0 diagnostics. `detectTextSide` returned `after` for both files; the gaps above and below the two hunks revealed 132 lines in total, and 0 of the revealed lines carried a number of a changed line. This is the first real-artifact confirmation that the file text belongs to the new side for modified files.
- Playwright is not installed in this environment, so the browser probes inside the existing tests skip; no real-browser or screenshot check was performed. Narrow-viewport behavior is covered by the DOM test plus the static CSS assertion (`min-height: 44px` under `max-width: 768px`).
- Side-detection limit: `file.diff.text`'s side is not a documented schema field; it is inferred at runtime from the hunk rows. When it cannot be proven, context controls are simply absent (no wrong lines are shown). Only `Modified+` fixtures were available; added/deleted/renamed file text sides have not been observed against a real artifact.
- Split-view limit: with line wrapping enabled, a long revealed context row can be taller than its empty counterpart on the other side, so pixel alignment there is not guaranteed. That is pre-existing to wrapped split view; no measurement sync was added.

## E-022 — Phase 3 review follow-up: reversible, side-safe context controls

**Status:** VERIFIED. Fix for the three MEDIUM review findings, committed at `d4f4e5e` on `work/lin-13-p3` (base `59c5c53`). Static `app/` only; no schema, API, auth, Docker or MCP changes.

- **MEDIUM 1 (partial expansion was not reversible):** `contextControl` (`app/viewer-diff-render.mjs`) now emits separate `more` and `hide` buttons in a `.diff-context-controls` wrapper. While anything is revealed a `hide` control always exists, and `more` remains until the per-hunk cap; each action keeps its own stable id from `contextToggleId`. Both expose `aria-expanded` for the controlled hunk body and the repaint still restores focus to the surviving action. CSS only stacks the two buttons (single divider). New check `partial-expansion-is-reversible` expands 20 of a 49-line gap, asserts both controls, distinct ids, `aria-expanded="true"`, then hides and asserts zero revealed rows.
- **MEDIUM 2 (`textLines` re-split every paint):** `app/viewer-context.mjs` caches the split array in a `WeakMap` keyed by the file object and re-splits only when `file.diff.text` differs from the cached string. `contextGap`/`contextLines`/`detectTextSide` therefore share one split per file per paint. New check `text-lines-cache` asserts identical array identity on repeated calls and a fresh result after mutating the text.
- **MEDIUM 3 (heuristic side detection, truncated hunk):**
  - `detectTextSide` now evaluates diverged `Context` rows once: if both numberings match it marks the evidence ambiguous and returns no side; if exactly one matches it counts for that side; if neither matches it counts as a miss for both.
  - `contextGap` independently builds the set of changed line numbers on the proven side across all hunks (`Add` → new, `Delete` → old) and returns the largest contiguous safe run nearest the hunk. An under-bounded or truncated hunk can therefore no longer leak a changed line as context.
  - New checks: `repetitive-side-detection-is-ambiguous` (a file where both numberings match yields `null`, so no control) and `truncated-hunk-changed-lines-excluded` (a later hunk containing changed line 15 outside its computed extent; the gap becomes `{from:13,to:14}` and line 15 is never revealed).
- **Tests at `d4f4e5e`:** `for f in app/test-viewer-*.mjs; do node "$f"; done` → 27 files, 0 failures. `app/test-viewer-context.mjs` → 12 named checks: `text-side-detection`, `gap-bounds-and-context-lines`, `text-lines-cache`, `repetitive-side-detection-is-ambiguous`, `truncated-hunk-changed-lines-excluded`, `split-pairing-keeps-every-row`, `expand-collapse-and-changed-lines`, `partial-expansion-is-reversible`, `accessible-states-and-collapse`, `stale-context-cleanup`, `split-consistency-and-row-correspondence`, `narrow-viewport`. `app/test-auth-static.mjs`, `app/test-workflow-contract.mjs`, `app/test-zip-guard.mjs` → exit 0; `app/test-java-discovery.mjs` → exit 1, only the accepted pre-existing `generic-staging-listing` failure (E-010). `git diff --check` clean.
- **Still open:** no real-browser/Playwright check (not installed); side is still inferred at runtime (no documented schema field) and only `Modified+` artifacts were exercised; wrapped split rows can still differ in pixel height. These are unchanged from E-021.

## E-023 — Semantic-bridge follow-up: one ownership index, dead duplicates removed

**Status:** VERIFIED. Committed at `53cb8e3` on `work/lin-13-p3` (base `401b53e`). In-memory `app/` only; artifact schema, REST/MCP, auth, Docker and rendering unchanged.

- **Gap found:** `buildReportFrom*` evaluated `allComponentLines: collectComponentLines(components)` *before* `...withSemantics(...)` mutated the components, so that map was built from the pre-semantic (legacy) projection while the renderers classified with the semantic ownership index. Two parallel line-claim indices disagreed for any component whose semantic range differs from the legacy projection. `allComponentLines` had no production consumer left (`app/`, `docker/`, `scripts/`, `.github/`); only test fixtures constructed it.
- **Cleanup:** removed `allComponentLines` from both report builders and its four test fixtures; removed `viewer-core.mjs`'s duplicate `collectComponentLines` and legacy `classifyDiffLine` (no imports remained after migrating `test-viewer-core.mjs` to `viewer-semantics.classifyDiffLine` with `buildOwnershipIndex`).
- **Kept deliberately:** `legacyLocations` (raw projection invariant, now asserted) and `viewer-semantics.collectComponentLines` (tested Phase-1 helper; production-dead after this cleanup, left to avoid expanding the Phase 1 API change).
- **New `app/test-viewer-semantic-bridge.mjs`** (5 named PASS checks, verified schema-v2 fixtures through `buildReportFromLocalZip` plus the real netty artifact read-only): `semantic-bridge-locations-legacy-and-nodeTargets`, `semantic-bridge-ownership-and-diagnostics-index`, `semantic-bridge-caps-changes-nodes`, `semantic-bridge-caps-components`, `semantic-bridge-real-artifact (9 components, 32 semantic locations, 0 diagnostics)`. It proves locations are the exact projection while `legacyLocations` is the raw one, ownership/diagnostics indices agree with the aggregate, nodeTargets align with raw nodes, caps (20000/2000/5000) hold, and `allComponentLines` is absent.
- **Tests:** `for f in app/test-viewer-*.mjs; do node "$f"; done` → 28 files, 0 failures (27 before plus the new test). `test-auth-static`, `test-workflow-contract`, `test-zip-guard` → exit 0. `test-java-discovery` → exit 1, unchanged single pre-existing `generic-staging-listing` failure (E-010). `git diff --check` clean.

## E-024 P3-fix re-review LOW fix (4010fff + follow-up) VERIFIED

- **Review:** independent read-only re-review of `4010fff` returned **approve** (no blocking findings) after mutation-testing each fix (restoring the old ambiguous veto, removing the trailing-newline pop, reverting `aria-controls` to the hunk body id each produced a failing assertion) and confirming the real-artifact claim read-only: 2 files, 9 components, both `side: after`, **130 revealed context rows, 0 past-EOF, 0 text mismatches, 0 revealed changed lines**.
- **LOW fixed:** `contextControl` set `aria-controls` even when collapsed, naming a region that is not in the DOM (dangling IDREF flagged by axe-class tooling). Now the control carries `aria-controls` only while the region exists, and the context tests assert the collapsed control has no reference.
- **Tests:** all 28 `app/test-viewer-*.mjs` pass, 0 failures; `test-java-discovery` unchanged single pre-existing `generic-staging-listing` failure (E-010).

## E-025 Phase 5 CI and PR state at `95281d3`

**Status:** VERIFIED (read-only check of PR #47 on 2026-12-21).

- PR #47 (`work/lin-13-p3` → `main`), head `95281d3d173c2e1c56d359f83e06f2aaf14c4a4b`, open, mergeable, 0 unresolved review threads, not merged.
- Checks on that head: `docker-build-smoke` success, `build-and-smoke-test` success, `build-consumer-cache` skipped; 3 passed, 0 pending, 0 failed.
- This closes the Phase 5 Docker route/CI item. Remaining limits are unchanged: Playwright is not installed, only `Modified+` artifacts were exercised, and wrapped split rows can differ in pixel height.

## E-026 Phase 6 documentation and issue-closure verification

**Status:** VERIFIED (Phase 6 docs commit on `work/lin-13-p3`, PR #47).

- **Tests at `9e23d31`:** all 28 `app/test-viewer-*.mjs` files pass, 0 failures. `app/test-java-discovery.mjs` still has only the accepted pre-existing `generic-staging-listing` failure (E-010), accepted as unrelated to LIN-13.
- **PR #47:** open, mergeable, 0 unresolved review threads, not merged; base `main`, head `work/lin-13-p3`. Checks reported at the `9e23d31` head: 1 passed (`docker-build-smoke`), 0 pending, 0 failed; the earlier `95281d3` head had `docker-build-smoke` and `build-and-smoke-test` success with `build-consumer-cache` skipped (E-025).
- **Reviews:** two independent read-only reviews returned approve (P3 review round resolved at `4010fff`/`95281d3`, E-024).
- **Documentation:** PROGRESS.md records Phase 6, the final commit list and the acceptance-criteria checklist; README.md and NEXT_PROMPT were updated to the post-implementation state. No code or behavior changed.
- **LIN-13:** final evidence comment posted with the PR #47 link, test/CI numbers and the approving reviews. The issue is deliberately left open (Todo) until PR #47 merges; its six acceptance criteria are met by the recorded evidence.
