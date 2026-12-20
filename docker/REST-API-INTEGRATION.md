# Diffmagic REST API integration guide

This guide covers the Docker HTTP service, including repository-based runs and local LHS/RHS source uploads. The canonical route/limit reference is [API.md](API.md); this page is the practical end-to-end recipe.

## 1. Start here

Set the service URL and choose the credential appropriate to the server's auth mode:

```bash
export DIFFMAGIC_URL="http://127.0.0.1:8080"
# For local/operator mode when DIFFMAGIC_API_KEY is configured:
export DIFFMAGIC_TOKEN="replace-with-api-key"
```

Check the service and its advertised auth mode:

```bash
curl -fsS "$DIFFMAGIC_URL/healthz"
curl -fsS "$DIFFMAGIC_URL/api/config"
```

Example responses:

```json
{"status":"ok","queue_active":0,"post_enabled":true}
```

```json
{
  "auth_mode": "operator",
  "auth_required_post": true,
  "auth_required_get": false,
  "operator_key_configured": true,
  "principal_cookie_name": "diffmagic_principal"
}
```

Use `Authorization: Bearer $DIFFMAGIC_TOKEN` for an operator API key. In `multi` mode, an anonymous client can obtain a principal token on its first upload-session creation; preserve the returned `Set-Cookie` header or use the returned `principal_token` as a Bearer token on every later request. Do not use the operator key as a principal cookie. A supplied invalid or expired principal token is rejected rather than silently replaced.

For a browser client, retain the principal cookie and send it with subsequent requests. For a CLI, storing the returned token in a protected local credential store and sending it as Bearer is usually simpler. Never expose either token in logs or URLs.

## 2. Upload two source trees (recommended for local source)

Each side is independently configured as `files` or `archive`. The examples below use `files` mode and upload each regular file as raw bytes.

### Create a session

Request:

```http
POST /api/uploads
Content-Type: application/json

{
  "inputs": {
    "lhs": { "mode": "files" },
    "rhs": { "mode": "files" }
  }
}
```

Curl:

```bash
AUTH=()
if [ -n "${DIFFMAGIC_TOKEN:-}" ]; then
  AUTH=(-H "Authorization: Bearer $DIFFMAGIC_TOKEN")
fi

curl -sS -D /tmp/diffmagic-headers.txt \
  "${AUTH[@]}" -H 'Content-Type: application/json' \
  -d '{"inputs":{"lhs":{"mode":"files"},"rhs":{"mode":"files"}}}' \
  "$DIFFMAGIC_URL/api/uploads"
```

Example `201 Created` response (limits shown are illustrative defaults):

```json
{
  "upload_id": "0123456789abcdef01234567",
  "status": "created",
  "source_id": "upload-0123456789abcdef01234567",
  "run_id": null,
  "created_at": 1797724800.0,
  "expires_at": 1797732000.0,
  "inputs": {
    "lhs": {"mode":"files","state":"pending","files":0,"bytes":0,"tree_sha256":null},
    "rhs": {"mode":"files","state":"pending","files":0,"bytes":0,"tree_sha256":null}
  },
  "limits": {
    "max_request_bytes": 104857600,
    "max_archive_bytes": 52428800,
    "max_extracted_bytes": 209715200,
    "max_files": 1000,
    "max_file_bytes": 20971520,
    "ttl_sec": 7200,
    "max_active_sessions": 3,
    "max_archive_entries": 4000,
    "max_compression_ratio": 200
  }
}
```

The server may additionally return `principal_token` and `principal_expires_at` in `multi` mode when it creates a new anonymous principal. The response also sets the `diffmagic_principal` cookie.

Save the returned ID and, if present, token:

```bash
UPLOAD_ID="0123456789abcdef01234567"
# If using a newly minted multi-mode principal:
# export DIFFMAGIC_TOKEN='<principal_token from response>'
```

### Upload files

For each file, issue a PUT with the relative path in the URL and the file bytes as the request body. URL-encode path segments when constructing URLs; do not send multipart form data.

