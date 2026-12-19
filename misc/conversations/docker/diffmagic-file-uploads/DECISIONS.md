# LIN-11 decisions

Decision IDs are local to this workspace and must never be recycled.

## D-001 — Separate source upload from report ZIP loading
**Status:** ACCEPTED REQUIREMENT (2026-12-19).

LHS/RHS source inputs are uploaded for analysis. An already-generated report ZIP is output consumed by the viewer. They are distinct flows and data contracts. Existing report ZIP loading does not satisfy LIN-11.

## D-002 — Reuse the existing analysis pipeline
**Status:** ACCEPTED ARCHITECTURE (2026-12-19).

Uploaded source trees feed the existing Diffmagic analysis and artifact lifecycle. Do not create a second analysis implementation or change semantic analysis/report schema. A narrow adapter is allowed where necessary.

## D-003 — Staged upload lifecycle
**Status:** ACCEPTED ARCHITECTURE (2026-12-19).

Create an upload session, transfer each side's source, validate/finalize, then enqueue a normal run. Do not base64 large archives into the existing JSON `POST /api/runs` contract.

## D-004 — Server-side validation is authoritative
**Status:** ACCEPTED SECURITY REQUIREMENT (2026-12-19).

ZIP extraction and individual-file path/size validation happen on the server in a fresh isolated root. Browser-side checks are only UX assistance. Extraction fails closed and removes partial output.

## D-005 — Per-run source isolation
**Status:** ACCEPTED ARCHITECTURE (2026-12-19).

Each run receives immutable, isolated LHS/RHS trees. Upload staging is separate from run inputs. Never share mutable source trees between runs.

## D-006 — Preserve serialized queue execution
**Status:** ACCEPTED INVARIANT (2026-12-19).

The existing single-worker queue remains serial. Uploading and finalizing sessions may overlap, but no additional pipeline concurrency is introduced.

## D-007 — Keep LIN-11 bounded
**Status:** ACCEPTED SCOPE (2026-12-19).

No unrelated authentication, deployment, Docker infrastructure, distributed-worker, report-schema or analysis-algorithm redesign. Completed LIN-20/A1/A2/A3 work is not reopened or modified.

## D-008 — Initial API is staged and backward-compatible
**Status:** ACCEPTED DESIGN DIRECTION; endpoint specifics remain subject to source audit.

Proposed routes: `POST /api/uploads`, binary `PUT` for archive/file content, `POST /api/uploads/{id}/finalize`, and `GET /api/uploads/{id}`. Existing `POST /api/runs` remains repository-run API.

## D-009 — ZIP extraction must fail closed
**Status:** ACCEPTED SECURITY REQUIREMENT.

Reject traversal and absolute paths, malformed/encrypted archives, unsupported compression, symlinks/special entries, duplicate or case-colliding paths, prefix conflicts and resource-limit violations. Enforce actual decompressed bytes while extracting; never trust metadata alone or call unrestricted `extractall`.

## D-010 — Exact CLI adapter must be evidence-led
**Status:** RESOLVED by D-012 (2026-12-19), after source inspection recorded in EVIDENCE.md E-009 through E-013.

The current hosted worker invokes the `diffmagic run` CLI with repository and revision arguments. The shared shell pipeline expects `FILES_DIR/lhs` and `FILES_DIR/rhs`, but the complete CLI lifecycle and provenance contract must be inspected before choosing the upload adapter. Never fabricate GitHub repository/revision identifiers. Record the verified seam before implementation.

## D-011 — Initial limits are configurable proposals
**Status:** PROPOSED.

Initial defaults: 100 MiB request body, 50 MiB archive per side, 200 MiB extracted bytes per side, 1,000 files per side, 20 MiB per file, 1,024-byte relative path, 2-hour session TTL and 3 active sessions per principal. These are not current production limits; validate them against service configuration, hosting constraints and tests before freezing the contract.

## D-012 — Upload mode enters through a `run-upload` CLI subcommand
**Status:** IMPLEMENTED (2026-12-19) in `docker/entrypoint.sh`; offline test `scripts/test-entrypoint-run-upload.sh` passes.

