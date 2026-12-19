# LIN-19 — Phase 1 filesystem isolation (multi-run pipeline)

**Status:** follow-up on `etbrem3/lin-19-multi-run-pipeline` (queue concurrency still deferred).

**Follow-up agent (this pass):** Composer 2.5 Standard cloud agent on HEAD `47ec6b98` → follow-up commit (artifact lock ownership, real consumer path tests, real entrypoint collision test).

## Problem

Docker `diffmagic run` allocated a per-run workspace but materialized inputs and pipeline outputs under the shared tree `Diffmagic/difftastic_for_diffmagic/Files`. Concurrent runs would clobber canonical outputs, `lhs/` / `rhs/`, and artifact staging for identical input hashes.

## Path contract

| Variable | Scope | Meaning |
| --- | --- | --- |
| `FILES_DIR` | Run | Absolute path to the run's Files root (`lhs/`, `rhs/`, seven outputs). |
| `DIFFMAGIC_FILES_DIR` | Run | Same as `FILES_DIR`; propagated to Java, shell, Rust, and Python consumers. |
| `STAGING_PARENT` | Run | Private staging directory (`$staging_parent/<artifact_name>/`). |

Docker entrypoint sets `files="$work/Files"`, exports both env vars, and uses `STAGING_PARENT="$work/staging"`.

## Consumer overrides (pinned patches P-007 / P-008)

P-007/P-008 keep **env-first** paths with legacy fallbacks unchanged from the implementation pass. `instrumentation/tests/test-p007-consumer-paths.sh` clones the **pinned upstream SHAs**, runs `apply-patches.sh --require-ready`, and executes:

- Python `_dm_files_base()` with `FILES_DIR` set and with both env vars unset (legacy `../difftastic/Files` layout).
- Patched `diffmagic.sh` with a stub `difft` into a private `FILES_DIR` and with legacy `$BASE_PATH/Files`.
- **Java:** `mvn -DskipTests compile` on the patched pinned tree, then `instrumentation/tests/MainFilesBaseProbe.java` calling the real private `Main.filesBaseDir()` via reflection (env + legacy `../../difftastic/Files` layout).
- **Rust:** `sed` excerpt of `fn diffmagic_files_json` from patched `src/main.rs` compiled with `rustc` (not a reimplemented probe); env + Technion default path.

**Note:** Full `mvn exec:java` / Difftastic binary syntax path is still not exercised here; path **selection** is what these tests cover.

## Staging lock (identical inputs, same `STAGING_PARENT`)

`stage-diffmagic-artifact.sh` builds in a private temp dir, then publishes under `.lock-<artifact_name>/` using an **ownership** sequence: `mkdir` → `started_epoch` + `pid` → optional test pause (`DIFFMAGIC_STAGING_LOCK_INIT_PAUSE_FILE`) → `ready`. A directory without `started_epoch` is never classified stale (fixes new-lock steal). Waiters steal only when the owner PID is dead and either `ready` is present or initialization age ≥ `DIFFMAGIC_STAGING_LOCK_STALE_SEC` (default 60s). Time out after `DIFFMAGIC_STAGING_LOCK_WAIT_SEC` (default 120s). Release uses `rm -rf` on the lock directory.

## Docker `run` output directory collision

`cmd_run` acquires `$out/.diffmagic-run.lock` with the same `started_epoch` / `pid` / `ready` ownership metadata as staging locks. A second concurrent `diffmagic run --out DIR` fails closed while the owner lives; **stale** locks (dead PID, `ready` set or init age ≥ `DIFFMAGIC_RUN_OUT_LOCK_STALE_SEC`, default 3600s) are removed and the run proceeds. Workspace roots use `mktemp -d "$WORKSPACE_ROOT/run.XXXXXX"`.

## Global symlinks

`diffmagic-pipeline.sh` skips Technion symlink refresh when a per-run `FILES_DIR` is set (`DIFFMAGIC_SKIP_TECHNION_SYMLINK` or env dirs differ from shared `Files`).

## Queue

`docker/run_queue.py` remains **serial**. No queue concurrency in this remediation.

## Evidence (executed on follow-up VM, no Docker rebuild)

| Command | Exit | Notes |
| --- | ---: | --- |
| `python3 scripts/test-stage-diffmagic-artifact.py` | 0 | Includes paused init + challenger timeout (no steal) |
| `bash scripts/test-entrypoint-out-collision.sh` | 0 | Real `docker/entrypoint.sh`; stub materialize/mvn only |
| `bash instrumentation/tests/test-p007-consumer-paths.sh` | 0 | Fresh pinned clones; `mvn compile` + `rustc` on patched sources |
| `bash scripts/test-pipeline-filesystem-isolation.sh` | 0 | Unchanged overlap scenario |
| `bash scripts/test-diffmagic-pipeline-offline.sh` | 0 | |
| `bash instrumentation/tests/test-patch-tooling.sh` | 0 | |
| `python3 instrumentation/scripts/validate-patches.py --manifest instrumentation/manifest.json --patches-root instrumentation --require-ready` | 0 | P-001–P-008 ready |

### Acceptance gaps closed

| Gap | Closure |
| --- | --- |
| A. Overlap + failure isolation | Scenario 1: barrier-proved overlap; scenario 2: failing run cleanup while sibling blocked at mvn, sentinels intact, sibling completes. |
| B. Consumer path propagation | `test-p007-consumer-paths.sh` on fresh pinned clones + legacy fallback tests. |
| C. Staging lock / crash | Ownership + `ready`; paused-init simultaneous acquisition test; stale recovery; concurrent identical-input staging. |
| D. `--out` collision | Live lock deny + stale recovery through real entrypoint; no duplicated lock helper in test. |
| E. Workspace lifecycle | `mktemp -d` run workspace (narrow). |

## Limitations (unchanged / explicit)

- GitHub Actions `run-diffmagic.yml` still uses workspace-global `Files/` (out of scope).
- No full Docker image rebuild or overlapping `diffmagic run` in image in this milestone.
- **Git materializer cache** (`DIFFMAGIC_REPO_CACHE`), **shared Maven** (`~/.m2`), **shared Python site-packages**, and **shared toolchain binaries** are not isolated between concurrent runs; only per-run `FILES_DIR` / `STAGING_PARENT` and output locks are proven here.
- Phase 2 queue concurrency remains blocked until image-level overlap is in scope.