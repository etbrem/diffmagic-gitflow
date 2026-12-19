# LIN-19 — Phase 1 filesystem isolation (multi-run pipeline)

**Status:** implemented on `etbrem3/lin-19-multi-run-pipeline` (queue concurrency deferred).

## Problem

Docker `diffmagic run` allocated a per-run workspace (`workspace/run-$$`) but materialized inputs and pipeline outputs under the shared tree `Diffmagic/difftastic_for_diffmagic/Files`. Concurrent runs would clobber the seven canonical outputs, `lhs/` / `rhs/`, and artifact staging for identical input hashes.

## Path contract

| Variable | Scope | Meaning |
| --- | --- | --- |
| `FILES_DIR` | Run | Absolute path to the run's Files root (`lhs/`, `rhs/`, seven outputs). |
| `DIFFMAGIC_FILES_DIR` | Run | Same as `FILES_DIR`; propagated to Java, shell, Rust, and Python consumers. |
| `STAGING_PARENT` | Run | Private staging directory (unchanged naming: `$staging_parent/<artifact_name>/`). |

Docker entrypoint sets `files="$work/Files"`, exports both `FILES_DIR` and `DIFFMAGIC_FILES_DIR`, and keeps `STAGING_PARENT="$work/staging"`.

## Consumer overrides (pinned patches P-007 / P-008)

After LIN-12 instrumentation patches (P-001–P-006), P-007/P-008 add **env-first** paths with legacy fallbacks:

- **Java** (`Main.java`): `filesBaseDir()` reads `DIFFMAGIC_FILES_DIR` / `FILES_DIR`, else `../../difftastic/Files/`.
- **Shell** (`diffmagic.sh`): `FILES_ROOT` from env, else `$BASE_PATH/Files`.
- **Rust** (`src/main.rs`): `diffmagic_files_json()` for `lhs.json` / `rhs.json`, else Technion mount path.
- **Python** (`novel_components.py`, `precompute_diffs.py`): `_dm_files_base()` with the same env keys.

Instrumentation manifest pins, checksums, allowlists, and `apply-patches.sh` fail-closed behavior are unchanged.

## Staging race (identical inputs)

`stage-diffmagic-artifact.sh` builds in a private temp dir under `STAGING_PARENT`, then publishes to `$STAGING_PARENT/<artifact_name>` under a per-name `mkdir` lock. Deterministic `artifact_name` and manifest schema are unchanged.

## Global symlinks

`diffmagic-pipeline.sh` no longer rewrites the Technion compatibility symlink on every run when a per-run `FILES_DIR` is set (`DIFFMAGIC_SKIP_TECHNION_SYMLINK` or env dirs ≠ shared `Files`). Image-level `difftastic` → `difftastic_for_diffmagic` symlink is created once if missing.

## Queue

`docker/run_queue.py` remains **serial** (one worker). Enabling concurrent queue workers is explicitly out of scope until overlap tests pass in CI/image builds.

## Evidence (executed on cloud agent VM)

```text
bash scripts/test-diffmagic-pipeline-offline.sh          # exit 0
bash scripts/test-pipeline-filesystem-isolation.sh         # exit 0 (barrier overlap)
bash instrumentation/tests/test-patch-tooling.sh         # exit 0
python3 instrumentation/scripts/validate-patches.py ...  # ok (includes P-007, P-008)
```

## Limitations / follow-ups

- GitHub Actions `run-diffmagic.yml` still uses workspace-global `Files/`; Actions parity is a separate change.
- Full Docker image rebuild + end-to-end `diffmagic run` overlap is not executed in this milestone (no image build in scope).
- Phase 2: serial queue proof + worker pool only after image-level overlap tests.