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

## E-020 – D-016 approved (Approach 1, intent-preserving rewrite) (2026-12-19)
**Status:** VERIFIED — user decision in thread.
**Observation:** I B approved D-016 under Approach 1: the A3 inventory guard keeps its security intent (no ad-hoc multipart/base64 upload on repository `POST /api/runs`, no implicit repository-to-upload path in the queue) but the literal string-absence assertions are rewritten when LIN-11 adds explicit `/api/uploads` routes and upload fields, with negative tests carrying the intent. Not a rename-to-evade.
**Consequence:** Phase 2/3 integration may update `scripts/test-a3-integration.py` accordingly; repository `POST /api/runs` stays JSON-only and bounded.

## E-021 – `run-upload` adapter implemented and offline-tested (2026-12-19)
**Status:** VERIFIED by running the offline stub test on vps-1 (`bash` + stubs only; no project build or real analysis).
**Source:** `docker/entrypoint.sh` (`run_begin`, `run_pipeline`, `run_finish`, `validate_upload_roots`, `cmd_run_upload`); `scripts/test-entrypoint-run-upload.sh`.
**Observation:** `cmd_run` was refactored onto shared helpers (`run_begin`/`run_pipeline`/`run_finish`) with identical behavior: out flock + legacy lock rejection + pause/notify test hooks, workspace, step ledger, pipeline env exports, artifact copy/ZIP, timings, EXIT cleanup and flock release. `run-upload` reuses those helpers and replaces only input materialization and provenance. Input validation runs before the lock: both dirs exist, `realpath` distinct, no root nesting among lhs/rhs/out, `--source-id` restricted to an identifier regex. The Python materializer walks each side with `os.scandir`, rejects symlinks and non-regular files, reads with `O_NOFOLLOW`, re-checks `S_ISREG`, copies bytes and permissions into `Files/lhs|rhs`, records per-file `{mode,sha256,size}`, computes `tree_sha256` over sorted canonical JSON lines, and writes `materialization.json` (`source_kind`, `mode`, `source_id`, `materializer: upload-adapter`, `sides`, `statistics`; no repository/SHA keys). Provenance text emits `## Source` plus per-side summary and retains only tool-mode labels under `## Source revisions`.
**Test coverage:** repository run parity (manifest `input_references` unchanged); upload manifest carries `source_kind=upload` and no repository/commit keys; provenance has no `Repository:`/`Before:`/`After:` lines; `input-diff.patch` reflects supplied bytes and omits unchanged files; deterministic tree digests; rejection of missing rhs, identical roots, nested roots, path-like `--source-id`, symlink, special file (fifo), each with no workspace residue or held lock; busy out-lock challenger fails with `already writing` and leaves no partial artifact; failure hooks `AFTER_OUT_LOCK`/`AFTER_WORKSPACE`/`AFTER_MATERIALIZE` clean up and allow recovery runs. The pre-existing `scripts/test-entrypoint-out-collision.sh` still passes with the same stub harness.
**Note:** `scripts/test-diffmagic-pipeline-offline.sh` could not run on vps-1 (it attempts a privileged `mkdir`); it is untouched by this change.

