# Research: change_viewer, Diffmagic usage, outputs

Investigation date: 2026-12-10. Repos inspected at shallow clone HEAD unless noted.

## Intended usage (inferred)

### Who

| Persona | Goal |
|---|---|
| **Semantic code reviewer** | Understand a PR or commit range in Java (primary today) by *grouped semantic changes* instead of scanning full textual diffs. |
| **Researcher / tool author** | Evaluate how AST-aligned differencing (custom Difftastic + JDT + `novel_components.py`) behaves on real projects (Kafka, Maven, Flink fixtures in `change_viewer`). |
| **Coding agent** | Answer “what did this change do?” with structured summaries and drill-down to components or files. |

### Workflow

```text
Select before/after revisions (folders, clones, or GitHub SHAs)
        │
        ▼
Materialize lhs/ rhs file trees for changed paths only
        │
        ▼
Java Main (JDT syntax trees) → Difftastic (structural diff) → result.txt
        │
        ▼
novel_components.py → diff_components.json + diff_nodes.json
precompute_diffs.py   → precomputed_diffs.json (line diffs for UI)
        │
        ▼
Viewer: pick a semantic component → see highlighted hunks + source context
        optional: "Miscellaneous" for lines not tied to a component
```

This is **not** a replacement for `git diff`; it is an **annotation layer** on top of precomputed textual diffs, driven by pipeline analysis. The Kafka fixture illustrates the value: method renames and import removals appear as named components while other literal edits may remain in the miscellaneous bucket ([engineering VIEWER_IMPLEMENTATION.md](../../engineering/diffmagic-gitflow/VIEWER_IMPLEMENTATION.md)).

### Distribution story

- **change_viewer:** Electron fork of GitHub Desktop; local folder picker (`before`, `after`, `diffmagic` output folder). Title bar branded “Diffmagic”. No cloud run queue.
- **diffmagic-gitflow:** GitHub Actions artifact + optional OAuth viewer; **Docker** adds `run`, `serve`, REST `/api/runs`, MCP ([docker/README.md](../../../../docker/README.md)).
- **Bitroix1.github.io:** Personal site at clone time; **no** Diffmagic documentation found (not a product landing page).

---

## change_viewer: how it works

### Entry

- `app/static/index.html` → Electron shell → `FolderCompareView`.
- **Folder selector** (`folder-selector.tsx`): user picks three directories — `beforeFolder`, `afterFolder`, `diffmagicFolder` (contains `diff_components.json`, `diff_nodes.json`, optional `precomputed_diffs.json`).

### Data consumed

| File | Role |
|---|---|
| `diff_components.json` | List of semantic components: `component_id`, `component_name` (human sentence with symbols), `component_kind` (`add` / `delete` / `rename`), `changes[]` with `from`/`to` nodes, `kind` (`Addition`/`Removal`). |
| `diff_nodes.json` | Parallel structure for AST nodes tied to components (container spans for highlighting). |
| `precomputed_diffs.json` | Map `status+path` → `{ hunks: [...] }` compatible with GitHub Desktop diff renderer. |
| `lhs/` + `rhs/` trees | Full file content for syntax highlighting and context. |

Fixture examples: `change_viewer/diff-files/0-kafka` (8 components: 6 renames, 2 deletions), `1-maven-scm`, `2-flink`.

### Layout and interactions

**Three-axis UI** (`folder-compare-view.tsx`, ~4k lines):

1. **Left panel (resizable)**  
   - Top: options (font size, collapse by kind/folder).  
   - **Component radio list** grouped by `component_kind`, with styled `component_name` (identifiers highlighted).  
   - **“All changes”** and **“Miscellaneous”** modes.  
   - File tree of changed paths.

2. **Center**  
   - Side-by-side or unified diff per selected file (`Diff` component).  
   - When a component is selected, **non-component lines are dimmed/filtered**; hunks get expand handles and scroll sync (`folder-compare-highlight.ts`, `folder-compare-repack.ts`).  
   - Search within diff.

3. **Right panel (component mode)**  
   - Node metadata: `javaId`, `type`, `content`, `position`, `file`.  
   - Jump from component to diff lines.

### Strengths

- Mature diff UX inherited from GitHub Desktop (highlighting, scroll sync, keyboard).  
- **Component ↔ line bidirectional linking** is the core differentiator.  
- **Miscellaneous** mode surfaces analysis gaps honestly (e.g. literal edits not in any component).  
- Precomputed diffs avoid recomputing Myers diff in the UI.

### Weaknesses

