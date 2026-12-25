# Decisions and recommendation

## D-001 — Retain the existing browser app; do not replace it with Electron

**Status:** Recommended; implementation decision pending user direction.

**Context:** LIN-13 asks whether the original `change_viewer` should be used in the Docker service and replace `app/`. The pinned upstream is a customized GitHub Desktop Electron application. The current Docker service serves a static browser app and exposes run, artifact, source and upload APIs.

**Recommendation:** Keep `app/` as the Docker and GitHub report-viewer implementation. Do not embed the complete upstream Electron app or migrate the Docker service to Electron.

**Rationale:**
- Electron is a desktop runtime, not a drop-in browser component or static web bundle.
- The upstream app's folder selector and filesystem model do not match Docker's REST-backed run/artifact model.
- The existing viewer already shares report rendering between local Docker and GitHub OAuth modes.
- Replacing it would discard or require reimplementing existing artifact verification, deep links, run loading, API integration, responsive behavior and tests.
- The upstream's valuable behavior can be adapted at the algorithm/interaction level without its app shell.

**Consequences:** Preserve the current static app and its dependencies. Evaluate targeted ports from `app/src/ui/folder-compare/` only. Retain the MIT license and required notices if any upstream code is copied or adapted.

## D-002 — Preserve the Diffmagic report/artifact contract

**Status:** Recommended invariant.

The browser must continue consuming the validated schema-v2 artifact outputs and manifest. Do not make the UI depend on Electron folder paths or a new producer format. The key inputs remain `diff_components.json`, `diff_nodes.json`, `precomputed_diffs.json`, source trees and manifest/provenance metadata.

## D-003 — Port behavior, not the Electron component tree

**Status:** Recommended.

Candidate behavior includes component-to-line mapping, side-aware highlights, multi-line source spans, context expansion, scroll synchronization and a right-side node inspector. Do not transplant the roughly 4,000-line `FolderCompareView`, Electron dispatcher, folder picker, GitHub Desktop diff components, ReactVirtualized DOM assumptions or Node filesystem operations.

## D-004 — Keep the existing Docker/API responsibilities separate

**Status:** Recommended invariant.

`docker/serve.py` continues to serve static assets and the existing REST/MCP services. The browser obtains runs, artifacts and source through the current API/client contract. No second server, Electron process, or duplicate run pipeline is introduced.
