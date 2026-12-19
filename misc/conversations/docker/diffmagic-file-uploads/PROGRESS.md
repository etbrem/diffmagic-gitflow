# Progress

**Snapshot:** 2026-12-20
**Linear:** [LIN-11](https://linear.app/linear-personal34/issue/LIN-11/file-uploads) — In Progress  
**Branch:** `etbrem3/lin-11-file-uploads`  
**Branch base:** LIN-19 merge commit `67d931ac47534241a61ba2976e98c4f130d84a44`

## Current state

- **VERIFIED:** LIN-19 PR #41 is merged into `main`; merge commit is `67d931ac47534241a61ba2976e98c4f130d84a44`.
- **VERIFIED:** LIN-19 was marked Done after merge confirmation.
- **VERIFIED:** LIN-11 complete issue description was read. It requires LHS/RHS source ZIPs or files to be analyzed; report ZIP loading is explicitly excluded.
- **VERIFIED:** LIN-11 is In Progress and the implementation branch exists from the LIN-19 merge commit.
- **VERIFIED:** `docker/entrypoint.sh cmd_run` owns the full run lifecycle: out flock, temporary workspace, GitHub materialization into `Files/lhs|rhs`, provenance text, `diffmagic-pipeline.sh`, artifact/ZIP packaging, `timings.json`, cleanup. See E-009.
- **VERIFIED:** The queue invokes that CLI and adds timeout, `.jobs` logging, artifact detection and retention; `_pick_next` keeps one worker serial (E-013).
- **VERIFIED:** `RunJob`/`enqueue`/`_execute` are repository/SHA-shaped and perform admission, resolution and dedupe (E-014).
- **VERIFIED:** `docker/serve.py` has only JSON `POST /api/runs` capped at 65,536 bytes and GET routes; no `do_PUT` and no streaming request reader (E-015).
- **VERIFIED:** The artifact manifest carries `MATERIALIZATION_FILE` JSON unchanged as `input_references` (E-012), so upload provenance can flow through staging without changing the manifest schema.
- **VERIFIED:** Run discovery/retention operate on whole `<data_root>/<run-id>` directories (E-016), so run-local finalized inputs share the existing isolation and retention boundary.
- **VERIFIED:** Viewer/REST/MCP source retrieval assumes `source_repository` + commit SHAs (E-017); upload runs need an explicit source-kind branch.
- **VERIFIED:** The A3 inventory test literally forbids `upload` in `serve.do_POST` and `run_queue.py` (E-018); this needs an approved guard update before queue/API integration (D-016).
- **RESOLVED:** The adapter is a new `diffmagic run-upload` subcommand sharing the CLI lifecycle (D-012), with explicit upload provenance (D-013), a source-kind queue descriptor (D-015) and run-local source retrieval (D-014). Contract: CONTRACT.md §6.
- **PROPOSED:** upload-session metadata as per-session JSON under `.uploads/<id>/metadata.json` (D-017).
- **DONE 2026-12-19:** `diffmagic run-upload` CLI adapter implemented in `docker/entrypoint.sh` and offline-tested by `scripts/test-entrypoint-run-upload.sh` (E-021); repository `cmd_run` refactored onto shared lifecycle helpers with parity verified by `scripts/test-entrypoint-out-collision.sh`. Commit `90c9657` was the prior docs commit; this work adds the adapter.
- **APPROVED 2026-12-19:** D-016 Approach 1 (intent-preserving rewrite of the A3 inventory guard) — E-020.
- **DONE 2026-12-19 (offline):** Phase 1 upload primitives (`docker/upload_sessions.py`, D-017 implemented), Phase 2 staged `/api/uploads` routes, and Phase 3 queue/source integration (`enqueue_upload`, `run-upload` execution, upload source retrieval, upload-aware viewer labels) with the D-016 guard rewrite. Tests: `scripts/test-upload-sessions.py`, `test-upload-api.py`, `test-run-queue.py` (E-022, D-018).
- **DONE 2026-12-20 (offline):** Final remediation: `UploadPathRegistry` accepts nested explicit ZIP directories and implicit parents while still rejecting duplicate explicit directories, file/directory collisions and case-fold collisions; regression tests in `scripts/test-upload-sessions.py`; `/api/uploads` documented in `docker/API.md` and `docker/README.md`; the run-upload test harness exports `PYTHONPATH` so it can import `upload_tree_digest`.
- **DONE 2026-12-20:** Phase 3 end-to-end exit gate met on a branch-built image (`diffmagic:lin11`, podman `--layers=false`): files-mode upload run `86d80a800566` produced the ordinary manifest/report/artifact with `source_kind=upload` and no repository fields; replaying a deleted repository run (netty `f720d36ee196`) through the upload path gave the same artifact name and identical `precomputed_diffs.json`, per-file Novel/Unchanged counts and component/node structure (only nondeterministic JDT ids and log paths differ) (E-023).
- **PENDING:** Phase 4 hosted UI composer and Phase 5 independent security review not started.

## Remaining work

1. **Phase 4 — hosted UI composer:** implement the LHS/RHS ZIP or multi-file selection flow against the staged `/api/uploads` contract. Keep report-ZIP loading separate from source upload.
2. **Phase 5 — independent security/release review:** run the security and regression matrix before production release, including upload ownership, path/archive handling, limits, cleanup, queue serialization, and compatibility with repository runs.
3. **Optional confidence check:** run one ZIP-mode upload end to end on the branch-built image. ZIP validation is covered by automated tests, but E-023 live-tested files mode only.

The backend/API and Phase 3 integration are complete for the current milestone scope. Do not treat the hosted UI or independent release review as completed.

## Gates

- No run is enqueued until both sides are finalized and validated.
- No archive is extracted outside a fresh per-side staging root.
- No partial or invalid upload can become executable.
- No upload-mode job may be passed through fabricated GitHub repository/revision values.
- Uploaded LHS and RHS inputs are isolated per run.
- The actual worker remains serial.
- Existing repository runs and report ZIP viewing remain compatible.
- The shared CLI/materialization seam and bounded `run-upload` adapter are implemented and tested (E-021); Phase 3 live files-mode exit gate is recorded in E-023.
- No deployment, unrelated auth work or Docker redesign.

## Decisions and remaining verification

- **Resolved:** request, archive, extracted-side, file-count, per-file, session-TTL, active-session and archive-entry limits are implemented and documented in [CONTRACT.md](CONTRACT.md) §4 and `docker/API.md`.
- **Resolved:** D-016 was approved (E-020); the A3 guard preserves the JSON-only `/api/runs` contract and explicitly permits the separate staged upload API.
- **Resolved:** individual files use bounded per-file `PUT` requests; archives use one raw-body `PUT` per side. No multipart upload is used.
- **Resolved:** upload source retrieval uses `lhs`/`rhs` side labels; viewer source access branches on upload source kind. The queue/job record retains the server-owned upload identity and principal ownership.
- **Resolved for v1:** each side is configured as either archive mode or files mode; mixed ZIP-plus-files within one side is not part of the current API contract.
- **Still not live-verified:** ZIP-mode end-to-end execution on the rebuilt image. ZIP safety and extraction behavior are covered by automated tests; E-023 live-tested files mode only.
- **Still pending:** hosted UI composer (Phase 4) and independent security/release review (Phase 5).
