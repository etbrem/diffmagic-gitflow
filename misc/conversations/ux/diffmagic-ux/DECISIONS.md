# Decisions

## D-001 — Primary persona is the semantic code reviewer

**Status:** Proposed  
**Context:** Diffmagic groups line diffs into AST-aligned *components* (imports, methods, renames). Raw GitHub line diffs remain available as secondary context.  
**Decision:** Optimize the web app and MCP summaries for humans/agents reviewing *what changed semantically* across a commit range or PR, not for general Git hosting.  
**Alternatives:** Position as research-only demo (rejected — Docker + API already target self-hosted review).  
**Consequences:** Run composer and component navigation are first-class; install-to-repo OAuth flow stays secondary (GitHub mode).

## D-002 — Unify report layout on change_viewer’s three-region pattern

**Status:** Proposed  
**Context:** `change_viewer`’s `FolderCompareView` uses resizable left (components + options), center (diff), right (node detail) with component-filtered highlighting and a **Miscellaneous** mode for unassigned lines. Current `app/viewer-report.mjs` has sidebar + detail but weaker bidirectional diff highlighting.  
**Decision:** Evolve `app/` toward the same information architecture: component list (grouped by kind) → filtered diff → optional node/source panel; preserve **Miscellaneous / unassigned** as a first-class filter.  
**Alternatives:** Minimal list-only viewer (rejected — loses the main insight). Ship Electron change_viewer unchanged (rejected — web/Docker is the distribution target).

## D-003 — Shareable URLs use `run`, `component`, and `file` query params

**Status:** Proposed  
**Decision:** `viewer.html?run=<id>&component=<ref|all|misc>&file=<path>` is the canonical share link for Docker-hosted runs. Hosted mode adds `?run=` after enqueue; no fragment-based routing (static hosting friendly).  
**Consequences:** Report renderer must sync selection to `history.replaceState`.

## D-004 — MCP exposes ergonomic “review” tools above raw files

**Status:** Proposed  
**Context:** Current tools (`start_run`, `get_file`, …) mirror REST and force agents to parse large JSON.  
**Decision:** Add higher-level tools (`summarize_changes`, `list_components`, `explain_component`, `list_novel_markers`) that return concise, bounded text/JSON first, with `viewer_url` links for humans. Keep low-level `get_file` for debugging.  
**Alternatives:** Only document prompts on top of `get_file` (rejected — too much token waste).

## D-006 — highlight.js for Java-first diff rendering

**Status:** Accepted (implementation)  
**Context:** Report view needs offline syntax highlighting without a bundler; Monaco/Shiki/CodeMirror were heavier than necessary.  
**Decision:** Vendor highlight.js 11.10.0 core + Java grammar + github/github-dark themes under `app/vendor/highlight.js/`. Render unified and side-by-side layouts from existing `precomputed_diffs.json` (no diff2html).  
**Alternatives:** Monaco (rejected — size), diff2html (rejected — redundant with JSON hunks).  
**Consequences:** Lazy script load on first report paint; other languages fall back to plaintext until more `languages/*.min.js` files are added.

## D-005 — Proposed `report.json` remains future; browser keeps verified raw projection

**Status:** Proposed (aligns with engineering REPORT_SCHEMA.md)  
**Decision:** UX design assumes the viewer continues to validate manifest + three JSON outputs client-side for near term; MCP summaries are server-computed from the same sources. Revisit when/if `report.json` lands in the artifact.