```bash
curl -fsS "${AUTH[@]}" \
  -X PUT -H 'Content-Type: application/octet-stream' \
  --data-binary @before/src/Example.java \
  "$DIFFMAGIC_URL/api/uploads/$UPLOAD_ID/lhs/files/src/Example.java"

curl -fsS "${AUTH[@]}" \
  -X PUT -H 'Content-Type: application/octet-stream' \
  --data-binary @after/src/Example.java \
  "$DIFFMAGIC_URL/api/uploads/$UPLOAD_ID/rhs/files/src/Example.java"
```

Each PUT requires a known `Content-Length`; curl supplies it for regular files. The server streams the body to bounded temporary storage. Paths must be safe relative POSIX paths. Absolute paths, `.`/`..` components, backslashes, NULs, empty components, drive prefixes, symlinks and non-regular files are not accepted. A path can be uploaded only once per side.

Example `200 OK` response after a file is accepted (the same session-state shape is returned by status):

```json
{
  "upload_id": "0123456789abcdef01234567",
  "status": "uploading",
  "source_id": "upload-0123456789abcdef01234567",
  "run_id": null,
  "created_at": 1797724800.0,
  "expires_at": 1797732000.0,
  "inputs": {
    "lhs": {"mode":"files","state":"complete","files":1,"bytes":842,"tree_sha256":null},
    "rhs": {"mode":"files","state":"complete","files":1,"bytes":901,"tree_sha256":null}
  },
  "limits": {"max_request_bytes":104857600,"max_archive_bytes":52428800,"max_extracted_bytes":209715200,"max_files":1000,"max_file_bytes":20971520,"ttl_sec":7200,"max_active_sessions":3,"max_archive_entries":4000,"max_compression_ratio":200}
}
```

For many files, walk each input tree and PUT every regular file while preserving its relative path. Do not follow symlinks. An alternative is to create the session with `mode: "archive"` for a side and PUT one ZIP file to `/api/uploads/{id}/{side}/archive` with `Content-Type: application/zip`. ZIPs are validated fail-closed; unsafe paths, duplicate/conflicting entries, symlinks, unsupported compression, excessive sizes/entry counts and compression-ratio bombs are rejected. A side accepts either files or one archive, never both.

### Check session state

```bash
curl -fsS "${AUTH[@]}" "$DIFFMAGIC_URL/api/uploads/$UPLOAD_ID"
```

Both sides must have at least one file and be complete before finalization.

### Finalize and enqueue

Request:

```http
POST /api/uploads/{upload_id}/finalize
```

```bash
curl -fsS "${AUTH[@]}" -X POST \
  "$DIFFMAGIC_URL/api/uploads/$UPLOAD_ID/finalize"
```

Example `202 Accepted` response:

```json
{
  "run_id": "0123456789ab",
  "status": "finalized",
  "upload_id": "0123456789abcdef01234567",
  "run": {
    "id": "0123456789ab",
    "status": "queued",
    "source_kind": "upload",
    "created_at": 1797724812.0,
    "source_id": "upload-0123456789abcdef01234567",
    "upload_id": "0123456789abcdef01234567"
  }
}
```

Finalization validates both trees, computes their digests, and enqueues one run on the existing serial worker. Repeating finalize is idempotent: it returns the existing run rather than enqueueing a second one.

## 3. Poll the run and retrieve results

Poll the run resource until `status` is `done` or `failed`:

```bash
RUN_ID="0123456789ab"
curl -fsS "${AUTH[@]}" "$DIFFMAGIC_URL/api/runs/$RUN_ID"
```

Example queued response:

```json
{
  "id": "0123456789ab",
  "status": "queued",
  "source_kind": "upload",
  "created_at": 1797724812.0,
  "source_id": "upload-0123456789abcdef01234567",
  "upload_id": "0123456789abcdef01234567"
}
```

Example completed response (timestamps and artifact name are illustrative):

