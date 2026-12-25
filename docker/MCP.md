# Diffmagic MCP server

Thin [Model Context Protocol](https://modelcontextprotocol.io/) layer over the same `ApiService` used by `docker/serve.py` (no duplicated pipeline logic).

## Tools

| Tool | Description |
|---|---|
| `start_run` | `repo_url`, optional `before` / `after` / `commit` → run status (server infers missing SHA; dedupe → `cached`) |
| `get_run` | Status + `log_tail`, plus `created_at` / `started_at` / `finished_at` (UTC ISO), `duration_ms`, `total_ms` and per-step `timings` when the run has `timings.json` |
| `wait_for_run` | Poll until `done`/`failed` or `timeout_sec` |
| `list_runs` | Optional `limit`; each run carries the same timestamps/timings fields |
| `get_results` | Manifest, output summaries, `links` (HTTP + `diffmagic://` URIs) |
| `get_file` | One artifact file: `outputs/*`, `manifest.json`, `input-diff.patch`, `provenance.txt`, `timings.json`, `timings_detail.jsonl` or the run's `log.txt`. Run-level files are read from the run directory when they are not inside the artifact (timings sit next to it). `offset` (byte offset) / `max_bytes` read large files in slices; whole-file reads over the 1 MiB cap return 413 |
| `get_pipeline` | Step timings (`started_ms`/`finished_ms`/`total_ms`, `steps[{name,duration_ms,status}]`), a `timings_detail` summary (`events`, `languages`, `by_name`; `available:false` when absent) and bounded log tails (job log + pipeline `log.txt`); `tail_bytes` clamped to 1 KiB..4 MiB, default 8 KiB |
| `get_briefing` | Semantic briefing for a completed run: counts, size-ranked highlights, coverage, warnings. `max_components`, `include_imports`, `format` (`json`/`text`), `verbose` |
| `list_components` | Paginated change-batch inventory; `component_kind` is `add`, `delete` or `rename`; optional `path` prefix/glob and `query` filters; `format` (`json`/`text`). `include_imports` remains `true` so inventory does not hide import-only batches |
| `get_component` | One batch; compact defaults, `detail` (`summary`/`members`/`full`), `member_offset`/`member_limit`, `include_nodes`, `include_evidence`, `verbose`, `format` (`json`/`text`) |
| `list_files` | Paginated changed-file inventory with status and changed/covered/unassigned line counts |
| `get_coverage` | Coverage aggregates plus bounded Add/Delete excerpts; defaults to unassigned lines only, with unknown line numbers kept explicit |
| `get_source` | Numbered source lines for a path at the run's pinned revision: `path`, `start_line`, `end_line`, `side` (`before`/`after`) |
| `delete_run(run_id)` | Delete one finished run (artifacts, job record, dedupe entry) → `{"deleted", "freed_bytes"}`; `400` for an invalid id, `401` for missing/invalid write credentials, `404` for an unknown or inaccessible id, `409` while queued/resolving/running |

### Semantic tools (agent path)

After `wait_for_run`, call `get_briefing` first (`format="text"` for a compact plain-text version,
roughly a third of the JSON bytes). It returns, from the artifacts the pipeline already wrote:

- **batches** — one `diff_components.json` record per batch (`add` / `delete` / `rename`; there is
  no `modify` category), with its producer-generated label and participating paths;
- **highlights** — a bounded, size-ranked selection (`change_count`, then `node_count`, then ref);
  import-only batches are excluded by default and still counted in `counts.import_batches`.
  The order is a size ordering, not an importance score;
- **locations** — every change endpoint with `side` (`before` = `Removal`, `after` = `Addition`),
  `path_index` into the payload's `files` table (the repo-relative path is sent once per payload,
  `null` when unresolved), the producer basename, node type, content and a structured `range`
  (1-based line, 0-based column, exclusive end column);
- **relations** — each member is a retained causality edge with a `relation_family` token taken
  verbatim from the producer edge label (`NameRes`, `ArgToParam`, `TypeToDecl`, …); direction is
  not uniformly use→definition, so no declaration/reference role is claimed;
- **causality** — `reachable_by` per node, computed separately per side. A single
  `likely_source` is reported only when exactly one side is scored and its maximum is unique;
  otherwise `likely_source` is `null` and the tied nodes are listed. Scores are reachability
  counts, not impact, and are not comparable across sides or components;
- **coverage** — changed textual lines from `precomputed_diffs.json`, covered vs unassigned by
  line overlap with semantic spans, plus files without any component. Unbatched changes are a
  coverage fact, never an empty component list.

`get_source` closes the "what does the code say" gap: the artifacts carry positions only, so the
tool reads `<DIFFMAGIC_REPO_CACHE>/<owner>/<repo>` at the run's pinned SHA through the same
`read_source` path the viewer's file view uses. When the cache cannot answer (no checkout, or the
pinned revision is not in it) exactly one file is fetched from GitHub at that revision — never the
whole repository; `source_origin` is `"cache"` or `"github"`. A token in `GITHUB_TOKEN`/`GH_TOKEN`
is used when present (private repositories, higher rate limit); public repositories need none.
Set `DIFFMAGIC_GITHUB_FETCH=0` to disable the fallback. Up to 400 lines per call; 404 means neither
the cache nor GitHub had the file (an explicit gap, never a guess).

