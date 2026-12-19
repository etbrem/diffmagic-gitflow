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

### 6.1 Verified lifecycle (source-backed)

`docker/entrypoint.sh`, `cmd_run` (175–297), is the complete run lifecycle, not just a wrapper around the shell pipeline:

1. Parse `<repo> <before> <after> --out DIR [--prefix NAME]` and require `--out`.
2. Acquire an exclusive flock on `DIR/.diffmagic-run.flock`; reject the legacy `DIR/.diffmagic-run.lock`.
3. Create a temporary workspace under `$DIFFMAGIC_HOME/workspace` and `Files/lhs`, `Files/rhs`.
4. Populate the two trees with `scripts/materialize-public-git.py`, redirecting its provenance JSON to `$work/materialization.json` (241–247).
5. Write `installation-provenance.txt` (255–270) and export `FILES_DIR`, `PROVENANCE_FILE`, `STAGING_PARENT`, `MATERIALIZATION_FILE`, `ARTIFACT_PREFIX`, toolchain revisions and the timings ledger.
6. Run `scripts/diffmagic-pipeline.sh` (280), which runs the Java analysis and `scripts/stage-diffmagic-artifact.sh`.
7. Copy the staged artifact directory and ZIP into `--out`, write `timings.json`, remove the workspace and release the lock (284–296).

The queue (`docker/run_queue.py:457-583`) invokes that CLI with `diffmagic run <repo> <before> <after> --out <data_root>/<job-id>`, enforces the timeout, logs to `.jobs/<id>.log`, detects the artifact, and applies retention. `_pick_next` (440–455) keeps execution serial. Run discovery and retention treat `<data_root>/<run-id>` as one run directory.

### 6.2 Adapter decision (RESOLVED)

Add one explicit CLI subcommand to `docker/entrypoint.sh`:

```text
diffmagic run-upload --lhs DIR --rhs DIR --out DIR [--prefix NAME] [--source-id ID]
```

- `--source-id` is the finalized upload-session ID or `local` for a direct CLI invocation. It is an identifier, never a filesystem path and never an authorization credential.
- Both `--lhs` and `--rhs` must already be validated, regular-file-only trees. The CLI defensively rejects symlinks, special files, missing directories and identical/overlapping roots.
- The command copies the trees into the temporary workspace `Files/lhs` and `Files/rhs` (the pipeline’s only input contract), computes per-side file counts, byte totals and a deterministic SHA-256 tree digest, and writes `materialization.json` itself.
- The out-lock, step ledger, pipeline invocation, artifact packaging, timings, EXIT cleanup and exit-code behavior are shared with `cmd_run`; the repository materialize/provenance steps are the only replaced parts. Repository behavior and its CLI remain backward-compatible.
- Do not touch `scripts/diffmagic-pipeline.sh`, `scripts/stage-diffmagic-artifact.sh`, the Java analysis or the report schema. `FILES_DIR/lhs|rhs` is the seam.

Rejected alternatives: passing uploaded inputs as a fake `OWNER/REPO` plus pseudo-SHAs (violates the no-fabrication gate and triggers admission/dedupe); invoking `diffmagic-pipeline.sh` from the upload API without the CLI (loses the out lock, timings, packaging, cleanup and failure contract); a second analysis implementation (violates D-002).

### 6.3 Upload provenance shape

`materialization.json` for an upload run contains no `source_repository`, `before_sha` or `after_sha` keys:

```json
{
  "source_kind": "upload",
  "mode": "upload",
  "source_id": "<upload-session-id-or-local>",
  "materializer": "upload-adapter",
  "sides": {
    "lhs": {"files": 0, "bytes": 0, "tree_sha256": "<hex>"},
    "rhs": {"files": 0, "bytes": 0, "tree_sha256": "<hex>"}
  },
  "statistics": {"changed_paths": 0, "lhs_files": 0, "rhs_files": 0, "lhs_bytes": 0, "rhs_bytes": 0}
}
```

- `tree_sha256` is a documented deterministic digest over sorted relative path, file mode, size and content hash. It identifies content, not a Git commit.
- `statistics.changed_paths` is the count of relative paths whose presence or content differs between the two sides; it is descriptive provenance, not a claim about semantic analysis.
- Detailed per-file hashes may be stored in the run-local input metadata (not in public manifest metadata) when needed for audit.
- `provenance.txt` for upload runs replaces the repository block with a truthful `## Source` block (source kind, source ID, per-side files/bytes/tree digest) and keeps the toolchain block. It contains no `Repository:`, `Before:` or `After:` lines.
- `source_revisions.gitflow_commit`/`gitflow_ref` continue to describe the Diffmagic tool mode (`docker`), not the input; they are not filled with input hashes.

### 6.4 Queue descriptor

Extend `RunJob` with `source_kind` (default `"repository"`) plus upload-only fields (`source_id`, finalized `inputs_dir`). Add an enqueue path for upload jobs that:

- skips GitHub URL normalization, repository admission, SHA resolution and repository dedupe;
- still records the existing principal ID/kind ownership metadata and persists in `.jobs/`;
- allocates the run ID and atomically promotes the finalized trees to `<data_root>/<run-id>/inputs/{lhs,rhs}` before waking the worker;
- branches in `_execute` to the `run-upload` command; subprocess timeout, logging, failure status, artifact detection and retention stay identical.

Finalize idempotency is an upload-session property (the session records its run ID), not repository dedupe.

### 6.5 Source retrieval for upload runs

The viewer, REST file endpoint and MCP source tools currently assume `source_repository` + commit SHAs (`docker/api_service.py:600-676,740-766,855-898`; `app/viewer-report.mjs:384-388,503-511`). Upload runs must branch on `source_kind == "upload"` and read `<run-dir>/inputs/<side>/<path>` directly, accepting explicit side labels (`lhs`/`rhs`) instead of Git SHAs. Never populate fake `before_sha`/`after_sha` to satisfy the old path. Viewer labels and links must not point at a GitHub repository for an upload run.

### 6.6 Compatibility

The artifact remains schema version 2 with the same seven outputs, `input-diff.patch`, `provenance.txt`, checksum map and `artifact_name` discovery. Existing repository runs keep their current provenance fields. A consumer that requires GitHub identity must treat an upload artifact as unsupported rather than infer one.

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
12. Normal artifact discovery, manifest and report viewer work without a separate upload-only report format; source viewing for upload runs reads the run-local LHS/RHS trees and never fabricates a GitHub repository or revision.
