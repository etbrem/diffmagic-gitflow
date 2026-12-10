# Web application UX (Docker-hosted)

Target: static `app/` served by `diffmagic serve`, using REST `/api/*` and optional API key for `POST /api/runs`. GitHub OAuth mode (`index.html`) remains a sibling surface sharing the report shell.

## Personas

See [RESEARCH.md § Intended usage](RESEARCH.md#intended-usage-inferred). Primary: **semantic code reviewer** on public repos.

## Primary user journeys

### J1 — Analyze a public commit range (hosted Docker)

```text
Land on Home → enter owner/repo or GitHub URL + before/after SHAs (or paste compare URL)
    → Submit (API key in Settings if required)
    → Status page: queued → running (log tail) → done | failed | cached hit
    → Auto-open Report
    → Browse components → drill file diff → share link
```

**Cached:** `POST /api/runs` returns `200` with `"cached": true` — show “Results already available” and skip spinner guilt.

### J2 — Open a colleague’s shared link

```text
Open viewer.html?run=<id>&component=cmp-000003&file=core/.../MirrorMetadataManager.java
    → Load run ZIP → restore selection from query params
```

### J3 — Local volume runs (today’s flow, improved)

```text
CLI: diffmagic run … --out /data/my-run
    → viewer lists runs → Open report
```

Add copy-to-clipboard commands and `?run=my-run` on list cards.

### J4 — GitHub OAuth power user (unchanged entry)

`index.html`: dispatch Actions, install workflow, load artifact — merges into **same Report** layout as J1/J3.

### J5 — Offline ZIP

Drag-drop or file picker for artifact ZIP (no server write) — keeps current `verifyArtifactOffline` path for auditors.

---

## Information architecture

```text
/  or /viewer.html
├── Home (mode: hosted | local detected via /api/config)
│   ├── Analyze (composer)          — POST /api/runs
│   ├── Runs list                 — GET /api/runs
│   ├── Open ZIP                  — client-only
│   └── Settings                  — API base, API key (sessionStorage), theme
├── Run /:id/status               — poll GET /api/runs/:id
└── Run /:id/report               — artifact viewer (query: component, file, view)
```

GitHub mode adds top-level **Run · Install · Load · Setup** nav (existing).

---

## Screen wireframes

### Screen: Home (hosted)

```text
┌─────────────────────────────────────────────────────────────┐
│ Diffmagic          [Local · Docker]     [Settings ⚙]        │
├─────────────────────────────────────────────────────────────┤
│  Analyze a public repository                                │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Repository  [ apache/kafka          ] or paste URL   │   │
│  │ Before SHA  [ 911dc8d2…             ]  [Pick tag ▼] │   │
│  │ After SHA   [ 7ac0725f…             ]               │   │
│  │ [ ] I have permission to queue runs on this server   │   │
│  └─────────────────────────────────────────────────────┘   │
│            [ Analyze changes ]                               │
│  Recent runs (12)                          [Refresh]        │
│  ┌ kafka · 7ac0725f · 8 components · done ── [Open] ─────┐  │
│  └ tmptest · failed · log tail ──────────── [Details] ──┘  │
└─────────────────────────────────────────────────────────────┘
```

**PR URL helper (phase 2):** parse `github.com/o/r/compare/base...head` → fill SHAs via compare API or server-side git (if repo cached).

### Screen: Run status

```text
┌─────────────────────────────────────────────────────────────┐
│ ← Back    Run a3f2…    apache/kafka                           │
│ Status: ● running   Queue: 1 active   Elapsed: 4m12s          │
├─────────────────────────────────────────────────────────────┤
│ [████████████████░░░░░░░░]  (indeterminate until done)      │
│  Log tail (auto-scroll, monospace, last 8 KiB)                │
│  … mvn exec:java …                                          │
├─────────────────────────────────────────────────────────────┤
│ [Cancel] disabled (v1)          [Open report] disabled until │
│                                   done                       │
└─────────────────────────────────────────────────────────────┘
```

States:

| status | UI |
|---|---|
| `queued` | Position in queue; link to `/healthz` queue depth for operators |
| `running` | Spinner + log tail |
| `done` | Success banner + auto-navigate to report (3s) |
| `failed` | Error class + log tail + “Download partial logs” |
| cached | Toast “Using existing run” |

### Screen: Report (target layout)

Align with [D-002](DECISIONS.md#d-002--unify-report-layout-on-change_viewers-three-region-pattern):

```text
┌──────────────────────────────────────────────────────────────────┐
│ apache/kafka   911dc8d2 → 7ac0725f   [Copy link] [GitHub run ↗] │
│ 2 files · 8 components · PASS                    Summary stats   │
├───────────┬──────────────────────────────────────┬───────────────┤
│ Components│  MirrorMetadataManager.java    [◀ ▶] │ Node detail   │
│ ○ All     │  ┌──── unified diff ────────────┐   │ Import removed│
│ ● Renames │  │ 12 │    │ import …          │   │ position 19:0 │
│   ○ cmp-3 │  │ 13 │░░░░│ - LogManager      │◀──│ file: …       │
│ ○ Misc    │  └────────────────────────────┘   │               │
│ Files     │                                      │               │
│ ▼ core/…  │                                      │               │
└───────────┴──────────────────────────────────────┴───────────────┘
```

**Interactions**

- Select component → dim non-matching diff lines (port logic from change_viewer).  
- Select file in tree → center diff switches; preserve component filter.  
- Miscellaneous → only unassigned lines (`classifyDiffLine === 'misc'`).  
- **Analysis health** strip when `components.length === 0`: show `novel_count` from `summary.json` if present else parse `result.txt` preview via API (future `GET /api/runs/{id}/summary`).

### Screen: Settings

- API key (password field, sessionStorage, never logged).  
- `post_enabled`, `auth_required_post` from `/api/config`.  
- Public base URL hint for share links (`DIFFMAGIC_PUBLIC_BASE_URL`).

---

## Shareable URLs

| Param | Values | Effect |
|---|---|---|
| `run` | run id | Load artifact from server |
| `component` | `all`, `misc`, `cmp-NNNNNN` | Sidebar selection |
| `file` | relative path | Selected file in tree |
| `mode` | `hosted`, `github` | Force entry (optional) |

Update URL on selection change without full reload (`history.replaceState`).

---

## API-key vs local mode

| `/api/config.mode` | Analyze button | List runs | Source files |
|---|---|---|---|
| `local`, no key | Enabled if `post_enabled` | Public GET | From git cache |
| `local`, key set | Requires Bearer in Settings | GET may require key | Same |
| GitHub OAuth | Uses Actions, not POST | N/A | GitHub Contents API |

Show a clear **trust banner** on hosted instances: “Runs execute on this server; public repos only.”

---

## Accessibility

- Landmarks: `header`, `nav`, `main`, complementary aside for component list.  
- Component list: `role="listbox"` / `option` pattern or grouped radio with visible focus rings.  
- Log tail: `aria-live="polite"` for status changes.  
- Diff lines: expose line numbers in accessible name; don’t rely on color alone (keep `+`/`-` glyphs).  
- Respect `prefers-reduced-motion` for panel resize (use CSS variables, optional disable animation).

---

## Performance (large outputs)

| Risk | Mitigation |
|---|---|
| Multi-MiB ZIP | Stream download; parse JSON in worker; lazy-load `diff_nodes.json` per selected component |
| 1000+ components | Virtualize sidebar list; collapse groups by default |
| Huge `precomputed_diffs.json` | Render one file at a time; optional “load diff on expand” |
| Polling | Exponential backoff on `get_run`; stop on `done`/`failed` |
| Client memory | Drop raw entries after projection; cap displayed log tail |

---

## Reuse matrix

| Asset | Action |
|---|---|
| `viewer-core.mjs` validation | Keep |
| `viewer-report.mjs` | Extend layout, highlighting, URL sync |
| `viewer-local.mjs` | Add composer + status router |
| `viewer.css` | Add 3-column grid + status page |
| change_viewer highlight modules | Port algorithms, not React components |