# LIN-11 evidence ledger

## E-001 — Requirement and issue state (2026-12-19)
**Status:** VERIFIED.  
**Source:** [Linear LIN-11](https://linear.app/linear-personal34/issue/LIN-11/file-uploads).  
**Observation:** The complete issue description requests LHS/RHS source ZIPs or files to be analyzed. It explicitly distinguishes source upload from loading an already-generated report ZIP. It points to hosted-service and UX workspaces and identifies merged PRs #24/#25/#26 as historical context only.

## E-002 — Existing queue is serialized (2026-12-19)
**Status:** VERIFIED by source inspection.  
**Source:** `docker/run_queue.py`, `RunQueue._worker_loop`, `_pick_next`, `_execute`.  
**Observation:** The worker loop picks one job and executes it synchronously. `_pick_next` returns no job while any job is in `running` or `resolving`. The execution path calls `diffmagic run <repo> <before> <after> --out <run-dir>`.  
**Consequence:** Uploads must enter this existing serialized lifecycle; do not add workers or concurrency.

## E-003 — Existing API is JSON/repository oriented (2026-12-19)
**Status:** VERIFIED by source inspection.  
**Source:** `docker/serve.py`, `Handler.do_POST`; `docker/api_service.py`, `ApiService.start_run`.  
**Observation:** `POST /api/runs` accepts JSON and caps the request body at 65,536 bytes. `ApiService.start_run` validates repository requests and delegates to `RunQueue.enqueue`. No staged source upload route exists in the inspected route implementation.

## E-004 — Analysis pipeline consumes LHS/RHS filesystem layout (2026-12-19)
**Status:** VERIFIED at shared shell-pipeline boundary.  
**Source:** `scripts/diffmagic-pipeline.sh`.  
**Observation:** Requires `FILES_DIR`, `PROVENANCE_FILE`, and `STAGING_PARENT`; asserts `FILES_DIR/lhs` and `FILES_DIR/rhs` exist; runs the existing Maven Java analysis and then `stage-diffmagic-artifact.sh`.  
**Limitation:** This does not by itself prove the complete `diffmagic run` CLI can be bypassed safely. Trace CLI lifecycle before choosing adapter.

## E-005 — Existing materializer is GitHub-specific (2026-12-19)
**Status:** VERIFIED by source inspection.  
**Source:** `scripts/materialize.py`.  
**Observation:** Resolves GitHub repository/revision/tree references and fetches GitHub raw content to populate source directories. It includes repository path validation and Git blob verification.  
**Consequence:** Upload mode needs an explicit source path; do not fabricate GitHub identifiers.

## E-006 — Existing UX distinguishes report ZIP loading (2026-12-19)
**Status:** VERIFIED by source inspection.  
**Source:** `misc/conversations/ux/diffmagic-ux/UX_APP.md`.  
**Observation:** Existing offline ZIP journey loads an artifact ZIP client-side via report verification. Hosted analyze journey posts repository/revision JSON to `/api/runs`.  
**Consequence:** Add a distinct source-upload composer path and preserve report ZIP loading.

## E-007 — Historical foundation PRs (2026-12-19)
**Status:** VERIFIED merged state.  
**Sources:** [PR #24](https://github.com/etbrem/diffmagic-gitflow/pull/24), [PR #25](https://github.com/etbrem/diffmagic-gitflow/pull/25), [PR #26](https://github.com/etbrem/diffmagic-gitflow/pull/26).  
**Observation:** All three are closed and merged. They are historical context only and are not to be reopened.

## E-008 — Workspace/branch baseline (2026-12-19)
**Status:** VERIFIED.  
**Source:** GitHub branch `etbrem3/lin-11-file-uploads`.  
**Observation:** Branch points at LIN-19 merge commit `67d931ac47534241a61ba2976e98c4f130d84a44` at workspace creation. No LIN-11 implementation changes were made as part of this documentation task.

## E-009 — `diffmagic run` owns the complete run lifecycle (2026-12-19)
**Status:** VERIFIED by source inspection.
**Source:** `docker/entrypoint.sh`, `cmd_run` (lines 175–297).
**Observation:** `cmd_run` parses `<repo> <before> <after> --out DIR [--prefix NAME]`, takes an exclusive flock on `DIR/.diffmagic-run.flock`, creates a temporary workspace under `$DIFFMAGIC_HOME/workspace`, creates `Files/lhs` and `Files/rhs`, runs the GitHub materializer to populate them, writes `installation-provenance.txt`, exports the pipeline environment, runs `scripts/diffmagic-pipeline.sh`, copies the staged artifact and ZIP into `--out`, writes `timings.json`, and removes the workspace in its EXIT trap.
**Consequence:** Upload mode must enter this lifecycle, not reimplement analysis or packaging beside it. The `--out` directory is the run-isolation and discovery boundary.

## E-010 — Materialization is the only repository-specific step before analysis (2026-12-19)
**Status:** VERIFIED by source inspection.
**Source:** `docker/entrypoint.sh:241-247`; `scripts/materialize-public-git.py:231-240`.
**Observation:** The materialize step invokes `materialize-public-git.py` with repository/before/after and redirects its stdout to `$work/materialization.json`. That JSON contains `source_repository`, `selectors`, `before_sha`, `after_sha`, `mode: changed-files`, `statistics` and `materializer`. The downstream pipeline consumes `FILES_DIR/lhs` and `FILES_DIR/rhs`, not the repository arguments.
**Consequence:** An upload materializer can replace exactly this step and emit truthful upload provenance, provided the rest of `cmd_run` is shared.

## E-011 — Provenance text is generated only by the CLI, with repository fields (2026-12-19)
**Status:** VERIFIED by source inspection.
**Source:** `docker/entrypoint.sh:255-270`.
**Observation:** The provenance file contains a “Source revisions” block with Difftastic, Java/JDT, `Gitflow: docker-local`, `Repository`, `Before` and `After`, followed by the toolchain versions. `stage-diffmagic-artifact.sh:48` copies this file verbatim into the artifact as `provenance.txt`.
**Consequence:** Upload mode must write its own truthful provenance block (no repository/before/after lines) while retaining toolchain provenance.

## E-012 — The artifact manifest passes materialization JSON through unchanged (2026-12-19)
**Status:** VERIFIED by source inspection.
**Source:** `scripts/stage-diffmagic-artifact.sh:65-76`.
**Observation:** The manifest’s `input_references` is the parsed `MATERIALIZATION_FILE` JSON. `source_revisions` separately records `gitflow_commit`, `gitflow_ref`, `difftastic_source_sha` and `java_source_sha`. The seven analysis outputs, `provenance.txt`, `input-diff.patch` and checksums are staged with schema version 2.
**Consequence:** Upload provenance can be carried without changing the manifest schema or the staging script, as long as the upload JSON is self-describing and contains no fabricated GitHub fields.

## E-013 — The queue invokes the CLI and enforces timeout, logging and retention (2026-12-19)
**Status:** VERIFIED by source inspection.
**Source:** `docker/run_queue.py`, `RunJob` (40–92), `enqueue` (328–407), `_pick_next` (440–455), `_execute` (457–583).
**Observation:** `_execute` builds `[diffmagic_bin, "run", job.repo, job.before, job.after, "--out", data_root/job.id]`, runs it with `subprocess.run(timeout=…)` and captures output in `.jobs/<id>.log`. On success it detects the artifact name and applies retention; on timeout or nonzero exit it marks the job failed. `_pick_next` refuses to select work while any job is running or resolving, so execution is serial.
**Consequence:** Upload jobs must reuse the same worker, timeout, log and retention path; a separate executor would violate D-006.

## E-014 – Queue jobs and admission are repository-shaped (2026-12-19)
**Status:** VERIFIED by source inspection.
**Source:** `docker/run_queue.py:40-92` (`RunJob`), `328-407` (`enqueue`), `457-487` (`_execute`); `docker/api_service.py:173-224` (`start_run`).
**Observation:** `RunJob` stores `repo`, `before`, `after`, SHA-resolution metadata and a repository dedupe key. `enqueue` normalizes a GitHub repository, validates/defer-resolves SHAs and consults the dedupe index. `_execute` performs repository admission in multi-user mode and may resolve SHAs before running.
**Consequence:** Upload mode needs an explicit source kind and an enqueue path that bypasses GitHub normalization, admission, SHA resolution and repository dedupe while keeping ownership and serialization.

## E-015 — HTTP serving is JSON/GET-only today (2026-12-19)
**Status:** VERIFIED by source inspection.
**Source:** `docker/serve.py:89-93` (`_read_body`), `139-173` (`do_POST`), `175-217` (`do_GET`).
**Observation:** `do_POST` accepts only `/api/runs` with a JSON body capped at 65,536 bytes; `_read_body` reads the whole declared body into memory. There is no `do_PUT` and no streaming request reader in the handler.
**Consequence:** LIN-11 needs new bounded/streaming request handling and a new method route; it cannot reuse the repository JSON endpoint for binary archives.

## E-016 — Run discovery and retention operate on whole run directories (2026-12-19)
**Status:** VERIFIED by source inspection.
**Source:** `docker/run_discovery.py` (`discover_runs`, `resolve_run`, `artifact_zip_path`); `docker/retention.py` (`list_run_dirs`, `apply_retention`).
**Observation:** Discovery treats each `data_root/<run-id>` directory as a run and finds a nested `*/manifest.json` or `*.zip`. Retention deletes whole run directories except IDs protected while queued/running, and also removes the matching `.jobs/<id>.json` and log.
**Consequence:** Finalized upload inputs stored under `data_root/<run-id>/inputs/` are protected with the run while active and removed with it by retention; staging under `.uploads/` is outside this retention and needs its own cleanup.

## E-017 — Source viewing assumes GitHub repository and commit revisions (2026-12-19)
**Status:** VERIFIED by source inspection.
**Source:** `docker/api_service.py:600-676` (`get_source_context`), `740-766` (`fetch_run_source_at_revision`), `855-898` (`read_source`); `app/viewer-report.mjs:384-388,503-511`.
**Observation:** Source context reads `source_repository`, `before_sha` and `after_sha` from the manifest and looks files up in the GitHub repository cache or GitHub fallback. The file endpoint rejects non-SHA `ref` values. The viewer builds GitHub commit links from the same fields.
**Consequence:** An upload artifact with no repository/SHA fields will not serve source to the viewer/MCP unless source access branches on an upload source kind and reads the run-local LHS/RHS trees with side labels. Do not populate fake GitHub fields to satisfy this path.

## E-018 – A3 inventory test asserts the absence of upload code (2026-12-19)
**Status:** VERIFIED by source inspection.
**Source:** `scripts/test-a3-integration.py:612-621`, `test_inventory_manual_upload_not_in_serve_post`.
**Observation:** The A3 regression test asserts that `serve.py`’s `do_POST` block contains no `upload` or `multipart`, and that `docker/run_queue.py` contains no `upload` text.
**Consequence:** Queue/API integration for LIN-11 necessarily adds upload routes/fields. The guard’s security intent (no ad-hoc multipart upload into the repository `POST /api/runs`) must be preserved, but its literal negative assertions must be revised with explicit approval; this is a recorded decision point, not something to bypass by naming tricks.

## E-019 – Existing CLI tests stub materialization and Maven (2026-12-19)
**Status:** VERIFIED by source inspection.
**Source:** `scripts/test-entrypoint-out-collision.sh:20-70,88`; `scripts/test-diffmagic-pipeline-offline.sh:20-60`.
**Observation:** The entrypoint test installs a stub `materialize-public-git.py` that creates LHS/RHS files and prints repository provenance, stubs `difft`, `diffmagic.sh` and `mvn`, and invokes `entrypoint.sh run`. The pipeline test provides `MATERIALIZATION_FILE` JSON directly.
**Consequence:** An upload-mode entrypoint test can reuse this harness pattern offline, with a stub Maven, to assert upload provenance and byte-preserving LHS/RHS consumption without a GitHub materializer.