Errors are structured `{"error", "code"}` **and** carry MCP `isError: true`, so a client sees the
same failure shape as a validation error.

Deterministic projection: `docker/semantic_report.py` (stdlib only, one shared implementation used
by the service; it does not alter the pipeline or the source-free Pages report). Nothing is
inferred beyond persisted data: no cross-component graph, no old/new symbol pairing, no impact
claims. Refs (`cmp-000001`) are report-local and derived from artifact order. Schema `0.2.0`
(deduped `files` table, `import_only`, ranked highlights).

### Compact component details and coverage navigation

**get_component** defaults to `detail="members"` and returns at most 50 members per call (up to 250 per page). It omits repeated location fields (`file`, `raw_position`, `position_parsed`), member edge evidence, explanatory boilerplate, and `nodes.items`; `path_index` still resolves through the top-level `files` table and parsed ranges remain available. Use `member_offset` with `member_limit` to page through all members. `detail="summary"` omits members; `detail="full"` restores verbose locations, edge evidence and node items. `include_nodes=true`, `include_evidence=true`, and `verbose=true` opt into those fields independently. `format="text"` returns a compact textual rendering. No semantic facts are inferred or removed from the underlying projection.

**get_briefing** removes repeated `ranking`, `terminology`, and coverage `method` prose from default JSON; `verbose=true` restores them. `format="text"` remains the most compact overview.

**list_components** keeps `include_imports=true` by default: it is an inventory, so import-only batches remain discoverable. Its optional `path` filter accepts a path prefix or glob; `query` searches the component label and member endpoint content. Both filters apply before pagination and totals.

**list_files** exposes the existing per-file coverage table with pagination. **get_coverage** returns global coverage aggregates and a bounded page of changed-line excerpts. By default it returns only Add/Delete lines outside semantic spans; `only_unassigned=false` includes covered lines and lines with unknown line numbers. Unknown line numbers are never silently counted as unassigned. Use `path` to restrict excerpts by prefix or glob and `offset`/`limit` to page.
## Resources

| URI | Content |
|---|---|
| `diffmagic://runs/{id}/manifest` | `manifest.json` text |
| `diffmagic://runs/{id}/artifact.zip` | Base64-encoded ZIP |

## Transports

### Stdio (`diffmagic mcp`)

```bash
docker run -i --rm --network=host \
  -v "$PWD/data:/data" -v "$PWD/cache:/cache/repos" \
  -e DIFFMAGIC_API_KEY="${DIFFMAGIC_API_KEY}" \
  diffmagic:local mcp --data /data
```

Stdio skips HTTP Bearer checks (local trust boundary). Set `DIFFMAGIC_ALLOW_POST_RUNS=0` for read-only tools only.

### Streamable HTTP (with `diffmagic serve`)

When `DIFFMAGIC_MCP_HTTP` is not `0` (default **on**), `serve` starts an internal MCP listener on `127.0.0.1:(serve_port+1)` and **proxies** `http://<host>:<serve_port>/mcp`.

Requires `Authorization: Bearer <DIFFMAGIC_API_KEY>` when the key is set (same as REST).

Env:

| Variable | Default | Meaning |
|---|---|---|
| `DIFFMAGIC_MCP_HTTP` | `1` | Enable `/mcp` proxy on serve |
| `DIFFMAGIC_MCP_PORT` | `<serve_port+1>` | Internal MCP HTTP port |
| `DIFFMAGIC_MCP_MAX_OUTPUT_BYTES` | `1048576` | `get_file` slice cap (also the largest allowed `max_bytes`) |
| `DIFFMAGIC_PUBLIC_BASE_URL` | derived | `get_results` `http_*` links |

## Cursor (`mcp.json`)

Ready-to-adapt stdio and streamable HTTP examples are in [`mcp.json.example`](../mcp.json.example). Replace its example local paths and key placeholders before use.

**Stdio:**

```json
{
  "mcpServers": {
    "diffmagic": {
      "command": "docker",
      "args": [
        "run", "-i", "--rm", "--network=host",
        "-v", "/absolute/path/data:/data",
        "-v", "/absolute/path/cache:/cache/repos",
        "diffmagic:local",
        "mcp", "--data", "/data"
      ],
      "env": {
        "DIFFMAGIC_API_KEY": "your-secret"
      }
    }
  }
}
```

**HTTP (serve + API key):**

```json
{
  "mcpServers": {
    "diffmagic": {
      "url": "http://127.0.0.1:8080/mcp",
      "headers": {
        "Authorization": "Bearer your-secret"
      }
    }
  }
}
```

## Claude Desktop

Same shapes under `mcpServers` in `claude_desktop_config.json` (stdio or `url` + headers per client docs).

## SDK

Image installs **`mcp==1.30.0`** (Python official MCP SDK). Server entry: `docker/mcp_server.py`.
