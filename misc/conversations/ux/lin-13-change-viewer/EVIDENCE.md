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
