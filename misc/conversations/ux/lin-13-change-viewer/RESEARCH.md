# Research: original change_viewer, current app and Docker integration

Investigation date: 2026-12-20. Upstream source is pinned to `Bitroix1/change_viewer@e726e9a64ebe5a889d9015d28ce3e6665394c279`; current app observations are from `etbrem/diffmagic-gitflow` main as inspected during this task.

## Original change_viewer

### What it is

The pinned repository is a customized fork of GitHub Desktop. Its root README identifies GitHub Desktop as an Electron-based GitHub app written in TypeScript and React. The app package identifies itself as `diffmagic` / `DiffMagic`, version `3.5.4`, with `main: ./main.js`.

The package uses Electron/GitHub Desktop infrastructure and a large dependency set, including React 16, React DOM, dugite, keytar, electron-window-state, registry-js, desktop-trampoline, desktop-notifications and other Desktop-specific packages. It is not a self-contained web component.

Useful upstream entry points at the pinned revision:

- [Folder compare directory](https://github.com/Bitroix1/change_viewer/tree/e726e9a64ebe5a889d9015d28ce3e6665394c279/app/src/ui/folder-compare)
- [folder-compare-view.tsx](https://github.com/Bitroix1/change_viewer/blob/e726e9a64ebe5a889d9015d28ce3e6665394c279/app/src/ui/folder-compare/folder-compare-view.tsx)
- [folder-compare-highlight.ts](https://github.com/Bitroix1/change_viewer/blob/e726e9a64ebe5a889d9015d28ce3e6665394c279/app/src/ui/folder-compare/folder-compare-highlight.ts)
- [folder-compare-repack.ts](https://github.com/Bitroix1/change_viewer/blob/e726e9a64ebe5a889d9015d28ce3e6665394c279/app/src/ui/folder-compare/folder-compare-repack.ts)
- [folder-compare-data.ts](https://github.com/Bitroix1/change_viewer/blob/e726e9a64ebe5a889d9015d28ce3e6665394c279/app/src/ui/folder-compare/folder-compare-data.ts)
- [diff-generator.ts](https://github.com/Bitroix1/change_viewer/blob/e726e9a64ebe5a889d9015d28ce3e6665394c279/app/src/ui/folder-compare/diff-generator.ts)
- [Diff renderer directory](https://github.com/Bitroix1/change_viewer/tree/e726e9a64ebe5a889d9015d28ce3e6665394c279/app/src/ui/diff)

The root `app/src/ui/changes` path does not exist at this pin; the relevant code is under `app/src/ui/folder-compare/`.

### How its workflow works

The application is launched inside the Electron shell. Its `FolderSelector` asks the user to select three local directories:

1. before/source tree;
2. after/source tree;
3. Diffmagic output directory.

The output directory contains `diff_components.json`, `diff_nodes.json`, and optionally `precomputed_diffs.json`. The app reads those paths and source files using Node filesystem APIs.

The UI is a three-region review surface:

- **Left:** resizable component/options pane, grouped by component kind, All and Miscellaneous modes, plus changed-file tree.
- **Center:** unified or side-by-side diff, syntax highlighting, component-filtered display, context expansion and in-diff search.
- **Right:** selected semantic node/component metadata and source location details.

The key differentiator is not merely the diff renderer. It is the mapping between semantic component nodes and concrete diff lines, with navigation in both directions. Miscellaneous explicitly preserves changed lines not claimed by a semantic component.

### Data model and mapping

- `diff_components.json`: semantic component identity, name, kind and changes with `from`/`to` node references.
- `diff_nodes.json`: AST node metadata including file, type, content, Java identity and source positions.
- `precomputed_diffs.json`: precomputed line-level hunks keyed by status/path.
- `lhs/` and `rhs/`: source contents used for syntax highlighting and context.

The original highlight helper parses position strings into line/column ranges, including multi-line spans. It handles before/after sides separately and derives claimed line numbers across components for Miscellaneous. The repack helper hides non-selected rows and repositions visible rows while preserving row heights because the upstream renderer uses ReactVirtualized/CellMeasurer; it explicitly avoids setting hidden row heights to zero because doing so corrupts its measurement cache.

That repacking implementation is tightly coupled to GitHub Desktop's ReactVirtualized DOM structure and CSS classes. It is not safe to copy directly into the current renderer.

### Fixture data

The pinned `diff-files/` directory contains:
- `0-kafka`
- `1-maven-scm`
- `2-flink`

The examples are fixtures, not a Docker runtime. Existing Gitflow install-validation constraints separately say to fetch only the pinned `diff-files/` examples and not initialize/build the upstream `change_viewer` submodule.

## Current app

### Architecture

The current `app/` is a static browser application with no npm runtime dependencies in its app bundle; its documented vendored runtime libraries are highlight.js and a small Lucide icon subset. It is served by `docker/serve.py` as static files and shares report rendering with the GitHub OAuth entry.

Relevant modules inspected:

- `app/viewer.html` / `app/viewer.js`: browser entry and GitHub workflow orchestration.
- `app/viewer-local.mjs`: Docker/local run form, run listing, polling, artifact loading and report mounting.
- `app/viewer-local-client.mjs`: same-origin REST client for config, run submission/status, artifacts and source.
- `app/viewer-report.mjs`: component sidebar, changed-file tree, detail panel, report state, panel behavior, deep-link state and source context.
- `app/viewer-diff-render.mjs`: unified/split diff rendering, syntax highlighting integration, hunk/file collapse, line classification and changed-line rendering.
- `app/viewer-core.mjs`: validated artifact projection and semantic component/line mapping.
- `app/viewer-layout.mjs` and `app/viewer.css`: responsive panels/drawers and report layout.
- `docker/serve.py`: serves static `app/` files and the existing REST/MCP APIs.

### Current capabilities already present

The current app is materially ahead of the initial 2026-12-10 research snapshot. In particular, after PR #28 it has:

- Docker local run form backed by `POST /api/runs`, run status polling and artifact loading;
- shared report layout with left component navigation, center diff and right detail panel;
- component grouping, All and Miscellaneous/unassigned selection;
- changed-file tree and per-file diff navigation;
- unified and side-by-side diff modes, Java syntax highlighting, hunk/file collapse and source context;
- responsive panel/drawer behavior for narrow screens;
- deep-link state for run, component, file, line, view, query and panel selection;
- analysis-health messaging when semantic components are empty despite changed paths/files.

Therefore earlier research statements that Docker had no composer, no lifecycle UX or no file-tree navigation are stale and must not be repeated as current gaps.

### Remaining comparison gaps to verify during implementation

The current renderer classifies changed lines against component locations and can show component-relevant files, but it does not reproduce all upstream interactions. The strongest candidate gaps are:

- exact side-aware, column-range highlighting of semantic AST node spans;
- hiding/dimming unrelated diff rows and compactly repacking selected-component hunks;
- explicit context-expansion controls around filtered hunks;
- robust scroll synchronization and component-to-diff navigation parity;
- a dedicated search experience within the diff, if not already covered by the existing `q`/filter state.

Do not assume every listed gap remains open: re-check the current implementation and tests before each change. The app already supports a query parameter named `q`; determine whether it filters the diff, source, or another surface before proposing duplicate search UI.

## Docker service

The Docker service is not a desktop session. `docker/serve.py` serves static assets under `app/` and routes the existing API. `docker/API.md` documents the run, artifact, source and upload routes, and `docker/README.md` documents operation.

Relevant integration boundaries:

- Local browser runs use `viewer-local-client.mjs` and same-origin `/api/*` requests.
- Run execution remains in the existing serial queue; the viewer only submits/polls/loads.
- The report is loaded from the validated ZIP artifact; the browser must preserve manifest identity and payload checksum validation.
- Source context comes from the current run-scoped source endpoint or the GitHub client, not arbitrary local filesystem paths.
- Uploaded-source runs use the same pipeline/artifact path after upload finalization; report rendering should not distinguish by UI implementation except where metadata/source retrieval requires it.
- The static app and Docker API remain separately testable.

## Should it replace app/?

**No.** The upstream is a full Electron desktop product with incompatible entry/runtime assumptions, filesystem folder selection, and a large Desktop dependency graph. Docker's intended delivery is an HTTP-served browser UI integrated with REST and MCP. Running Electron in the service would require a display/headless browser environment or an additional remote-desktop protocol and would not provide the existing browser/API integration. Replacing `app/` would mean rewriting rather than integrating.

The practical approach is:
1. Keep the current static app and artifact/API contract.
2. Use the upstream folder-compare UI as a behavior reference.
3. Port selected, isolated algorithms only after mapping their input positions to the current normalized projection.
4. Keep the original source pinned and preserve MIT notices if code is copied/adapted.
5. Test against actual schema-v2 artifacts and fixture cases, not only synthetic mock data.

## Relationship to prior UX work

The broader `misc/conversations/ux/diffmagic-ux/` workspace already researched this application and proposed the three-region layout. PR #27 merged that UX research/design; PR #28 subsequently implemented the rich report and local run form. This LIN-13 workspace is a focused reassessment against the current state, not a second UX redesign.
