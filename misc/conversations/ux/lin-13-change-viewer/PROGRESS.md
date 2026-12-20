# Progress

**Status:** Investigation and planning complete; implementation not started.

## Completed

- [x] Read `misc/playbooks/conversations.md` and followed its workspace structure.
- [x] Retrieved LIN-13 and its original description.
- [x] Inspected the pinned `change_viewer` repository at `e726e9a64ebe5a889d9015d28ce3e6665394c279`.
- [x] Inspected the original Electron package manifest, folder-compare source layout, highlight/repack/data helpers and fixture directories.
- [x] Inspected the current `app/` report renderer, diff renderer, local client, and `docker/serve.py` static/API service.
- [x] Reviewed the UX research/design workspace and relevant merged PRs #12, #24–#29; checked later API/MCP/upload PR scope where it affects integration boundaries.
- [x] Determined that the old UX research contains stale statements about missing local run composition; PR #28 subsequently implemented it.
- [x] Recorded the replace-versus-port recommendation and technical implementation breakdown in `PORT_PLAN.md`.
- [x] Added `plan.md` with the proposed execution sequence, scope invariants, verification gates and acceptance criteria.
- [x] Linked `plan.md` from the workspace README and index.

## Findings

- The upstream project is a full Electron fork of GitHub Desktop, not a web component or standalone viewer server.
- The original app expects local folder selection and Electron/Node filesystem access.
- Its semantic review model and component-to-line navigation are valuable.
- The Docker service already serves the static `app/` and its existing report renderer from the verified artifact format.
- A complete upstream replacement would add incompatible runtime/dependency assumptions and discard existing Docker/API/OAuth integration.

## Next actions

1. Obtain explicit authorization before beginning the selective implementation; this plan and documentation PR do not authorize code changes.
2. Refresh the current app, artifact contract and test baseline at the implementation base commit.
3. Implement and test browser-safe side-aware semantic range mapping before changing renderer behavior.
4. Add component-focused navigation/highlighting and context expansion only where the refreshed baseline confirms a real gap.
5. Run focused, full viewer, artifact-validation, Docker and browser/mobile regression checks; record exact evidence.
6. Update this workspace and LIN-13 with implementation results; close LIN-13 only when its acceptance criteria are met.

## Gates

- **Authorization gate:** implementation does not start until explicitly authorized.
- **Architecture gate:** preserve `app/` and the Docker static-serving contract.
- **Data gate:** prove original node positions map correctly to the current normalized report model for additions, removals, renames and multi-line spans.
- **UX gate:** preserve All / component / Miscellaneous semantics, discoverability of unassigned changes and accessible context expansion.
- **Regression gate:** existing report, artifact validation, mobile, route and Docker CI tests remain green.
- **Independent review gate:** verify invariants, tests and evidence before acceptance.

## Blockers

No technical blocker to a selective port has been established. Implementation remains pending explicit authorization; no application code changes are included in this investigation or planning work.
