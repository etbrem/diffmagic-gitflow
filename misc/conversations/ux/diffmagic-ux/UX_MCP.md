# MCP UX (agents)

Current implementation: [docker/MCP.md](../../../../docker/MCP.md), `docker/mcp_server.py`, shared `ApiService`.

## Agent goals

1. **Triage** a PR/commit range quickly (“what changed semantically?”).  
2. **Explain** a specific component or file for review commentary.  
3. **Detect analysis gaps** (novel markers, empty components with non-empty diff).  
4. **Hand off to humans** via stable viewer URLs.

Agents should not need to load full `lhs.json`/`rhs.json` unless debugging the pipeline.

---

## Current tools (baseline)

| Tool | Good for | Friction |
|---|---|---|
| `start_run` | Kicking analysis | Agent must know SHAs |
| `wait_for_run` | Long jobs | OK |
| `get_results` | Manifest + byte counts + links | No semantic summary |
| `get_file` | Full JSON | Easily blows context window |
| `list_runs` | Discovery | OK |

Resources `diffmagic://runs/{id}/manifest` and `artifact.zip` (base64) are heavy for routine use.

---

## Proposed tool set

### Keep (minor tweaks)

| Tool | Tweak |
|---|---|
| `start_run` | Accept optional `label` string stored in job metadata for agent thread correlation |
| `wait_for_run` | Return `viewer_url` and `summary_preview` on success |
| `get_file` | Add `max_lines` / `json_path` slice (JSONPointer) to fetch e.g. `diff_components[0]` only |

### Add — review ergonomics

#### `analyze_repository` (or extend `start_run`)

```json
{
  "repo_url": "apache/kafka",
  "before": "911dc8d2663813a59d2b47364d1807c709bedf4b",
  "after": "7ac0725f2d8bda9bba7a6f2656c902860f568bf5",
  "wait": true,
  "timeout_sec": 7200
}
```

Returns:

```json
{
  "run_id": "…",
  "status": "done",
  "cached": false,
  "viewer_url": "http://host:8080/viewer.html?run=…",
  "summary": { "changed_paths": 2, "component_count": 8, "kinds": { "rename": 6, "delete": 2 }, "pipeline_status": "pass", "novel_markers": 0 }
}
```

#### `summarize_changes`

```json
{ "run_id": "…", "max_components": 15, "include_files": true }
```

Returns concise markdown-friendly text:

```text
# apache/kafka 911dc8d2 → 7ac0725f
8 semantic components across 2 files.
Renames (6): method partitionFor→partitionIndexForKey in MirrorCoordinator; …
Deletions (2): imports removed in MirrorMetadataManager; …
Unassigned: 12 diff lines not covered by components (viewer: …&component=misc).
```

Implementation: server reads `diff_components.json` + trusted manifest stats; never returns raw `content` fields if redaction mode enabled later.

#### `list_components`

```json
{ "run_id": "…", "kind": "rename", "offset": 0, "limit": 20 }
```

Returns:

```json
{
  "total": 6,
  "items": [
    { "ref": "cmp-000003", "kind": "rename", "name": "Method renamed from partitionFor to …", "files": ["core/.../MirrorCoordinator.java"], "change_count": 2 }
  ]
}
```

Pagination required for Kafka-scale repos.

#### `explain_component`

```json
{ "run_id": "…", "ref": "cmp-000003" }
```

Returns component record + related `diff_nodes` slice + **relevant hunk excerpts** from `precomputed_diffs.json` (line ranges only, max 80 lines).

#### `list_novel_markers`

```json
{ "run_id": "…", "limit": 50 }
```

Parses `outputs/result.txt` for `Novel` IDs; returns count + optional ID list (not full syntax tree).

### Prompts (MCP prompts capability)

| Prompt | Purpose |
|---|---|
| `review_pr_semantically` | System instructions: call `analyze_repository` → `summarize_changes` → offer drill-down |
| `explain_why_empty_components` | Checks novel markers + changed_paths |

---

## Output shaping rules

1. **Summary first** — every successful tool returns a `summary` string ≤ 2 KiB.  
2. **Pagination** — default `limit=20` on lists; `next_offset` token.  
3. **Links** — always include `viewer_url` when HTTP base known (`DIFFMAGIC_PUBLIC_BASE_URL`).  
4. **Errors** — structured `{ "error", "code", "hint" }`; map `409` queue busy → “retry with wait_for_run”.  
5. **No base64 ZIP** in tool results by default — use `links.artifact_zip` HTTP URL instead.

---

## Long-running runs

```text
start_run → get_run (queued)
         → wait_for_run (timeout_sec)
              ├ done → summarize_changes
              ├ failed → return log_tail + hint
              └ timeout → return { status, retry_hint: "call wait_for_run again with same run_id" }
```

Document single-worker queue (409 if another job active).

---

## Example agent conversation

**User:** What semantically changed between these two Kafka commits?

**Agent:** `analyze_repository` → cached hit, `summarize_changes` → reads 8 components, reports renames/deletions.

**User:** Why wasn’t the version string change a component?

**Agent:** `explain_component` not applicable → `summarize_changes` notes unassigned lines → `list_novel_markers` → suggests opening `component=misc` in viewer.

**User:** Post a review comment.

**Agent:** Uses summary text + `viewer_url` link; does not paste full JSON.

---

## Comparison with current MCP

| Need | Today | Proposed |
|---|---|---|
| Quick overview | `get_results` byte counts | `summarize_changes` |
| Component list | `get_file` entire JSON | `list_components` paginated |
| Drill-down | Manual parse | `explain_component` |
| Analysis failure | Agent reads `result.txt` | `list_novel_markers` |
| Human link | `links.http_viewer` (if set) | Always on success objects |

---

## Security / hosted notes

- Stdio MCP trusts local Docker; HTTP MCP requires Bearer when key set — document in server instructions string.  
- `summarize_changes` exposes `component_name` sentences (source-derived) — acceptable for private review servers; add `redact_symbols` flag later for public demos ([REPORT_SCHEMA.md](../../engineering/diffmagic-gitflow/REPORT_SCHEMA.md) explores stricter projection).