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
