# LIN-19 — Phase 1 filesystem isolation (multi-run pipeline)

**Status:** remediation on `etbrem3/lin-19-multi-run-pipeline` after independent review (queue concurrency still deferred).

**Remediation agent:** https://cursor.com/agents/bc-e1ae1cd4-0802-5d29-a6d7-0270422b2fb6 (Composer 2.5 Standard, cloudenv).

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
- A small Java `FilesDirProbe` mirroring `Main.filesBaseDir()` (env + legacy) and a Rust harness mirroring `diffmagic_files_json()` env + Technion default path.

**Note:** Full `mvn exec:java` on patched `Main.java` is not run in this milestone (heavy JDT toolchain); Java coverage is apply-patches plus the `filesBaseDir()` probe.

## Staging lock (identical inputs, same `STAGING_PARENT`)

`stage-diffmagic-artifact.sh` builds in a private temp dir, then publishes under `.lock-<artifact_name>/` with `pid` + `started_epoch`. Waiters steal **stale** locks (dead owner or age > `DIFFMAGIC_STAGING_LOCK_STALE_SEC`, default 60s) and time out after `DIFFMAGIC_STAGING_LOCK_WAIT_SEC` (default 120s). Release uses `rm -rf` on the lock directory so pid metadata cannot leave a stuck mutex.

## Docker `run` output directory collision

`cmd_run` acquires `$out/.diffmagic-run.lock` (mkdir) before materialize/package. A second concurrent `diffmagic run --out DIR` exits with a clear diagnostic. Workspace roots use `mktemp -d "$WORKSPACE_ROOT/run.XXXXXX"` instead of `run-$$` + `mkdir -p`.

## Global symlinks

`diffmagic-pipeline.sh` skips Technion symlink refresh when a per-run `FILES_DIR` is set (`DIFFMAGIC_SKIP_TECHNION_SYMLINK` or env dirs differ from shared `Files`).

## Queue

`docker/run_queue.py` remains **serial**. No queue concurrency in this remediation.

## Evidence (executed on remediation VM, no Docker rebuild)

| Command | Exit |
| --- | ---: |
| `bash scripts/test-pipeline-filesystem-isolation.sh` | 0 |
| `bash scripts/test-entrypoint-out-collision.sh` | 0 |
| `python3 scripts/test-stage-diffmagic-artifact.py` | 0 |
| `bash instrumentation/tests/test-patch-tooling.sh` | 0 |
| `bash instrumentation/tests/test-p007-consumer-paths.sh` | 0 |
| `bash scripts/test-diffmagic-pipeline-offline.sh` | 0 |
| `python3 instrumentation/scripts/validate-patches.py --manifest instrumentation/manifest.json --patches-root instrumentation --require-ready` | 0 |

### Acceptance gaps closed

| Gap | Closure |
| --- | --- |
| A. Overlap + failure isolation | Scenario 1: barrier-proved overlap; scenario 2: failing run cleanup while sibling blocked at mvn, sentinels intact, sibling completes. |
| B. Consumer path propagation | `test-p007-consumer-paths.sh` on fresh pinned clones + legacy fallback tests. |
| C. Staging lock / crash | Stale lock steal + wait timeout; tests for stale recovery and concurrent identical-input staging. |
| D. `--out` collision | mkdir lock in `entrypoint.sh` + `test-entrypoint-out-collision.sh`. |
| E. Workspace lifecycle | `mktemp -d` run workspace (narrow). |

## Limitations (unchanged / explicit)

- GitHub Actions `run-diffmagic.yml` still uses workspace-global `Files/` (out of scope).
- No full Docker image rebuild or overlapping `diffmagic run` in image in this milestone.
- **Git materializer cache** (`DIFFMAGIC_REPO_CACHE`), **shared Maven** (`~/.m2`), **shared Python site-packages**, and **shared toolchain binaries** are not isolated between concurrent runs; only per-run `FILES_DIR` / `STAGING_PARENT` and output locks are proven here.
- Phase 2 queue concurrency remains blocked until image-level overlap is in scope.