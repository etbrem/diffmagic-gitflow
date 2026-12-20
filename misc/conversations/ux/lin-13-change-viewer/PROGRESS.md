# Progress

**Status:** Investigation and planning complete; selective implementation authorized 2026-12-21. Phase 0 (baseline audit) complete at `c0cf1cf` (P0 evidence `02ec666`); Phase 1 (browser-safe semantic range mapping) complete at `e9e2a68` on `work/lin-13-p1`; Phase 2 (component-focused diff navigation) next.

## Completed

- [x] Read `misc/playbooks/conversations.md` and followed its workspace structure.
- [x] Retrieved LIN-13 and its original description.
- [x] Inspected the pinned `change_viewer` repository at `e726e9a64ebe5a889d9015d28ce3e6665394c279`.
- [x] Inspected the original Electron package manifest, folder-compare source layout, highlight/repack/data helpers and fixture directories.
- [x] Inspected the current `app/` report renderer, diff renderer, local client, and `docker/serve.py` static/API service.
- [x] Reviewed the UX research/design workspace and relevant merged PRs #12, #24–#29; checked later API/MCP/upload PR scope where it affects integration boundaries.
- [x] Determined that the old UX research contains stale statements about missing local run composition; PR #28 subsequently implemented it.
- [x] Recorded the replace-versus-port recommendation and technical implementation breakdown in `PORT_PLAN.md`.
- [x] Added `PLAN.md` with the proposed execution sequence, scope invariants, verification gates and acceptance criteria.
- [x] Linked `PLAN.md` from the workspace README and index.
- [x] Phase 0 audit at `c0cf1cf` (2026-12-20): re-read viewer modules/tests, audited `q` and the mapping helpers, reran the viewer test baseline, inspected the `/tmp/dm_orig_f720d36ee196` fixture read-only, and recorded a verified Phase 1 gap list in `EVIDENCE.md` (E-009–E-014).
- [x] Phase 1 at `e9e2a68` on `work/lin-13-p1`: pure `app/viewer-semantics.mjs` + unit test `app/test-viewer-semantics.mjs` (30 cases, real-artifact check read-only), independent S2 review with changes-requested, correction round, and full viewer/support test rerun recorded in `EVIDENCE.md` (E-015, E-016).

## Findings

- The upstream project is a full Electron fork of GitHub Desktop, not a web component or standalone viewer server.
- The original app expects local folder selection and Electron/Node filesystem access.
- Its semantic review model and component-to-line navigation are valuable.
- The Docker service already serves the static `app/` and its existing report renderer from the verified artifact format.
- A complete upstream replacement would add incompatible runtime/dependency assumptions and discard existing Docker/API/OAuth integration.

## Next actions

1. Phase 2: wire the accepted semantic range mapping into the renderer (component-focused diff navigation, side-aware emphasis, explainable unassigned lines) without changing the artifact schema or service contract.
2. Verify the mapping against real artifacts (e.g. `/tmp/dm_orig_f720d36ee196`) before any renderer change.
4. Add component-focused navigation/highlighting and context expansion only where the refreshed baseline confirms a real gap.
5. Run focused, full viewer, artifact-validation, Docker and browser/mobile regression checks; record exact evidence.
6. Update this workspace and LIN-13 with implementation results; close LIN-13 only when its acceptance criteria are met.

## Gates

- **Authorization gate:** satisfied 2026-12-21 (user authorized executing `PLAN.md`); recorded in `EVIDENCE.md` E-009.
- **Architecture gate:** preserve `app/` and the Docker static-serving contract.
- **Data gate:** prove original node positions map correctly to the current normalized report model for additions, removals, renames and multi-line spans.
- **UX gate:** preserve All / component / Miscellaneous semantics, discoverability of unassigned changes and accessible context expansion.
- **Regression gate:** existing report, artifact validation, mobile, route and Docker CI tests remain green.
- **Independent review gate:** verify invariants, tests and evidence before acceptance.

## Blockers

No technical blocker to a selective port has been established. Implementation remains pending explicit authorization; no application code changes are included in this investigation or planning work.
