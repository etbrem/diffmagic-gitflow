# Diffmagic Docker HTTP API

Served by `docker/serve.py` when the container runs `diffmagic serve`. Base URL example: `http://127.0.0.1:8080`.

Static files under `app/` (`/`, `/viewer.html`, modules, CSS) are served as usual.

**Security (phase 1):** no authentication. Bind to localhost unless the host is trusted. `POST /api/runs` accepts only `https://github.com/OWNER/REPO` (or `OWNER/REPO`); commit SHAs are validated as hex. Runs execute in a single-worker queue (no shell interpolation).

**Future:** a hosted deployment may add MCP tools on top of this REST surface (list runs, fetch artifact, enqueue run). MCP is not implemented in the image yet.

## OpenAPI 3.0 (subset)

```yaml
openapi: 3.0.3
info:
  title: Diffmagic Docker local API
  version: "2"
  description: Local viewer and artifact host for Diffmagic Docker phase 1–2.
servers:
  - url: http://127.0.0.1:8080
paths:
  /api/config:
    get:
      summary: Server mode and capabilities
      responses:
        "200":
          description: Local mode descriptor
          content:
            application/json:
              schema:
                type: object
                required: [mode, schema_version]
                properties:
                  mode:
                    type: string
                    enum: [local]
                  schema_version:
                    type: integer
                  allow_post_runs:
                    type: boolean
  /api/runs:
    get:
      summary: List completed runs and active queued/running jobs
      responses:
        "200":
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/RunSummary"
    post:
      summary: Enqueue a public GitHub diff run (optional)
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [before, after]
              properties:
                repo_url:
                  type: string
                  description: https://github.com/OWNER/REPO or OWNER/REPO
                repository:
                  type: string
                  description: Alias for repo_url
                before:
                  type: string
                  pattern: "^[0-9a-fA-F]{7,40}$"
                after:
                  type: string
                  pattern: "^[0-9a-fA-F]{7,40}$"
      responses:
        "202":
          description: Job accepted
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/RunStatus"
        "400":
          description: Validation error
        "403":
          description: POST disabled (DIFFMAGIC_ALLOW_POST_RUNS=0)
        "409":
          description: Queue busy (single job)
  /api/runs/{id}:
    get:
      summary: Job or completed run status
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      responses:
        "200":
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/RunStatus"
        "404":
          description: Unknown id
  /api/runs/{id}/artifact.zip:
    get:
      summary: Download artifact ZIP for a completed run
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      responses:
        "200":
          content:
            application/zip:
              schema:
                type: string
                format: binary
  /api/runs/{id}/files/{path}:
    get:
      summary: Source file at commit from git cache
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
        - name: path
          in: path
          required: true
          schema:
            type: string
        - name: ref
          in: query
          required: true
          schema:
            type: string
            description: Commit SHA
      responses:
        "200":
          content:
            text/plain:
              schema:
                type: string
components:
  schemas:
    RunSummary:
      type: object
      properties:
        id:
          type: string
        status:
          type: string
          enum: [queued, running, done, failed]
        artifact_name:
          type: string
        source_repository:
          type: string
        identity:
          type: object
    RunStatus:
      allOf:
        - $ref: "#/components/schemas/RunSummary"
        - type: object
          properties:
            before:
              type: string
            after:
              type: string
            created_at:
              type: number
            started_at:
              type: number
            finished_at:
              type: number
            error:
              type: string
            log_tail:
              type: string
              description: Trailing log bytes (queued/running/failed)
```

## Status values

| status | Meaning |
|---|---|
| `queued` | Accepted; waiting for worker |
| `running` | `diffmagic run` in progress |
| `done` | Artifact under `/data/{id}/`; listable and downloadable |
| `failed` | Non-zero exit or timeout; see `error` and `log_tail` |

## Environment

| Name | Effect |
|---|---|
| `DIFFMAGIC_ALLOW_POST_RUNS=0` | `POST /api/runs` → 403; `allow_post_runs: false` in `/api/config` |
| `DIFFMAGIC_RUN_TIMEOUT_SEC` | Worker kill timeout (default 7200) |

## MCP (future)

Planned layering: MCP tools would call the same endpoints (or an authenticated gateway) for agents — e.g. `diffmagic_list_runs`, `diffmagic_get_artifact`, `diffmagic_enqueue_run`. Not shipped in this repository yet.