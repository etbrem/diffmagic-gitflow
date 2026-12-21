# Changed-file materialization: clone-backed vs API-backed

**Status: IMPLEMENTED (branch `feat/api-materializer`, PR pending; tracked in GitHub issue #36).**

Implementation summary:
- `scripts/materialize-public-api.py` — API-backed materializer (same CLI, `lhs/`/`rhs/` layout and provenance JSON as the Git script). Uses GitHub Compare API JSON + per-level Git Trees (for file modes) + raw file downloads by full SHA. Refuses to emit partial trees: non-linear/diverged comparisons, base SHA != before, >=300 files, >250 commits, truncated trees, blob-SHA mismatch, unsafe paths (removes `lhs/`/`rhs/` and exits 1).
- `scripts/materialize-public.py` — dispatcher (`--backend auto|api|git`, env `DIFFMAGIC_MATERIALIZER`, default `auto`). `auto` tries API first; if API fails closed it cleans any partial output, records `api_error`, and falls back to Git. `api` and `git` are explicit single-backend modes.
- `scripts/materialize-public-git.py` — unchanged behavior, provenance gains `"backend": "git"`.
- `docker/entrypoint.sh` calls `materialize-public.py`; `docker/Dockerfile` chmods both new scripts.
- `GITHUB_TOKEN`/`GH_TOKEN` is optional: when set it is sent as Bearer to the GitHub API; raw downloads are anonymous. Never written to provenance.
- Offline tests: `scripts/test-materialize-public-api.py` (13 tests) and `scripts/test-materialize.py` (14 tests) pass in the diffmagic container. Live inline comparison of 639d0e1e..7b13d42 (etbrem/diffmagic-gitflow) produced byte-identical `lhs/`/`rhs/` trees and equal statistics from both backends.
- Multi-pair benchmark from issue #36 acceptance plan is still open.

## Question and conclusion

The Docker `run` path does not check out the complete consumer repository into a working tree, but it does create and maintain a Git clone/cache to obtain the requested revisions and changed-file contents.

The current implementation is therefore best described as **a filtered, clone-backed changed-file materializer**:

- `docker/entrypoint.sh` calls `scripts/materialize-public-git.py` before the analysis pipeline.
- `ensure_clone()` runs `git clone --filter=blob:none` when the cache is absent, then `git fetch --tags origin`.
- This is a partial clone: Git metadata and commit/tree objects are available, while file blobs are deferred. The materializer does not check out the entire consumer repository.
- It resolves the supplied before/after SHAs, runs `git diff --name-status -M`, checks each side's file mode with `git ls-tree`, and exports regular-file blobs with `git show COMMIT:PATH`.
- Consequently, the LHS/RHS input trees contain changed regular files, not the full repository. Changed blobs are fetched as needed by Git.

The downstream `scripts/diffmagic-pipeline.sh` consumes the same `FILES_DIR/lhs` and `FILES_DIR/rhs` directories. It runs the Maven/Java analysis and artifact staging; it does not need the consumer repository's Git history.

## Current code path

1. `docker/entrypoint.sh:cmd_run` creates a per-run workspace and starts the `materialize` timing step.
2. It invokes `scripts/materialize-public-git.py` with `--source-repository`, `--before`, `--after`, `--output-root`, and `--cache-root`.
3. The materializer reuses `/cache/repos/OWNER/REPO` when present or creates the filtered clone; it fetches tags and resolves both revisions.
4. `git diff --name-status -M` identifies changed paths. Rename records preserve the old and new paths. Added files have no LHS copy; deleted files have no RHS copy.
5. Only Git regular-file modes `100644` and `100755` are exported. Other modes (for example symlinks/submodules) are skipped and counted.
6. It writes the selected files under `lhs/` and `rhs/`, and emits materialization provenance/statistics as JSON.
7. The entrypoint exports `FILES_DIR` and `MATERIALIZATION_FILE` and calls `scripts/diffmagic-pipeline.sh`.

Relevant implementation files:
- [scripts/materialize-public-git.py](../../../../scripts/materialize-public-git.py)
- [docker/entrypoint.sh](../../../../docker/entrypoint.sh)
- [scripts/diffmagic-pipeline.sh](../../../../scripts/diffmagic-pipeline.sh)
- [docker/API.md](../../../../docker/API.md)

The API documentation's source-file viewer fallback is a separate concern: it tries the local Git cache first and can fetch an individual source file from GitHub at a pinned revision. It does not change how the run materializer acquires LHS/RHS inputs.

## Implemented alternative: GitHub API + raw file downloads

The key observation is that Diffmagic's pipeline boundary is already two directory trees. If the materializer can produce those trees directly, the consumer repository clone and Git-history cache are not inherently required for a run.

Flow:

1. Accept the same `OWNER/REPO`, `before`, and `after` inputs as today.
2. Query GitHub's structured Compare API for the exact before/after pair (rather than parsing a textual `.diff` response).
3. Use the returned changed-file metadata to determine each old/new path and status.
4. Download the before and after file versions by immutable full commit SHA from `raw.githubusercontent.com` (or use the API's validated raw download URLs where appropriate).
5. Populate the same `FILES_DIR/lhs` and `FILES_DIR/rhs` paths.
6. Emit the same materialization statistics/provenance contract and leave the downstream pipeline untouched.

This supports arbitrary before/after pairs. A commit-only convenience input can first fetch commit metadata and use its first parent SHA, but should not rely on a raw URL containing the symbolic `SHA^` expression.

### Why structured JSON instead of parsing `.diff`

The proposed Python prototype downloads `commit_url + ".diff"` and extracts paths from lines matching `diff --git a/... b/...`. This is a useful proof of concept, but it is not a robust production metadata format:

- Git diff path quoting/escaping makes line parsing fragile for unusual filenames.
- Rename paths are not necessarily equal.
- The Compare API provides structured status/path metadata, including `previous_filename` for renames.
- A structured response makes additions, deletions, renames and file-level metadata explicit.

### Required correctness and hardening

- **Preserve the current file-selection contract.** The current materializer exports every changed regular file, not only `.java` files. The prototype's Java-only filter would silently change behavior unless explicitly intended and validated.
- **Adds/deletes:** only download the side on which the file exists.
- **Renames:** use old path for LHS and new path for RHS; do not assert that both paths match.
- **Copies and other statuses:** define and test their mapping rather than assuming all paths are identical.
- **Immutable revisions:** resolve and use full commit SHAs. For commit-only input, obtain the first parent from commit metadata.
- **Path safety:** validate repository-relative paths (reject absolute paths, traversal components, NULs and platform separators) before writing beneath LHS/RHS.
- **HTTP behavior:** set timeouts; distinguish not-found/permission/rate-limit/server errors; retry transient failures with bounded backoff; verify successful downloads and expected response bodies.
- **Fail closed:** do not silently continue when a required before/after file cannot be downloaded. Distinguish an expected missing side (add/delete) from an unexpected fetch failure.
- **API limits and completeness:** investigate Compare API pagination/file-count behavior and detect incomplete or truncated file lists. Do not silently run on a partial changed-file set. Define an explicit fallback or a clear failure path for oversized comparisons.
- **Concurrency:** use bounded parallel downloads and connection reuse; tune from measurements rather than assuming maximum concurrency is best.
- **Provenance:** record source repo, full before/after SHAs, statuses, old/new paths, counts, byte totals, and which backend produced the files. Never record credentials.

## Recommendation

Treat this as a materializer-backend change, not a pipeline redesign:

- Keep the `FILES_DIR/lhs` + `FILES_DIR/rhs` contract unchanged.
- Keep the current Git-backed materializer available as a fallback during rollout.
- An API-backed materializer is implemented behind the same entrypoint contract; `auto` is the default and falls back to Git on API failure, while explicit `api`/`git` modes remain available.

The proposed API path can eliminate clone/fetch/history acquisition for a run, but it does not eliminate the need to retrieve the changed file contents themselves.

## Benchmark and acceptance plan

Run both backends against the same representative set of 10–20 public-repository before/after pairs, including:

- ordinary modifications;
- additions and deletions;
- renames (including path changes);
- nested paths and filenames requiring URL/path escaping;
- non-Java changed files;
- large comparisons near API response limits;
- files with unusual encodings or binary content, if the pipeline contract permits them.

For every pair, compare the resulting LHS/RHS directory trees byte-for-byte and compare the materialization manifest. Record:

| Metric | Purpose |
|---|---|
| End-to-end materialization duration | Determines whether API mode is actually faster |
| Request count and HTTP status distribution | Exposes API overhead and throttling |
| Bytes transferred | Measures network cost |
| LHS/RHS file counts and byte totals | Detects incomplete materialization |
| Tree/content equivalence | Correctness gate |
| Failure/retry behavior | Reliability under transient errors and API limits |
| Warm vs cold behavior | Separates clone-cache reuse from direct API acquisition |

Acceptance criteria:
1. Exact LHS/RHS content equivalence for all supported test pairs.
2. No silent partial results for API pagination, limits, missing files or HTTP errors.
3. Correct rename/add/delete behavior and preservation of the existing all-regular-files selection.
4. Stable provenance and unchanged downstream pipeline/artifact behavior.
5. Measured evidence that API mode improves the relevant cold/warm latency or operational cost enough to justify the change.
6. A documented fallback strategy for comparisons the API backend cannot safely materialize.

## Prototype review notes

The supplied prototype demonstrates the basic idea but is not production-ready as written:

- `get_patch()` + `get_files()` parses textual diff output instead of structured Compare API JSON.
- `assert m[1] == m[2]` rejects renames rather than mapping their old/new paths.
- Filtering to `.java` files differs from the current all-regular-files behavior.
- Raw URLs using `SHA^` are not a reliable substitute for resolving the parent SHA explicitly.
- Broad `except:` handlers print and continue, which can create incomplete LHS/RHS trees that look like successful runs.
- The code should validate the commit URL/repository identity, normalize and validate paths, use explicit request timeouts, distinguish HTTP errors, retry transient failures, and verify each download.
- Directory creation should be idempotent and output writes should remain contained within the run's LHS/RHS roots.

## Scope boundary

This investigation does **not** authorize or imply changes to Diffmagic's Java/JDT algorithm, Difftastic behavior, report schema, Docker image, API authentication, or GitHub Actions workflow. The immediate implementation target, if approved, is only the Docker run materialization backend and its tests.
