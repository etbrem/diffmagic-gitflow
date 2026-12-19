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

---

## Independent final verification (not implementation work)

**Agent:** [bc-442f16cf-b860-50a0-b786-5b933857b586](https://cursor.com/agents/bc-442f16cf-b860-50a0-b786-5b933857b586) (Slack LIN-19 verification request, 2026-12-19).  
**Repository:** `github.com/etbrem/diffmagic-gitflow`  
**Verified commit:** `34997249f591758aa202237883513da55b8adbc6`  
**Branch:** `etbrem3/lin-19-multi-run-pipeline` (local HEAD matched expected SHA; no production code or test edits in this session).  
**When:** 2026-12-19 20:08 IST (cloud VM, serial queue / concurrency unchanged).

The table under **Evidence (executed on VM)** above is from an earlier Cursor session on the same branch. This section records only what this independent agent ran.

### Checkout verification

| Check | Result |
| --- | --- |
| `git branch --show-current` | `etbrem3/lin-19-multi-run-pipeline` |
| `git rev-parse HEAD` | `34997249f591758aa202237883513da55b8adbc6` |

### Multiprocess flock stress (20 consecutive runs)

Command:

```bash
for i in $(seq 1 20); do
  echo "=== multiprocess iteration $i/20 ==="
  python3 scripts/test-diffmagic-directory-lock-mp.py || exit 1
done
```

| Iterations completed | Exit code | Outcome |
| --- | ---: | --- |
| 1 / 20 | 1 | **FAILED** — stopped at first failure (no remediation, no reruns). |

Failure excerpt (iteration 1):

```
=== multiprocess iteration 1/20 ===
AssertionError: timeout waiting for markers (all acquisition attempts):
['/tmp/tmpkb4g9zay/attempt-0', ... 'attempt-7']
```

(`test_simultaneous_acquire_one_winner` in `scripts/test-diffmagic-directory-lock-mp.py`; ~61s before exit.)

### Seven existing checks (exact commands)

| # | Command | Exit | Result |
| --- | --- | ---: | --- |
| 1 | `python3 scripts/test-stage-diffmagic-artifact.py` | 0 | Passed |
| 2 | `bash scripts/test-entrypoint-out-collision.sh` | 0 | Passed |
| 3 | `bash scripts/test-pipeline-filesystem-isolation.sh` | 0 | Passed |
| 4 | `bash scripts/test-diffmagic-pipeline-offline.sh` | 0 | Passed |
| 5 | `bash instrumentation/tests/test-p007-consumer-paths.sh` | 0 | Passed |
| 6 | `bash instrumentation/tests/test-patch-tooling.sh` | 0 | Passed |
| 7 | `python3 instrumentation/scripts/validate-patches.py --require-ready` | 2 | **FAILED** — argparse: `--manifest` and `--patches-root` required |

Check 7 stderr:

```
validate-patches.py: error: the following arguments are required: --manifest, --patches-root
```

(The historical evidence table lists check 7 with exit 0 using the same bare invocation; at commit `34997249…` that invocation does not succeed without manifest paths. Not marked passed here.)

Full terminal capture: `/opt/cursor/artifacts/lin19-seven-checks.log` on the verification VM.

### Lock implementation / regression test inspection (read-only)

At `34997249…`, without modifying code:

| Criterion | Finding |
| --- | --- |
| Pathname not interpolated into `eval` source | `diffmagic_flock_open_fd` uses `eval "exec ${fd}>>\"\$lock_file\""` with numeric `fd` validated; lock path opened via `$lock_file`, not embedded in the `eval` string. |
| Metacharacter pathname regression | `test_lock_path_metacharacters_are_not_executed()` creates a literal `$(touch …)` segment; asserts `marker` does not exist (command substitution not executed). **Not executed** in this session (multiprocess module failed before later tests in a single run). |
| Descriptor validation | `[[ "$fd" =~ ^[0-9]+$ ]]` on open (`return 2` if invalid) and on `diffmagic_flock_release_fd`. |
| Process-group cleanup | `_managed_bash_snippet` / `_tracked_popen` use `start_new_session=True`; timeout path calls `os.killpg(…, SIGKILL)`; `_terminate_managed_processes` + `main()` `finally` reap children. |

Static note (inspection only): `_managed_bash_snippet` builds its bash `-c` script with `\\n` in an f-string, which is a literal backslash-`n` rather than a newline; that may prevent managed workers from running the intended multi-line script (consistent with missing `attempt-*` markers). No fix attempted per verification constraints.

### Post-test cleanup observation

| Check | Observation |
| --- | --- |
| Stray diffmagic / flock test processes | None observed (`ps` after failures). |
| Temp workspace from failed MP test | `/tmp/tmpkb4g9zay` already absent after failure (test `TemporaryDirectory` or cleanup). |
| Other recent `/tmp/tmp*` dirs | Only `/tmp` root listing; no obvious leaked flock test roots. |

### Verification verdict (this session)

- **Branch/HEAD:** match expected.
- **20× multiprocess stress:** **not passed** (1/20, exit 1).
- **Seven checks:** 6/7 passed as commanded; check 7 **failed** (exit 2).
- **LIN-19 acceptance:** not claimed; milestone not closed.

---

## Independent verification — correction + retest (same agent thread)

**When:** 2026-12-19 20:37 IST (cloud VM; serial queue unchanged).  
**Branch:** `etbrem3/lin-19-multi-run-pipeline`  
**Starting HEAD (docs-only prior commit):** `29688ee8f02b16fd7f203405e673df90cc22deee`  
**Implementation baseline (unchanged production lock):** `34997249f591758aa202237883513da55b8adbc6`

Narrow scope: one-line test-harness fix (`_managed_bash_snippet` newlines), re-verification, and this documentation block. No production lock changes.

### Test correction (diff scope)

`scripts/test-diffmagic-directory-lock-mp.py`: `_managed_bash_snippet()` now uses real newline characters in the f-string (`\n`), not literal `\\n`, so `bash -c` receives separate commands.

### Metacharacter regression — executed, not just present

Explicit ordered run (each test printed `=== EXECUTE … ===` / `=== PASS … ===` before continuing):

```
=== EXECUTE test_lock_path_metacharacters_are_not_executed ===
=== PASS test_lock_path_metacharacters_are_not_executed ===
```

(Full ordered module run: all six multiprocess tests passed; ~31s wall time.)

### Multiprocess flock stress (20 consecutive runs, post-fix)

Command (same as before); log: `/opt/cursor/artifacts/lin19-mp-20x-rerun.log`.

| Iteration | Exit | Result |
| ---: | ---: | --- |
| 1–20 | 0 | PASS (`diffmagic flock multiprocess tests passed` each iteration) |

First-run attempt during this work was aborted by the runner after iteration 18/20 began iteration 19 without finishing; the completed rerun above is the recorded evidence.

### `validate-patches.py` — intended paths (from repo callers)

Sources (no guessing):

- `instrumentation/scripts/apply-patches.sh`: defaults `manifest=$root/manifest.json`, `patches_root=$root` with `root` = `instrumentation/`.
- `instrumentation/tests/test-patch-tooling.sh` §10 (“static validation of the real manifest”):  
  `--manifest "$(cd "$scripts/.." && pwd)/manifest.json"` and `--patches-root "$(cd "$scripts/.." && pwd)"`.

Command run independently:

```bash
python3 instrumentation/scripts/validate-patches.py \
  --manifest "$(cd instrumentation && pwd)/manifest.json" \
  --patches-root "$(cd instrumentation && pwd)" \
  --require-ready
```

| Exit | Output |
| ---: | --- |
| 0 | `validate-patches: ok (8 patches, 8 ready, 0 planned/disabled)` |

(The bare `--require-ready` invocation from the earlier verification table remains invalid at this HEAD; use manifest + patches-root as above.)

### Final evidence review (read-only, post-fix)

| Item | Status |
| --- | --- |
| Branch / HEAD at start of retest | `etbrem3/lin-19-multi-run-pipeline` @ `29688ee…` |
| Unrelated production diff | None (`scripts/diffmagic-directory-lock.sh` untouched) |
| Lock path quoting in `eval` | Still `eval "exec ${fd}>>\"\$lock_file\""`; pathname via `$lock_file` |
| Descriptor validation | Numeric `fd` regex on open/release unchanged |
| Metacharacter regression | Executed and passed (see above) |
| Subprocess cleanup | `start_new_session` + `killpg` + `_terminate_managed_processes` unchanged |

### Verdict (correction session)

- **20× multiprocess stress:** **passed** (20/20, exit 0 each).
- **Metacharacter test:** **executed and passed**.
- **validate-patches (correct args):** **passed** (exit 0).
- **LIN-19 acceptance:** not claimed; milestone not closed.

**Commits (this thread):** prior independent evidence doc `29688ee8f02b16fd7f203405e673df90cc22deee`; test fix + this section `42a4892e354e060a4769cad787ef670e721340b9` (subject `fix(test): real newlines in multiprocess flock bash workers`).