```json
{
  "id": "0123456789ab",
  "status": "done",
  "source_kind": "upload",
  "created_at": 1797724812.0,
  "started_at": 1797724813.0,
  "finished_at": 1797725060.0,
  "source_id": "upload-0123456789abcdef01234567",
  "upload_id": "0123456789abcdef01234567",
  "artifact_name": "diffmagic-report.zip"
}
```

A failed run includes an `error` field. The service is deliberately serialized: queued work may wait behind another run. Clients should use bounded polling with backoff rather than tight loops.

Useful follow-up endpoints:

- `GET /api/runs/{id}/pipeline` — step timings and bounded log tails.
- `GET /api/runs/{id}/artifact.zip` — download the generated report ZIP.
- `GET /api/runs/{id}/files/{path}?ref=lhs` or `?ref=rhs` — read an uploaded source file from the run's pinned input tree.
- `GET /api/runs/{id}` — authoritative run status.

Example artifact download:

```bash
curl -fsS "${AUTH[@]}" -o "$RUN_ID.zip" \
  "$DIFFMAGIC_URL/api/runs/$RUN_ID/artifact.zip"
```

## 4. Repository-based runs remain separate

For GitHub repository analysis, continue using the JSON-only endpoint. Do not send source files, ZIPs or multipart data to this route.

Request:

```http
POST /api/runs
Content-Type: application/json

{"repo_url":"OWNER/REPO","before":"<before-sha>","after":"<after-sha>"}
```

Example `202 Accepted` response:

```json
{
  "id": "fedcba987654",
  "status": "queued",
  "source_kind": "repository",
  "created_at": 1797724812.0,
  "source_repository": "OWNER/REPO",
  "before": "<full-before-sha>",
  "after": "<full-after-sha>"
}
```

A completed duplicate may return `200 OK` with `cached: true`. Missing commit endpoints can be inferred by the server as documented in [API.md](API.md). In `multi` mode, anonymous analysis is limited to repositories verified as public.

## 5. Errors, limits and client behavior

| HTTP | Meaning / client action |
|---|---|
| `400` | Invalid JSON, mode, path, empty side, or unsafe/invalid ZIP; fix the request. |
| `401` / `403` | Missing/invalid credential, or run creation disabled; authenticate or check server policy. |
| `404` | Unknown ID or resource not owned by the current principal. Do not probe IDs. |
| `409` | Wrong mode, duplicate path, completed/inactive session, or conflicting state; inspect session status. |
| `410` | Upload session expired; create a new session. |
| `411` | PUT omitted `Content-Length`; send a fixed-length body. |
| `413` | Request/file/archive/tree limit exceeded; reduce or split the input within configured limits. |
| `429` | Rate limit or active-session cap; back off and retry where appropriate. |
| `503` | Queue full or temporary allocation failure; retry with backoff. |

Default upload limits: 100 MiB per request body, 50 MiB per ZIP side, 200 MiB extracted per side, 1,000 files per side, 20 MiB per file PUT, 2-hour session TTL, 3 active sessions per owner, 4,000 ZIP entries and compression ratio 200. Operators can tune these with the `DIFFMAGIC_UPLOAD_*` settings; see [API.md](API.md).

Important integration rules:

- Keep `upload_id` and `run_id` as opaque identifiers; they are not credentials.
- Preserve the same principal credential from session creation through upload, finalize, polling and artifact retrieval.
- Use `files` mode for directory walkers and `archive` mode for a single ZIP per side.
- Do not retry a file PUT blindly after an ambiguous network failure: query session state first; paths are single-write.
- Finalize is safe to retry; it is idempotent.
- Treat `/api/runs` as the separate repository workflow. Uploaded-source runs use `/api/uploads`.
- Run visibility and upload ownership are enforced server-side. A `404` may mean the ID exists but belongs to another principal.

## 6. Minimal end-to-end shell client

This compact example uploads two directory trees in files mode, finalizes once, polls to a terminal state and downloads the report. It requires Bash, curl, jq and Python 3. It intentionally rejects symlinks and non-regular files rather than following them.

