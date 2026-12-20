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
