# Progress

**Snapshot:** 2026-12-19  
**Linear:** [LIN-11](https://linear.app/linear-personal34/issue/LIN-11/file-uploads) — In Progress  
**Branch:** `etbrem3/lin-11-file-uploads`  
**Branch base:** LIN-19 merge commit `67d931ac47534241a61ba2976e98c4f130d84a44`

## Current state

- **VERIFIED:** LIN-19 PR #41 is merged into `main`; merge commit is `67d931ac47534241a61ba2976e98c4f130d84a44`.
- **VERIFIED:** LIN-19 was marked Done after merge confirmation.
- **VERIFIED:** LIN-11 complete issue description was read. It requires LHS/RHS source ZIPs or files to be analyzed; report ZIP loading is explicitly excluded.
- **VERIFIED:** LIN-11 is In Progress and the implementation branch exists from the LIN-19 merge commit.
- **VERIFIED:** `docker/serve.py` currently exposes JSON `POST /api/runs` with a 65,536-byte request-body cap; it does not currently implement the staged binary upload API.
- **VERIFIED:** `ApiService.start_run` delegates repository runs to `RunQueue.enqueue`; `RunJob` is repository/revision-oriented.
- **VERIFIED:** `RunQueue._worker_loop` picks one job and invokes `_execute`; `_pick_next` refuses to pick another while one is running/resolving. Execution invokes `diffmagic run <repo> <before> <after> --out <run-dir>`.
- **VERIFIED:** `scripts/materialize.py` is GitHub-oriented and writes materialized source files. `scripts/diffmagic-pipeline.sh` expects populated `FILES_DIR/lhs` and `FILES_DIR/rhs`, runs the existing Java analysis and stages the existing artifact.
- **VERIFIED:** Existing hosted-service and UX workspaces provide relevant service lifecycle and UI context. Existing report ZIP opening is client-side report loading, not source submission.
- **PROPOSED:** staged upload sessions, bounded binary endpoints, secure extraction, source-kind run descriptor and a narrow upload-mode pipeline adapter.
- **NOT STARTED:** no LIN-11 implementation code or tests have been committed.

## Immediate next actions

1. Inspect the complete `diffmagic run` CLI implementation and its materialization/provenance/artifact contracts. Confirm the narrowest safe seam for uploaded LHS/RHS directories; do not assume the shell pipeline alone is the complete CLI lifecycle.
2. Finalize exact API request/response and ownership semantics, storage layout, cleanup policy and configurable limits in [CONTRACT.md](CONTRACT.md), resolving remaining OPEN items.
3. Implement secure upload-session primitives and archive validation as an isolated backend layer, with unit/security tests before routing it to execution.
4. Integrate upload descriptors into the existing serialized queue and normal artifact lifecycle without changing the worker count.
5. Add UI and end-to-end/regression tests only after the backend contract is stable.

## Gates

- No run is enqueued until both sides are finalized and validated.
- No archive is extracted outside a fresh per-side staging root.
- No partial or invalid upload can become executable.
- No upload-mode job may be passed through fabricated GitHub repository/revision values.
- Uploaded LHS and RHS inputs are isolated per run.
- The actual worker remains serial.
- Existing repository runs and report ZIP viewing remain compatible.
- No broad implementation before the CLI/materialization seam is verified.
- No deployment, unrelated auth work or Docker redesign.

## Open questions

- Exact maximum HTTP body, per-side compressed bytes, extracted bytes, file count and per-file size; initial proposals are in [CONTRACT.md](CONTRACT.md).
- Whether upload session metadata belongs in durable on-disk metadata or a small SQLite store; choose the least complex option compatible with restart recovery and cleanup.
- Whether individual-file upload uses multipart batches or per-file PUT; staged per-file PUT is the current proposal.
- How the CLI should represent upload provenance and source identity without fake GitHub revisions.
- Whether mixed ZIP plus individual-file additions are needed in v1; proposed support is allowed only with deterministic collision rejection.
- Whether upload session endpoints use the existing principal/ownership mechanism as-is or need a narrowly scoped upload-owner record.
