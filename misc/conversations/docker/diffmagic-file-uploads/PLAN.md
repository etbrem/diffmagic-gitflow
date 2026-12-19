# LIN-11 implementation and verification plan

## Phase 0 — Close source/CLI design questions (current)

**Goal:** prove the supported seam for uploaded filesystem inputs.

- Trace the complete `diffmagic run` command implementation and all functions it invokes.
- Trace how repository revisions become `FILES_DIR/lhs` and `FILES_DIR/rhs`.
- Trace provenance, manifest, artifact naming, logs, timings, cleanup, timeout and exit-code behavior.
- Determine whether a source descriptor can select an upload materializer without synthetic GitHub identity.
- Document exact files/functions and proposed adapter contract.
- Confirm run ID and output directory ownership remain compatible with run discovery and retention.

**Exit gate:** a source-backed adapter design that preserves the normal run lifecycle and artifacts, with no fabricated repository/revision values. No broad implementation before this gate.

## Phase 1 — Secure upload primitives

- Add validated configurable limits.
- Add upload-session metadata and owner binding.
- Add bounded streaming writes to server-generated paths.
- Add individual-file relative-path validation and collision detection.
- Add ZIP preflight and safe streaming extraction; no unrestricted `extractall`.
- Add session expiry, incomplete upload handling and cleanup.
- Add unit tests before exposing the routes.

**Exit gate:** security tests prove path containment, actual byte limits, fail-closed extraction and cleanup.

## Phase 2 — Upload API

Implement the staged routes in [CONTRACT.md](CONTRACT.md):
- Create upload session.
- Transfer ZIP or individual files.
- Read session state.
- Finalize idempotently.
- Enforce owner policy, content-length/streaming bounds, request timeout and appropriate HTTP errors.

Keep existing repository `POST /api/runs` unchanged.

**Exit gate:** API tests cover ownership, malformed requests, limits, interrupted transfer and repeated finalize.

## Phase 3 — Queue and pipeline integration

- Extend job/source descriptor with explicit repository vs upload source kind.
- Ensure upload jobs bypass GitHub URL/SHA normalization, repository admission, GitHub materialization and repository dedupe.
- Consume finalized immutable per-run LHS/RHS trees through the verified adapter.
- Preserve single-worker serial execution, timeout, logs, state persistence, retention and artifact discovery.
- Generate normal manifest/provenance/artifact shape and source hashes.

**Exit gate:** end-to-end uploaded-source run produces the ordinary report and artifacts; repository-run regression passes; queue remains serial.

## Phase 4 — Hosted UI

- Add LHS/RHS source selection to the existing hosted composer.
- Support one ZIP or a multi-file selection per side, preserving relative paths.
- Show file/byte counts, validation feedback and upload progress.
- Disable submission until both sides are valid.
- Navigate to normal run status/report.
- Keep generated report ZIP loading clearly separate.

**Exit gate:** browser tests exercise both upload modes and existing GitHub/report flows.

## Phase 5 — Independent security and regression review

| Test group | Cases |
|---|---|
| Archive parsing | Valid ZIP, malformed central directory, truncated stream, encrypted archive, unsupported method |
| Path safety | `../`, absolute, drive/UNC, backslash, NUL, encoded traversal, excessive depth/length |
| Entry types | Symlink, device/special entries, duplicate names, case-fold collisions, file/directory prefix conflicts |
| Resource limits | Oversized request, archive, file, extracted total, file count, compression ratio / ZIP bomb |
| Lifecycle | Missing side, empty side, incomplete transfer, expired session, cleanup, restart recovery |
| Individual files | Nested paths, same basename in different directories, duplicate path, LHS/RHS same path |
| Isolation | Concurrent sessions, simultaneous finalize, duplicate filenames, cross-owner reads, no shared writable trees |
| Queue | Multiple upload jobs submitted together; assert at most one active pipeline |
| Pipeline | Real uploaded inputs, normal artifact and manifest, failure logs, timeout, no synthetic GitHub identity |
| Regression | Existing repository runs, report ZIP viewer, run discovery, REST/MCP artifact paths |

**Exit gate:** all required checks pass with reproducible evidence; no unreviewed security exception or queue-concurrency change.

## Non-goals throughout

No deployment, hosting, container topology, auth architecture, distributed scheduling, queue concurrency, algorithm or report schema changes. Do not modify completed LIN-20/A1/A2/A3 work.
