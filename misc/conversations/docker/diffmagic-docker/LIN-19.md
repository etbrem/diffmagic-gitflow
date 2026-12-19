# LIN-19 — Phase 1 filesystem isolation (multi-run pipeline)

**Status:** follow-up on `etbrem3/lin-19-multi-run-pipeline` (queue concurrency deferred).

**Branch HEAD:** `8fee341` → flock remediation commit (same Cursor session as `8fee341`).

## Race-safe lock protocol

Directory `mkdir` + `mv` reclamation was replaced with **kernel advisory `flock` on persistent files**:

| Lock | Path | FD | Lifecycle |
| --- | --- | ---: | --- |
| Docker `--out` | `$out/.diffmagic-run.flock` | 8 | Created once with `>>` if missing; **never unlinked** while a run may hold it. Released on `flock -u` / process exit (EXIT trap). |
| Artifact publish | `$STAGING_PARENT/.publish-<artifact_name>.flock` | 9 | Same persistence rule; held only across publish critical section. |

**Why this is race-safe:** ownership is the open file description + exclusive flock. Competing processes block or fail `flock -n` on the **same inode**; there is no check-then-rename window. Process death (including `SIGKILL`) closes the fd and releases the kernel lock without stale-directory logic or age/grace heuristics.

**Docker `cmd_run` ordering:** after `flock -n` succeeds, the EXIT trap and `RUN_OUT_FLOCK_OWNED` are registered **before** `now_ms`, pause hooks, workspace `mktemp`, or materialization. Test hooks: `DIFFMAGIC_RUN_FAIL_AFTER_OUT_LOCK`, `DIFFMAGIC_RUN_FAIL_AFTER_WORKSPACE`, `DIFFMAGIC_RUN_FAIL_AFTER_MATERIALIZE`.

**Legacy migration:** prior `.diffmagic-run.lock/` and `.lock-<artifact>/` **directories** are best-effort `rm -rf` on acquire paths only; they are not read for ownership. Existing flock files are reused (same inode).

## Path contract (unchanged)

Per-run `FILES_DIR` / `DIFFMAGIC_FILES_DIR` / `STAGING_PARENT`; P-007/P-008 env-first consumers with legacy fallbacks.

## Queue

Serial (`docker/run_queue.py`).

## Evidence (executed on VM, no Docker rebuild)

| Command | Exit |
| --- | ---: |
| `python3 scripts/test-diffmagic-directory-lock-mp.py` | 0 |
| `python3 scripts/test-stage-diffmagic-artifact.py` | 0 |
| `bash scripts/test-entrypoint-out-collision.sh` | 0 |
| `bash instrumentation/tests/test-p007-consumer-paths.sh` | 0 |
| `bash scripts/test-pipeline-filesystem-isolation.sh` | 0 |
| `bash scripts/test-diffmagic-pipeline-offline.sh` | 0 |
| `bash instrumentation/tests/test-patch-tooling.sh` | 0 |
| `python3 instrumentation/scripts/validate-patches.py --require-ready` | 0 |

Focused tests include: flock pause longer than former init grace (all challengers denied), simultaneous acquire (one winner), owner death, interleave barrier (no steal while holder lives), entrypoint two-run barrier on `DIFFMAGIC_RUN_OUT_LOCK_HELD_NOTIFY`, `unzip -t`, `timings.json` JSON/schema checks, fault injection after flock / workspace / materialize with recovery acquire.

## Writer exclusivity

Fetched `origin/etbrem3/lin-19-multi-run-pipeline` at `8fee3415170f604060de1e290119fe8cda268294` before edits; no other push to this branch during the pass.

## Limitations

- Requires Linux `flock` (entrypoint image assumption).
- Legacy directory locks are dropped but not migrated into flock metadata.
- Shared Git/Maven/Python caches still not isolated; Actions workflow global `Files/` out of scope.