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
- **NOT STARTED:** no LIN-11 implementation code or tests have been committed.

## Immediate next actions

1. Implement the bounded `run-upload` CLI adapter and its offline entrypoint test as described in [PLAN.md](PLAN.md) Phase 0 “Next bounded task”. Do not touch `serve.py`, `run_queue.py` or the viewer in that task.
2. Obtain an explicit decision on D-016 before queue/API integration, since the A3 inventory guard currently asserts that upload code is absent.
3. After the CLI adapter is verified, implement secure upload-session primitives and archive validation (Phase 1), then the staged API (Phase 2).
4. Integrate the upload descriptor into the existing serialized queue and source retrieval (Phase 3), preserving repository behavior.
5. Add UI and end-to-end/regression tests only after the backend contract is stable.

## Gates

- No run is enqueued until both sides are finalized and validated.
- No archive is extracted outside a fresh per-side staging root.
- No partial or invalid upload can become executable.
- No upload-mode job may be passed through fabricated GitHub repository/revision values.
- Uploaded LHS and RHS inputs are isolated per run.
- The actual worker remains serial.
- Existing repository runs and report ZIP viewing remain compatible.
- The CLI/materialization seam is verified (Phase 0); broad implementation still requires the bounded adapter task to pass first.
- No deployment, unrelated auth work or Docker redesign.

## Open questions

- Exact maximum HTTP body, per-side compressed bytes, extracted bytes, file count and per-file size; proposals remain in [CONTRACT.md](CONTRACT.md) §4 and need validation against hosting constraints.
- D-016: approval to revise the A3 inventory guard for explicit LIN-11 upload routes while preserving its no-multipart/no-base64-into-`POST /api/runs` intent.
- Whether individual-file upload uses multipart batches or per-file PUT; staged per-file PUT remains the proposal.
- Exact side labels and viewer behavior for upload source retrieval (`lhs`/`rhs` proposed) and whether upload source should be exposed through MCP in the first integration.
- Whether mixed ZIP plus individual-file additions are needed in v1; proposed support only with deterministic collision rejection.
- Whether the upload-session owner record reuses `principal_id`/`principal_kind` metadata exactly as `.jobs` does (proposed) or needs an additional record.
