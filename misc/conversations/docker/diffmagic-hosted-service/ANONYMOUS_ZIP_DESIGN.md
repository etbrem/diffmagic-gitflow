# Anonymous sessions and manual LHS/RHS ZIP uploads

**Status:** Product direction accepted; implementation design proposed. No ZIP-upload code is implemented by this document.

## Purpose

Deliver a self-contained hosted Diffmagic workflow that does not require users to log in:

- Every visitor receives an anonymous principal/session for run ownership.
- A visitor can compare two public Git revisions using the existing Git input.
- A visitor can instead upload two source ZIPs: left-hand side (LHS) and right-hand side (RHS).
- Both input modes enter the same run lifecycle, serialized queue, existing Diffmagic pipeline and result/artifact APIs.
- A visitor can inspect and download only runs belonging to their anonymous principal.

GitHub OAuth, GitHub App installation, private repository access and user-account authentication are deferred. The anonymous principal token is an ownership/session credential, **not** a GitHub login and does not grant repository access.

## Current implementation baseline

- A1 implementation branch: `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161`.
- Latest reported A1 commit: `f1cb0a42a9acf162885d5d339d0e0da2af3a48ae`.
- A1 adds `local` / `operator` / `multi` modes, signed anonymous principal tokens, persisted job ownership and shared REST/HTTP-MCP authorization. Its E-005 test evidence is recorded in [EVIDENCE.md](EVIDENCE.md).
- **A1 is awaiting human security review and acceptance.** Do not treat it as accepted, merge it, or start A2 until the owner explicitly approves it.
- The Git input path currently materializes changed files into `FILES_DIR/lhs` and `FILES_DIR/rhs`. [scripts/materialize-public-git.py](../../../../scripts/materialize-public-git.py) creates those directories; [scripts/diffmagic-pipeline.sh](../../../../scripts/diffmagic-pipeline.sh) requires both and consumes the shared layout.
- [docker/entrypoint.sh](../../../../docker/entrypoint.sh) currently runs the Git materializer and then the shared pipeline. The intended ZIP integration is an alternate materializer, not a second analysis pipeline.

## Input model

Treat input selection as a tagged union:

- **Git pair:** existing repository + before/after revisions. Preserve current request and behavior.
- **ZIP pair:** exactly two uploaded archives, LHS and RHS. Each archive represents a source-tree snapshot, not a previously generated Diffmagic result/artifact ZIP.

The ZIP adapter must produce the same working layout as the Git materializer:

```
FILES_DIR/
  lhs/   # extracted LHS source tree
  rhs/   # extracted RHS source tree
```

The pipeline contract remains unchanged: both directories must exist, and the existing `diffmagic-pipeline.sh` runs against them. No changes to Java/JDT, Difftastic, semantic analysis, report schema, or viewer rendering are part of this work.

### Archive root semantics

**Open implementation detail:** decide and document whether archives must contain source files at their ZIP root or may contain one wrapper directory. Prefer a deterministic rule; do not silently strip arbitrary path prefixes. UI help must explain the accepted layout.

Preserve relative paths within each side. Do not require the two trees to have matching paths; added/deleted/renamed files are represented by the difference between the snapshots.

## Proposed HTTP/API flow

Keep the existing JSON `POST /api/runs` contract for Git input unchanged.

For ZIP input, the initial MVP can add a multipart form path to `POST /api/runs` with two required file parts, `lhs_zip` and `rhs_zip`. The request must be associated with the same anonymous principal resolved by A1. Return the normal run identifier/status response so status, result, MCP and artifact-download behavior are reused.

Implementation should stream uploads to server-generated temporary paths; do not buffer entire archives in memory. Validate both parts and stage them atomically before enqueueing. If either side fails validation or staging, remove both temporary files and do not create a runnable job.

A two-step upload-session API may be considered later for resumability or very large uploads, but should not be a prerequisite for the first working feature.

### Queue/persistence contract

- Persist an explicit input kind, e.g. `git_pair` or `zip_pair`.
- For ZIP jobs, persist only server-generated upload references/paths and safe metadata (size, digest, original display filename if needed); never persist archive bytes in job JSON.
- Do not trust client-supplied filesystem paths or upload IDs without checking ownership and server-side mapping.
- Keep principal ownership on the run job. An upload pair is owned by the same principal and is not independently shareable.
- Keep the existing single-worker/serialized queue. Do not introduce parallel workers or change queue semantics.
- Preserve compatibility with existing Git jobs and legacy job records.

## Worker/materializer integration

Add a ZIP-pair materializer/adapter that:

1. Resolves the server-side staged LHS/RHS archive pair for the queued run.
2. Extracts each archive into a fresh, isolated run workspace.
3. Produces `FILES_DIR/lhs` and `FILES_DIR/rhs` with safe relative paths.
4. Writes a provenance/materialization record identifying the input mode as uploaded ZIPs, with archive digests and non-sensitive metadata.
5. Invokes the same existing pipeline/package path used by Git input.

