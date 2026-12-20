# Progress

**Status:** Investigation complete; no application code changed.

## Completed

- [x] Read `misc/playbooks/conversations.md` and followed its workspace structure.
- [x] Retrieved LIN-13 and its original description.
- [x] Inspected the pinned `change_viewer` repository at `e726e9a64ebe5a889d9015d28ce3e6665394c279`.
- [x] Inspected the original Electron package manifest, folder-compare source layout, highlight/repack/data helpers and fixture directories.
- [x] Inspected the current `app/` report renderer, diff renderer, local client, and `docker/serve.py` static/API service.
- [x] Reviewed the UX research/design workspace and relevant merged PRs #12, #24–#29; checked later API/MCP/upload PR scope where it affects integration boundaries.
- [x] Determined that the old UX research contains stale statements about missing local run composition; PR #28 subsequently implemented it.
- [x] Recorded the replace-versus-port recommendation and a bounded follow-up plan.

## Findings

- The upstream project is a full Electron fork of GitHub Desktop, not a web component or standalone viewer server.
- The original app expects local folder selection and Electron/Node filesystem access.
- Its semantic review model and component-to-line navigation are valuable.
- The Docker service already serves the static `app/` and its existing report renderer from the verified artifact format.
- A complete upstream replacement would add incompatible runtime/dependency assumptions and discard existing Docker/API/OAuth integration.

## Next actions

1. Review this recommendation and decide whether to authorize the selective UI port.
2. If authorized, start with a focused, testable component-to-line mapping/highlight improvement; do not import the Electron application.
3. Keep the existing artifact validation, report schema, Docker API, OAuth entry and mobile behavior unchanged.
4. Update this workspace with implementation evidence and exact tests after the port.

## Gates

- **Architecture gate:** preserve `app/` and the Docker static-serving contract.
- **Data gate:** prove original node positions map correctly to the current normalized report model for additions, removals, renames and multi-line spans.
- **UX gate:** preserve All / component / Miscellaneous semantics and context expansion.
- **Regression gate:** existing report, artifact validation, mobile, route and Docker CI tests remain green.

## Blockers

No technical blocker to a selective port. Implementation is pending a decision to proceed; no code changes are included in this investigation.
