# LIN-19 — Phase 1 filesystem isolation (multi-run pipeline)

**Branch:** `etbrem3/lin-19-multi-run-pipeline` (same Cursor session as `1b973ca`).

## Lock protocol (race-safe)

**Kernel `flock` on persistent files** — never unlink/recreate while contended; process death releases the kernel lock.

| Lock | Path |
| --- | --- |
| Docker `--out` | `$out/.diffmagic-run.flock` (fd 8) |
| Staging publish | `$STAGING_PARENT/.publish-<artifact_name>.flock` (fd 9) |

Acquisition is `open >>` (create if missing) + `flock -n`. No mkdir/mv reclamation, no grace/age stealing.

**Docker ordering:** non-blocking `flock` success → `RUN_OUT_FLOCK_OWNED` + EXIT trap → optional fail hooks → `now_ms` → workspace `mktemp` with immediate `RUN_WORK` assignment.

## Legacy directory locks (fail closed)

Pre-flock directory locks (`.diffmagic-run.lock/`, `.lock-<artifact>/`) are **not** removed automatically.

If a legacy directory exists, staging/`run --out` **refuses** flock acquisition and prints an operator diagnostic. Safe procedure:

1. Stop all old-version diffmagic processes and containers that may still use directory locks.
2. Confirm they are stopped (do not trust PID files or directory mtimes alone).
3. Manually remove the legacy directory.
4. Retry under the flock protocol.

## Deterministic tests (design)

| Test file | Highlights |
| --- | --- |
| `test-diffmagic-directory-lock-mp.py` | 31s+ live hold with file-barrier release; challengers denied while held; barrier interleave (no sleep sync); simultaneous post-release acquire (exactly one winner); legacy dir rejected unchanged |
| `test-stage-diffmagic-artifact.py` | Legacy `.lock-*` blocks staging; succeeds after manual removal |
| `test-entrypoint-out-collision.sh` | Legacy output dir blocks; dead-holder recovery; two-run barrier; seven outputs + manifest SHA-256 + ZIP contents; timings JSON; workspace residue check after `FAIL_AFTER_WORKSPACE`; injected failures after flock/workspace/materialize |

## Evidence (executed on VM)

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

Queue remains serial; P-001–P-008 unchanged.

## Limitations

- Linux `flock` required.
- Legacy directories must be operator-cleared; flock cannot prove old processes are gone.
- Shared caches / Actions global `Files/` still out of scope.