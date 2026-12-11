# Diffmagic MCP server

Thin [Model Context Protocol](https://modelcontextprotocol.io/) layer over the same `ApiService` used by `docker/serve.py` (no duplicated pipeline logic).

## Tools

| Tool | Description |
|---|---|
| `start_run` | `repo_url`, optional `before` / `after` / `commit` → run status (server infers missing SHA; dedupe → `cached`) |
| `get_run` | Status + `log_tail` |
| `wait_for_run` | Poll until `done`/`failed` or `timeout_sec` |
| `list_runs` | Optional `limit` |
| `get_results` | Manifest, output summaries, `links` (HTTP + `diffmagic://` URIs) |
| `get_file` | One `outputs/*` or `manifest.json` (size cap) |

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
| `DIFFMAGIC_MCP_MAX_OUTPUT_BYTES` | `1048576` | `get_file` cap |
| `DIFFMAGIC_PUBLIC_BASE_URL` | derived | `get_results` `http_*` links |

## Cursor (`mcp.json`)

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