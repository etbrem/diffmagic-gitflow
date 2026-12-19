# LIN-11 source-upload contract

**Status:** Architecture approved by user on 2026-12-19. The endpoint details and numeric limits below are proposed implementation contract, to be finalized against the CLI/source audit before coding.

## 1. Product behavior

A user provides two source trees:
- **LHS:** original/before source.
- **RHS:** modified/after source.

Each side accepts a ZIP archive or individual source files with relative paths. The service validates both sides, creates an isolated run, invokes the existing Diffmagic analysis, and exposes the normal run status, report and artifacts.

A generated report ZIP is a different product input. Existing client-side report ZIP loading remains unchanged and must not be represented as satisfying this feature.

## 2. Proposed API lifecycle

Use a staged lifecycle to keep binary transfer separate from the existing small JSON repository-run endpoint.

| Method and route | Purpose |
|---|---|
| `POST /api/uploads` | Create an upload session; return opaque upload ID, limits and expiry |
| `PUT /api/uploads/{upload_id}/{side}/archive` | Stream one ZIP for `lhs` or `rhs` |
| `PUT /api/uploads/{upload_id}/{side}/files/{relative_path}` | Stream one individual file, preserving relative path |
| `POST /api/uploads/{upload_id}/finalize` | Validate completeness and both source trees; create/enqueue a run |
| `GET /api/uploads/{upload_id}` | Return state, counts, byte totals, expiry and resulting run ID when available |

The existing `POST /api/runs` repository contract remains backward-compatible. Do not overload its JSON payload with base64 archives.

### Session creation

Proposed request:
```json
{
  "inputs": {
    "lhs": {"mode": "archive"},
    "rhs": {"mode": "files"}
  }
}
```

Modes are `archive` or `files` per side. A side in archive mode accepts exactly one archive; a side in files mode accepts one or more files. A mixed archive-plus-file overlay on the same side is not part of the initial contract unless a later decision explicitly adds deterministic merge semantics.

Proposed response:
```json
{
  "upload_id": "<opaque-random-id>",
  "status": "created",
  "limits": {},
  "expires_at": "<UTC timestamp>"
}
```

Upload IDs are identifiers, not authorization credentials. Every operation must verify the existing request principal owns the upload session. Do not disclose whether another principal's upload ID exists.

### Upload responses

Successful transfer returns accepted byte count, side, mode and upload state. The server streams to a server-generated staging path; client filenames are metadata only and must never select an arbitrary destination path.

For individual files, relative paths are URL-decoded once, validated as safe relative POSIX paths, and checked for collisions before creation. Preserve directory structure.

### Finalization

Finalization is idempotent for a successfully finalized session: repeated calls return the same run ID rather than enqueueing duplicate work. It must:
1. Verify ownership, session expiry and both sides' required content.
2. Verify upload completion and enforce aggregate limits.
3. Verify archives are fully valid and safely extracted.
4. Reject empty source trees unless explicitly permitted by product requirements.
5. Write immutable source metadata/provenance.
6. Create a run descriptor with source kind `upload` and references to the finalized LHS/RHS trees.
7. Enqueue only after all validation and run workspace preparation succeeds.
8. Return the normal run identifier and status contract.

Failed finalization must not enqueue a job or expose partially prepared inputs.

## 3. Storage and lifecycle

Proposed storage layout (names may be adapted to existing `data_root` conventions after source audit):

```text
/data/
  .uploads/
    <upload-id>/
      metadata.json
      incoming/
      extracted/
  <run-id>/
    inputs/
      lhs/
      rhs/
    ...normal run metadata, logs and artifacts...
```

- Generate IDs server-side using cryptographically secure randomness.
- Restrict directory permissions; never derive paths from untrusted IDs without strict validation.
- Keep incoming archives separate from extracted files.
- Finalized run inputs are immutable for the lifetime of the run.
- Prefer atomic directory promotion/rename on the same filesystem after validation.
- Ensure no symlink can redirect a write outside the intended root.
- Upload staging and run retention/cleanup are distinct; retention must not delete active or queued run inputs.
- Expired, abandoned, failed and completed upload staging has an explicit cleanup policy.
- On restart, sessions must either recover to a safe resumable state or be marked expired/failed and cleaned; never silently treat partial bytes as complete.

The existing per-run directory is the natural isolation boundary. Do not share mutable LHS/RHS working trees between sessions or runs.

## 4. Initial configurable limits

These are initial design values, not verified current service limits:

| Setting | Proposed default |
|---|---:|
| Maximum request body | 100 MiB |
| Compressed archive per side | 50 MiB |
| Extracted bytes per side | 200 MiB |
| Files per side | 1,000 |
| Individual file | 20 MiB |
| Relative path length | 1,024 bytes |
| Upload session TTL | 2 hours |
| Concurrent active upload sessions per principal | 3 |

Enforce limits while streaming and while extracting, not only from declared Content-Length or ZIP metadata. Return clear 413 responses for size limits and 400/422 for malformed or invalid content. Make limits configurable via validated server configuration. Do not silently raise limits to work around test cases.