## E-022 – Upload primitives, staged API and queue integration implemented (2026-12-19)
**Status:** VERIFIED by offline unit/HTTP tests on vps-1 (no project build, no real analysis run).
**Source:** `docker/upload_sessions.py`; `docker/serve.py` (`_parse_upload_route`, `_handle_upload_post`, `do_PUT`); `docker/api_service.py` (`create_upload`, `get_upload`, `put_upload_archive`, `put_upload_file`, `finalize_upload`, `_job_source_record`, `_upload_source_bytes`, `fetch_run_source_at_revision`, `get_source_context`); `docker/run_queue.py` (`RunJob.source_kind/upload_id/source_id`, `enqueue_upload`, `_execute`); `docker/semantic_report.py` (`run_identity`); `app/viewer-report.mjs`, `app/viewer-local.mjs`; tests `scripts/test-upload-sessions.py`, `scripts/test-upload-api.py`, `scripts/test-run-queue.py`, `scripts/test-a3-integration.py`.
**Observation:**
- `.uploads/<id>/` holds `metadata.json` (owner principal id/kind, status, per-side mode/state/counts/tree SHA-256, expiry, run id, source id), `.lock` (flock), `incoming/<side>` and `extracted/<side>`. Metadata writes are atomic replace; every operation re-authorizes the principal (MULTI compares the server-written owner record and returns 404 otherwise, never disclosing existence).
- Individual files are written through a bounded stream to a `.part` file with `O_NOFOLLOW`, then renamed; relative paths are validated (no absolute, backslash, NUL, empty/./.. segments, drive prefixes) and parents are created beneath a fixed root. ZIP extraction is fail-closed: encrypted archives, symlinks/special entries, duplicate or file/dir-conflicting paths, per-entry/file/total byte limits and compression-ratio bombs are rejected; members are streamed with the declared size re-checked.
- Limits come from `DIFFMAGIC_UPLOAD_*` (defaults: 100 MiB request, 50 MiB archive/side, 200 MiB extracted/side, 1000 files/side, 20 MiB/file, 2 h TTL, 3 active sessions/owner, 4000 entries, ratio 200).
- `serve.py` exposes `POST /api/uploads` (bounded JSON), `PUT /api/uploads/{id}/{side}/archive|files/{path}` (streamed body, `Content-Length` required), `POST /api/uploads/{id}/finalize` and `GET /api/uploads/{id}`; repository `POST /api/runs` is unchanged. Finalize is idempotent (lock + per-upload run lookup) and enqueues only after both trees validate; a failed enqueue restores files-mode inputs and leaves no visible trees.
- `RunQueue.enqueue_upload` accepts only the server-generated finalized trees (`<data_root>/.uploads/<id>/extracted/<side>`), skips repository normalization/admission/SHA resolution/dedupe, keeps the single serial worker, timeout, logs, persistence and retention, and executes `diffmagic run-upload --lhs … --rhs … --out … --source-id …`.
- Source retrieval branches on the server-written job record (source kind upload → read the session's immutable `extracted/<side>` tree with a contained, `O_NOFOLLOW` read) instead of a repository/SHA; the viewer passes `lhs`/`rhs` and shows an upload label instead of fabricated GitHub commit links. `run_identity` reports `source_kind`/`source_id` and keeps repository fields only when present.
- A3 guard rewritten per D-016 Approach 1: no multipart/FormData anywhere, `/api/runs` still JSON-only, POST upload routes carry JSON only (bytes only through PUT), and `enqueue_upload` contains no repository normalization/admission/dedupe.
**Tests:** `test-upload-sessions.py` (path validation, session limits, files/archive finalize and idempotency, zip-slip/symlink/duplicate/encrypted/oversize/ratio rejection, partial bodies, owner scoping, expiry/cleanup, enqueue-failure retry, empty side); `test-upload-api.py` (HTTP lifecycle, limits, MULTI ownership, zip-slip at finalize, upload source route); `test-run-queue.py` (upload job command/descriptor/idempotency, no repository fields); `test-api-hardening.py`, `test-semantic-report.py`, viewer node tests pass. `test-access-policy.py` and serve-discovery/viewer-route tests cannot run on vps-1 (missing `starlette`/`mcp`), unchanged by this work.
**Consequence:** Phases 1 and 2 are implemented and offline-tested; Phase 3 integration code is in place, but its end-to-end exit gate (a real uploaded-source run producing the ordinary report) needs a builder/cloud agent.

## E-023 – End-to-end upload verified on a rebuilt image; repository-run replay matches (2026-12-20)
**Status:** VERIFIED by running the branch-built image on vps-1 (podman, real analysis; user-requested rebuild and test).
**Source:** `docker/Dockerfile` build of `etbrem3/lin-11-file-uploads` @ `a31a2eb`; live `serve` + `/api/uploads` on `:18081`; run `86d80a800566` artifact; replay of deleted run `f720d36ee196` (netty/netty `7ce562782f`→`0c931944de`).
**Observation:**
- Rebuild: `podman build --layers=false -t diffmagic:lin11 -f docker/Dockerfile .` succeeded (the first layered attempt failed with "no space left on device" at the Rust stage; ~9.8 G free after pruning incomplete layers). The published `ghcr.io/etbrem/diffmagic-gitflow:latest` predates the per-run Files isolation (LIN-19) and cannot run `run-upload` unpatched (Java resolves the legacy shared `difftastic/Files` path; its scripts dir also lacks `diffmagic-directory-lock.sh`), so the final test used the rebuilt image.
- Lifecycle on a fresh container (`serve` `:8080`→`:18081`, `/data` volume, `DIFFMAGIC_ALLOW_POST_RUNS=1`): `POST /api/uploads {"inputs":{"lhs":{"mode":"files"},"rhs":{"mode":"files"}}}` → 201 (upload `2e07fbc35c99b3503bca71f8`); `PUT src/Main.java` lhs 37 B / rhs 50 B → 200; `POST /finalize` → 202, run `86d80a800566`, done in ~10 s, artifact `diffmagic-473ee16089c43809`; `source_kind=upload`, `source_repository`/`before`/`after` null. `GET .../files/src/Main.java?ref=lhs|rhs` returns the uploaded bytes (`ref=before` is rejected for upload runs); `/artifact.zip` 200.
- Artifact: schema-2 manifest with `input_references` `source_kind=upload`, `source_id=upload-…`, `materializer=upload-adapter`, `mode=upload`, lhs 28 B/1 file tree `66f85149…`, rhs 41 B/1 file tree `07051b25…`, `changed_paths=1`, and no repository/before/after SHA; provenance has no `Repository:`/`Before:`/`After:` lines.
- Replay: run `f720d36ee196` was deleted from `/srv/podman/diffmagic/data` with its `.jobs` JSON/log and dedupe-index entry (artifact saved first). The two changed files were re-extracted from GitHub at both commits (lhs 5300 B, rhs 9959 B) and uploaded; run `96f9a61f364c` completed with the same artifact name `diffmagic-df4bb5dd8ce65b15`. `precomputed_diffs.json` is byte-identical; `result.txt` per-file Novel/Unchanged counts are identical (437/240 and 234/436); `diff_components.json` is equal ignoring numeric ids; `diff_nodes.json` is equal ignoring ids and node order. `lhs.json`/`rhs.json`/`log.txt` differ only in JDT numeric `uniqueId` values (nondeterministic across runs: two consecutive runs of the same upload differ in 88 of 458 ids) and workspace path strings in the log.
- Note: `/api/runs/{id}/results` and `/manifest` are MCP resources, not HTTP GET routes, so `serve` answers them with its generic 400 page; unchanged by LIN-11.
**Consequence:** Phase 3's end-to-end exit gate is met for a files-mode upload on a branch-built image, and an upload reproduces an ordinary repository run's report for the same inputs. ZIP mode is implemented but was not part of this verification.
