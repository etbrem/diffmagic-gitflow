# LIN-19 — Phase 1 filesystem isolation (multi-run pipeline)

**Status:** follow-up on `etbrem3/lin-19-multi-run-pipeline` (queue concurrency still deferred).

**Follow-up agent (this pass):** same Cursor session (`bc-e0590402`); branch HEAD before commit `90dc891` → additive crash-safe lock commit.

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

P-007/P-008 keep **env-first** paths with legacy fallbacks unchanged. `instrumentation/tests/test-p007-consumer-paths.sh` clones pinned upstream SHAs, runs `apply-patches.sh --require-ready`, and executes:

- Python `_dm_files_base()` with `FILES_DIR` set and with both env vars unset (legacy layout).
- Patched `diffmagic.sh` with stub `difft` and legacy `$BASE_PATH/Files`.
- **Java:** `mvn -DskipTests compile`, then `MainFilesBaseProbe.java` calling real `Main.filesBaseDir()` via reflection.
- **Rust:** `rustc` excerpt of patched `diffmagic_files_json` (not a mirrored probe).

## Directory lock protocol (`scripts/diffmagic-directory-lock.sh`)

Shared by **staging** (`.lock-<artifact_name>/`) and **`--out`** (`.diffmagic-run.lock/`).

| Step | Semantics |
| --- | --- |
| Acquire | `mkdir <lockdir>`; on failure, **atomic stale reclaim** via `mv <lockdir> <lockdir>.reclaim.$pid.$rand` (single winner), `rm` trash, then `mkdir` again. |
| Owner metadata | `owner` (unique token), `started_epoch`, `pid`, then optional test pause (`DIFFMAGIC_*_LOCK_INIT_PAUSE_FILE`), then `ready`. |
| Incomplete init | No `started_epoch`: **never stale** until lock directory age ≥ `DIFFMAGIC_*_LOCK_INIT_GRACE_SEC` (default 30s) **and** owner PID is dead. Young mkdir-only locks are fail-closed for reclaim (live contender cannot steal). |
| Stale | Owner PID dead and (`ready` **or** age since `started_epoch` ≥ stale sec). Reclaim is **mv-aside only** (no `rm -rf` on contested lockdirs). |
| Release | `diffmagic_dir_lock_release_owned` removes the lockdir only when `owner` matches the acquirer's token. |

Staging waits on busy locks (`DIFFMAGIC_STAGING_LOCK_WAIT_SEC`, default 120s); `try_acquire` return codes are collected under `set +e` so the wait loop does not abort under `set -e`.

Docker `cmd_run` sets the EXIT trap and `RUN_OUT_LOCK_TOKEN` immediately after lock metadata is written, before `mktemp` workspace or materialization. Test hooks: `DIFFMAGIC_RUN_OUT_LOCK_HELD_NOTIFY`, `DIFFMAGIC_RUN_FAIL_AFTER_OUT_LOCK`.

## Queue

`docker/run_queue.py` remains **serial**.

## Evidence (executed on follow-up VM, no Docker rebuild)

| Command | Exit | Notes |
| --- | ---: | --- |
| `python3 scripts/test-diffmagic-directory-lock-mp.py` | 0 | mkdir-only pause, simultaneous acquire, multi-reclaimer stale, owner death at metadata boundary, wrong-token release denied |
| `python3 scripts/test-stage-diffmagic-artifact.py` | 0 | Paused init, stale recovery, concurrent identical-input staging |
| `bash scripts/test-entrypoint-out-collision.sh` | 0 | Barrier on `DIFFMAGIC_RUN_OUT_LOCK_HELD_NOTIFY`; `unzip -t` on holder zip; fail-after-lock recovery |
| `bash instrumentation/tests/test-p007-consumer-paths.sh` | 0 | Real Main / `diffmagic_files_json` paths |
| `bash scripts/test-pipeline-filesystem-isolation.sh` | 0 | |
| `bash scripts/test-diffmagic-pipeline-offline.sh` | 0 | |
| `bash instrumentation/tests/test-patch-tooling.sh` | 0 | |
| `python3 instrumentation/scripts/validate-patches.py --manifest instrumentation/manifest.json --patches-root instrumentation --require-ready` | 0 | P-001–P-008 ready |

## Sole-writer check

Before edits: `git fetch origin etbrem3/lin-19-multi-run-pipeline` → HEAD `90dc89186939e4962d0a8c72ad788f0cf2fac880`. Cloud agent list showed another LIN-19-named agent **RUNNING** on a different workspace registration (`bc-6585ed80`, AgentControlCenter); no concurrent push to this branch during this pass.

## Limitations

- GitHub Actions `run-diffmagic.yml` still uses workspace-global `Files/` (out of scope).
- No full Docker image rebuild or in-image overlapping `diffmagic run` smoke in this milestone.
- Shared Git/Maven/Python/toolchain caches are not isolated between concurrent runs.
- Phase 2 queue concurrency remains deferred.