- Electron-only; folder paths are opaque to sharing.  
- No built-in “clone repo + run pipeline” — user must produce `diffmagicFolder` externally.  
- Java-centric assumptions in node metadata (`java_id`).  
- Large monolithic component; hard to embed in static web without major extraction.

---

## Upstream Diffmagic pipeline (Bitroix1/diffmagic)

### Stages

1. **`diffmagicmaven` / `Main.java`** — Walk `difftastic/Files/lhs` and `rhs`, emit `lhs.json`, `rhs.json`, invoke `diffmagic.sh` (Difftastic fork) → `result.txt`, `log.txt`.  
2. **`novel_components.py`** — Parse `result.txt` for `Novel` / `Unchanged` node IDs; cluster graph edges into components; write `diff_components.json` and `diff_nodes.json`.  
3. **`precompute_diffs.py`** — Unified hunks for every file in `lhs/` vs `rhs/` → `precomputed_diffs.json`.

### Seven artifact outputs (under `outputs/`)

| Output | Answers the question |
|---|---|
| **lhs.json** / **rhs.json** | What JDT syntax trees did we see on each side? (Debug / reproducibility.) |
| **result.txt** | What did Difftastic match, mark Novel, or leave Unchanged? (Ground truth for clustering.) |
| **log.txt** | Tool stderr / diagnostics. |
| **diff_components.json** | **What are the semantic change groups** reviewers should read first? |
| **diff_nodes.json** | Which AST nodes belong to each component? (Highlighting / detail panel.) |
| **precomputed_diffs.json** | **What is the line-level diff** per file for the UI? |

Plus packaged **`input-diff.patch`** (trusted changed-file input) and **`manifest.json`** (schema v2 identity, SHAs, checksums).

### Novel markers and empty components

When clustering cannot form components, `diff_components.json` may be `[]` while `result.txt` still lists `Novel` lines — **analysis failure or gap**, not “no files changed” ([REPORT_SCHEMA.md](../../engineering/diffmagic-gitflow/REPORT_SCHEMA.md)). The viewer must distinguish **empty input diff**, **empty analysis**, and **success**.

---

## Current diffmagic-gitflow `app/`

| Mode | Entry | Capabilities |
|---|---|---|
| **GitHub OAuth** | `index.html` → `viewer.js` | Run dispatch, install workflow, load artifact from Actions; same report renderer. |
| **Local / Docker** | `viewer.html` → `viewer-local.mjs` | Lists `/api/runs`, loads ZIP, `?run=` deep link; **no UI to POST new runs** yet. |

Report renderer (`viewer-report.mjs`):

- Sidebar: components grouped by kind, All, Miscellaneous.  
- Detail: component title, node list, async **source context** via `/api/runs/{id}/files/{path}?ref=sha` or GitHub API.  
- Full textual diff; line classification via `classifyDiffLine` in `viewer-core.mjs`.  
- Missing vs change_viewer: file tree, resizable panels, strong per-component line dimming, right-rail node inspector, in-diff search.

Docker `serve` (origin `main`): queue, dedupe cache, rate limits, MCP proxy ([API.md](../../../../docker/API.md), [MCP.md](../../../../docker/MCP.md)).

---

## Gaps vs current `app/`

1. **No hosted “analyze this repo” composer** wired to `POST /api/runs` (API exists; UI does not).  
2. **Run lifecycle UX** (`queued` / `running` / `failed` / cached) not surfaced in the viewer.  
3. **Component deep linking** only partially (`?run=` only).  
4. **Novel markers** and `result.txt` not exposed in UI (important for “why is components empty?”).  
5. **Diff highlighting** less advanced than change_viewer; no file-tree navigation for multi-file PRs.  
6. **MCP** is ops-oriented (`get_file`) not review-oriented (`summarize_changes`).  
7. **Bitroix1.github.io** does not document user journeys — all onboarding must be product-led.

---

## What to reuse vs rewrite

| From change_viewer | Recommendation |
|---|---|
| Component list + All + Misc pattern | **Reuse concept** in web CSS/JS (already partial). |
| Highlight / repack / scroll-sync | **Port selectively** to `viewer-report.mjs` or a small module; avoid importing Electron deps. |
| Folder selector | **Replace** with run composer + artifact ZIP load. |
| `precomputed_diffs.json` consumption | **Already shared** via `viewer-core.mjs` — keep format. |

| From current `app/` | Keep |
|---|---|
| Manifest validation + checksum pipeline | Security baseline |
| GitHub OAuth modes | Parallel product surface |
| Local server client | Extend for run polling |