```bash
#!/usr/bin/env bash
set -euo pipefail

: "${DIFFMAGIC_URL:=http://127.0.0.1:8080}"
: "${LHS_DIR:?set LHS_DIR to the before/source tree}"
: "${RHS_DIR:?set RHS_DIR to the after/source tree}"
AUTH=()
if [[ -n "${DIFFMAGIC_TOKEN:-}" ]]; then
  AUTH=(-H "Authorization: Bearer $DIFFMAGIC_TOKEN")
fi

session=$(curl -fsS "${AUTH[@]}" -H 'Content-Type: application/json' \
  -d '{"inputs":{"lhs":{"mode":"files"},"rhs":{"mode":"files"}}}' \
  "$DIFFMAGIC_URL/api/uploads")
upload_id=$(jq -er '.upload_id' <<<"$session")
# In multi mode, use the token minted by session creation for subsequent requests.
minted_token=$(jq -r '.principal_token // empty' <<<"$session")
if [[ -n "$minted_token" ]]; then
  export DIFFMAGIC_TOKEN="$minted_token"
  AUTH=(-H "Authorization: Bearer $DIFFMAGIC_TOKEN")
fi

upload_tree() {
  local side="$1" root="$2" entry rel encoded_rel
  [[ -d "$root" && ! -L "$root" ]] || {
    echo "Refusing non-directory or symlink root: $root" >&2; return 1;
  }
  # Inspect every descendant: find -type f alone silently skips symlinks and
  # special files, so it cannot enforce the rejection promised by this client.
  while IFS= read -r -d '' entry; do
    if [[ -L "$entry" ]]; then
      echo "Refusing symlink: $entry" >&2; return 1
    elif [[ -d "$entry" ]]; then
      continue
    elif [[ ! -f "$entry" ]]; then
      echo "Refusing non-regular file: $entry" >&2; return 1
    fi

    rel=$(python3 -c 'import os,sys; print(os.path.relpath(sys.argv[1],sys.argv[2]).replace(os.sep,"/"))' "$entry" "$root")
    # Encode each URL path while preserving separators; --globoff prevents
    # curl from interpreting literal brackets/braces in encoded or raw paths.
    encoded_rel=$(python3 -c 'import sys,urllib.parse; print(urllib.parse.quote(sys.argv[1], safe="/"))' "$rel")
    curl --globoff -fsS "${AUTH[@]}" -X PUT \
      -H 'Content-Type: application/octet-stream' --data-binary "@$entry" \
      "$DIFFMAGIC_URL/api/uploads/$upload_id/$side/files/$encoded_rel" >/dev/null
  done < <(find "$root" -mindepth 1 -print0)
}

upload_tree lhs "$LHS_DIR"
upload_tree rhs "$RHS_DIR"

finalized=$(curl -fsS "${AUTH[@]}" -X POST \
  "$DIFFMAGIC_URL/api/uploads/$upload_id/finalize")
run_id=$(jq -er '.run_id' <<<"$finalized")
echo "Run: $run_id"

while :; do
  run=$(curl -fsS "${AUTH[@]}" "$DIFFMAGIC_URL/api/runs/$run_id")
  status=$(jq -er '.status' <<<"$run")
  case "$status" in
    done) break ;;
    failed) jq . <<<"$run" >&2; exit 1 ;;
    queued|resolving|running) sleep 2 ;;
    *) echo "Unexpected run status: $status" >&2; exit 1 ;;
  esac
done

curl -fsS "${AUTH[@]}" -o "$run_id.zip" \
  "$DIFFMAGIC_URL/api/runs/$run_id/artifact.zip"
echo "Saved $run_id.zip"
```

For `multi` mode without a pre-existing principal, the shell example automatically picks up the `principal_token` returned by session creation and uses it for subsequent requests. In a browser, retain the `Set-Cookie` value instead. Protect the token as a credential; the sample keeps it only in the current process environment.

## Related references

- [Full HTTP API and OpenAPI subset](API.md)
- [Operator guide](README.md)
- [LIN-11 implementation evidence](../misc/conversations/docker/diffmagic-file-uploads/EVIDENCE.md)