## 5. ZIP validation and safe extraction

Implement a dedicated server-side extraction module. Browser validation is supplementary only.

Reject:
- Absolute paths, drive-prefixed paths, UNC paths, `..`, `.`, empty path components, NUL bytes and backslash path separators.
- Malformed/truncated archives and unsupported compression methods.
- Encrypted entries in the initial implementation.
- Symlinks, devices, sockets and other non-regular entries.
- Duplicate normalized paths and case-fold collisions.
- File/directory prefix conflicts (e.g. file `a` and entry `a/b`).
- Excessive entry counts, compressed size, actual extracted bytes, individual file size, path depth or path length.
- Suspicious compression ratios when they exceed a configured defensive threshold.

Count actual decompressed bytes while copying. Do not trust ZIP central-directory uncompressed sizes as the only enforcement mechanism. Do not use unrestricted `extractall`. Create files with exclusive creation semantics under a fresh root; do not follow symlinks. On any error, remove the incomplete extraction root and mark the side/session invalid.

For individual uploads, apply the same path, file-type, size, collision and destination containment rules.

## 6. Run descriptor and pipeline integration

The current repository path is GitHub-centric. Do not represent uploaded inputs as a fake repository, branch or commit.

Introduce an explicit source descriptor, conceptually:
- `kind: repository` with existing repository/revision fields.
- `kind: upload` with upload provenance and finalized per-run LHS/RHS paths.

The upload worker path must bypass GitHub admission, SHA resolution, GitHub materialization and repository deduplication. It must use the same serialized worker lifecycle, timeout, logs, status, retention and artifact discovery as repository runs.

The existing analysis contract expects a `FILES_DIR` containing `lhs/` and `rhs/`; the shared `scripts/diffmagic-pipeline.sh` runs the Java analysis and existing artifact staging. The exact CLI integration seam is **OPEN pending inspection of the complete `diffmagic run` implementation**. Do not assume invoking the shell script directly reproduces the CLI's full provenance, output or failure contract. Prefer a narrow explicit upload-mode adapter in the existing run lifecycle.

Keep normal manifest/report/artifact shape. Record upload provenance (source kind, upload/run ID, filenames, sizes and cryptographic content hashes) without exposing private filesystem paths or raw source contents in public metadata.

## 7. Queue and filesystem isolation

- One worker; serial execution.
- No concurrent pipeline processes and no new queue workers.
- Every run owns its finalized LHS/RHS trees and all mutable outputs.
- Two overlapping upload sessions cannot share paths or overwrite each other's files.
- Queue records identify source kind and run ID; do not store raw file content or bearer credentials.
- Upload validation and finalization can overlap; execution remains serial.
- A queued upload run retains its finalized input until completion/failure and retention eligibility.
- Failure and restart recovery must not promote partial uploads into runnable jobs.

## 8. UI contract

Extend the existing hosted run composer with two explicit source panels:
- LHS — original source.
- RHS — modified source.

Each side offers ZIP selection or multi-file selection with relative paths preserved. Show selected filename/file count, byte totals, validation errors, upload progress and finalization/queue status. Permit submission only when both sides are valid and complete.

On successful finalization, navigate to the normal run status and then the existing report/artifact view. Keep GitHub repository mode intact.

Keep the existing **Open report ZIP** / offline report-loading affordance distinct and visibly named. It loads already-generated output and does not submit source inputs.

## 9. Compatibility and authorization

- Reuse the existing request principal and run ownership policy where applicable.
- Upload session operations must enforce owner checks on every request.
- Do not add a new authentication system or change existing public/private repository policy.
- Existing `POST /api/runs`, repository materialization, run discovery, report APIs, MCP behavior and report ZIP viewer must continue working.
- Do not broaden public access or introduce a public file-serving endpoint for staged inputs.
- Avoid leaking uploaded source filenames/content in unauthenticated global listings.

## 10. Acceptance criteria

1. Upload LHS/RHS ZIPs, finalize, execute the real Diffmagic pipeline and retrieve the normal report/artifacts.
2. Upload individual files with nested relative paths and produce the same normal output.
3. Reject missing sides, empty sides (unless requirements explicitly allow), malformed/truncated/encrypted archives and unsupported entries.
4. Reject traversal, absolute paths, symlinks, duplicate/case-colliding paths, prefix conflicts and ZIP bombs.
5. Enforce request, compressed, extracted, per-file, entry-count and path limits during processing.
6. Interrupted/abandoned sessions cannot be finalized as complete; cleanup is bounded and safe.
7. Two overlapping upload sessions and runs remain filesystem-isolated, including duplicate filenames across LHS and RHS.
8. Finalize retries do not create duplicate runs.
9. Queue execution remains serial under simultaneous upload/finalize requests.
10. Existing GitHub repository run and report ZIP loading regression suites pass.
11. All upload status/finalize operations enforce principal ownership.
12. Normal artifact discovery, manifest and report viewer work without a separate upload-only report format.