`docker/entrypoint.sh` gains `diffmagic run-upload --lhs DIR --rhs DIR --out DIR [--prefix NAME] [--source-id ID]`. It shares the existing out-lock, workspace, step ledger, `diffmagic-pipeline.sh` invocation, artifact packaging, timings, cleanup and exit behavior with `diffmagic run`; only the input-materialization and provenance steps differ. The repository CLI stays backward-compatible. No fake `OWNER/REPO` or pseudo-SHA is accepted, and the analysis pipeline/staging scripts are unchanged. Evidence: E-009 through E-012.

## D-013 — Upload provenance is explicit and rejects GitHub identity fields
**Status:** IMPLEMENTED (2026-12-19): `materialization.json` and provenance text are written by `cmd_run_upload`; `sides.*.tree_sha256` hashes canonical JSON lines `{mode,path,sha256,size}` sorted by path.

Upload `materialization.json` carries `source_kind: upload`, `mode: upload`, `source_id`, per-side file/byte counts and deterministic SHA-256 tree digests, plus descriptive path-difference statistics. It deliberately omits `source_repository`, `before_sha` and `after_sha`. `provenance.txt` has a `## Source` block instead of the repository/before/after lines. `source_revisions.gitflow_*` remain tool-mode labels and are never filled with input hashes. Evidence: E-010, E-011, E-012.

## D-014 — Source viewing branches on source kind
**Status:** ACCEPTED DESIGN.

For upload runs, REST/MCP source retrieval reads `<run-dir>/inputs/<side>/<path>` using explicit `lhs`/`rhs` side labels. It does not consult `DIFFMAGIC_REPO_CACHE`, GitHub, or any fabricated commit SHA. Viewer source links for upload runs are not GitHub commit links. Repository-run behavior is unchanged. Evidence: E-015, E-017.

## D-015 — Upload jobs extend the existing queue descriptor and skip repository gates
**Status:** ACCEPTED DESIGN.

`RunJob` gains a source kind and upload-only references. Upload enqueue skips GitHub normalization, admission, SHA resolution and repository dedupe, but keeps principal ownership, `.jobs` persistence, the single worker, subprocess timeout, logging, artifact detection and retention. Finalize idempotency is recorded in the upload session. Evidence: E-013, E-014, E-016.

## D-016 — A3 inventory guard must be revised explicitly, not bypassed
**Status:** APPROVED by I B (2026-12-19) — Approach 1, intent-preserving rewrite.

`scripts/test-a3-integration.py:612-621` asserts that `serve.py`'s `do_POST` contains no `upload`/`multipart` and that `run_queue.py` contains no `upload`. LIN-11 integration necessarily adds explicit upload routes and fields. The security intent (no ad-hoc multipart or base64 upload through the repository `POST /api/runs`) must be preserved, while the literal absence assertions are updated as part of LIN-11. Do not rename code to evade the test. Evidence: E-018.

Approved approach: keep the guard's security intent but rewrite it to assert the actual invariants — repository `POST /api/runs` in `serve.py` still accepts only bounded JSON (no multipart/FormData/base64 payload handling), `run_queue.py` has no implicit repository-to-upload bypass, and `/api/uploads` routes are explicitly inventoried. Negative tests (repository endpoint rejects upload payloads, upload routes reject invalid input) carry the security intent. Evidence: E-020.

## D-017 — Upload-session metadata stays as per-session JSON files
**Status:** ACCEPTED DESIGN (2026-12-19), implementation in Phase 1.

Store `.uploads/<id>/metadata.json` with atomic replace and a directory lock, mirroring `.jobs/*.json`, rather than adding SQLite. It must include the owning principal ID/kind, state, per-side mode, byte/file totals, expiry and resulting run ID so restart recovery and cleanup are possible. Revisit only if source evidence shows a concurrency or recovery need JSON cannot meet.

## D-018 — Finalized upload inputs live as long as their run directory
**Status:** ACCEPTED (2026-12-19), implemented.

Upload staging is not run retention: `cleanup_expired` removes expired non-finalized sessions, while a finalized session is kept while `<data_root>/<run_id>` exists so source viewing and retries still have immutable inputs. It is removed once the run directory is gone (or the session expires without a run directory). This keeps `.uploads` from leaking abandoned sessions without deleting inputs of queued or completed runs.
