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
**Status:** OPEN.

The current hosted worker invokes the `diffmagic run` CLI with repository and revision arguments. The shared shell pipeline expects `FILES_DIR/lhs` and `FILES_DIR/rhs`, but the complete CLI lifecycle and provenance contract must be inspected before choosing the upload adapter. Never fabricate GitHub repository/revision identifiers. Record the verified seam before implementation.

## D-011 — Initial limits are configurable proposals
**Status:** PROPOSED.

Initial defaults: 100 MiB request body, 50 MiB archive per side, 200 MiB extracted bytes per side, 1,000 files per side, 20 MiB per file, 1,024-byte relative path, 2-hour session TTL and 3 active sessions per principal. These are not current production limits; validate them against service configuration, hosting constraints and tests before freezing the contract.