Factor only the minimum orchestration needed to select a materializer. Avoid duplicating the pipeline shell, artifact packaging, timing, or result generation. The engine and its output contract remain opaque.

Once materialization succeeds, staged source archives should be deleted as soon as the chosen retry/recovery policy safely permits. Failed jobs and server restarts need deterministic cleanup; do not leave unbounded orphan uploads.

## ZIP security requirements

ZIP files are untrusted input. Validation and extraction must be defensive:

- Enforce configurable per-file and combined compressed upload limits while streaming.
- Enforce maximum entry count, total expanded bytes, per-entry expanded bytes, path length/depth and a compression-ratio limit.
- Reject absolute paths, `..` traversal, empty/dot path segments, backslash/drive-letter paths, NUL bytes and paths that escape the extraction root after normalization.
- Reject symlinks and non-regular special entries; do not create links from archive metadata.
- Reject encrypted archives, malformed/corrupt archives, duplicate normalized paths and ambiguous file/directory collisions.
- Do not trust MIME type, extension, declared uncompressed size or client filename.
- Avoid unsafe blanket `extractall`; validate each entry and write regular files beneath the resolved destination root.
- Use fresh per-run directories and clean partial extraction on any error.
- Apply per-principal/IP submission limits, queue limits, storage quotas and retention. Authentication is not an anti-abuse substitute.
- Never expose another principal's staged upload through REST, MCP, logs, errors or artifact discovery.

Exact default limits remain **OPEN** until measured against realistic source trees and hosting storage. Make limits configurable and document the chosen defaults when implemented.

## Browser integration

Add a clear input-mode choice without redesigning the viewer:

- Existing public Git repository + revisions path remains unchanged.
- Manual upload path presents two distinct required file controls: **LHS ZIP** and **RHS ZIP**.
- Explain that these are source snapshots, not Diffmagic output ZIPs, and show the accepted archive-root layout.
- Show upload progress and validation errors without exposing server paths or internals.
- On success, use the returned run ID and existing status/result/artifact flow.
- Keep results/download actions under the same anonymous principal session.

Do not add GitHub login buttons or private-repository flows in this phase.

## Acceptance criteria for the ZIP feature

1. A new anonymous browser can obtain an A1 principal and submit a ZIP pair without GitHub login, OAuth, App installation or GitHub credentials.
2. LHS and RHS are required, independently validated, and associated atomically with one run.
3. A valid pair materializes to the exact existing `FILES_DIR/lhs` and `FILES_DIR/rhs` contract and reaches the existing pipeline/package path.
4. Existing Git-based submissions remain backward compatible and use their current materializer.
5. The run is owned by the submitting principal; another principal cannot inspect its status, logs, source uploads, results or artifacts by guessing the run ID.
6. Invalid, oversized, malicious or incomplete archives fail before a runnable job is queued; temporary files are cleaned.
7. Queue serialization, cancellation/restart behavior, retention and error reporting remain coherent.
8. Tests cover archive validation, path traversal/symlink/bomb limits, atomic pair staging, cleanup, actual HTTP upload, ownership isolation, worker adapter layout and Git regression.
9. No engine, report schema, viewer redesign, Docker deployment, external database/auth service or multi-worker change is introduced.

## Recommended delivery sequence

1. **A1 security review and acceptance.** Review the actual cumulative A1 diff and E-005. Stop for owner approval; no A2.
2. **ZIP input implementation design finalization.** Inspect upload handling conventions, request limits, queue payload and worker invocation in the current source. Resolve archive-root semantics, limits and cleanup/retry policy. Create a dedicated Linear issue under LIN-20 after scope is finalized.
3. **ZIP backend slice.** Streaming multipart receive, atomic staging, archive validation/extraction, queue input discriminator, alternate materializer, shared pipeline integration and backend/HTTP tests.
4. **Browser integration slice.** LHS/RHS controls, upload progress/errors, run submission and existing result/download flow.
5. **Security/regression review.** Cross-principal tests, malformed and adversarial ZIPs, resource limits, cleanup/restart behavior, Git compatibility and full diff review.

## Explicitly deferred

- GitHub OAuth, GitHub App, private repositories and per-user GitHub credentials.
- A2 public-repository admission / ambient Git credential isolation (separate from ZIP upload; revisit only if public-Git hosting remains in scope).
- External Supabase or other hosted identity/database services.
- SQLite or another metadata migration unless a demonstrated requirement emerges.
- Distributed workers, multi-worker execution, deployment/release and Docker architecture changes.
- Diffmagic engine, Java/JDT, Difftastic, semantic pipeline, report schema and viewer redesign.
