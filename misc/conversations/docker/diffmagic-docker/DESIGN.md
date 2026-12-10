# Docker design and investigation

Investigation date: 2026-12-10. Heads inspected: `main` `e3372c9`, `viewer/minimal-report` `af31aa0`. Source-level observations unless marked otherwise; nothing below has been run in a container.

## Target repository layout

Accepted in [D-005](DECISIONS.md#d-005--repository-directory-layout). Current `main` layout and the intended moves:

| Target | Comes from (today) |
|---|---|
| `docker/` | new: `Dockerfile`, entrypoint, local server |
| `app/` | `misc/conversations/engineering/diffmagic-gitflow/proof/` (viewer `*.mjs`, `viewer.js`, `index.html`, `auth/`, tests) |
| `scripts/` | `.github/scripts/` (`materialize.py`, `stage-diffmagic-artifact.sh` and their tests); later `diffmagic-pipeline.sh` |
| `.github/workflows/` | unchanged location |

Rules: own branch, `git mv` rather than delete, keep existing workflows working by updating referenced paths. Known references on `main` that a move must update:

- `run-diffmagic.yml`: restores the central support cache from `.diffmagic-central/.github/scripts/materialize.py` and `stage-diffmagic-artifact.sh`, checks they exist, and runs them.
- `install-diffmagic.yml`: `paths` triggers, central-support cache paths, test invocations, smoke tests, staging step.
- `validate-run-diffmagic.yml`: `paths` triggers on the three scripts.
- `proof/test-java-discovery.mjs` references `.github/scripts`.
- The viewer import graph inside `proof/` (relative module imports should survive a whole-directory move; verify).

Caveats:

- The `install-diffmagic.yml` smoke test asserts historical file names (e.g. `.github/scripts/materialize.py`) between two old commits (`5ab9e75`..`04a7dc8`). Those are paths in history; do not rewrite them.
- Consumer repositories pin the reusable workflow at a commit SHA; moving files on a later commit does not affect older pins.
- The `gh-pages` branch is a deployed copy of viewer files and differs from `proof/` in several files. Do not touch it.
- `templates/consumer-diffmagic.yml`, `pom.xml` and `misc/conversations/` are not part of D-005; leave them where they are unless I B says otherwise. The root `pom.xml` is the authoritative POM copied into the Java build.

## Where the reference code lives

- `main` (`e3372c9`): includes the merged PR #12 (merge `3ee2caa`) plus later runtime-cache optimizations (PR #14, #15). Its `run-diffmagic.yml` is cache-only: on a central-support, runtime-dependency or runtime-scripts cache miss it fails with "will not check out or fetch ...".
- `viewer/minimal-report` (`af31aa0`, PR #12 branch): its `run-diffmagic.yml` checks out the central support files at `job.workflow_sha` and downloads the three pinned runtime scripts with `curl`. It still restores the compiled Difftastic and Maven caches and fails on a miss. The brief cited `0a26499` (the Setup-panel commit); that commit is an ancestor of both branches and older than `af31aa0`.
- `.github/scripts/materialize.py`, `.github/scripts/stage-diffmagic-artifact.sh`, `pom.xml`: identical on both branches.
- Runtime image design (multi-stage Dockerfile, runtime-only payload): [INSTALLATION.md § Runtime image design](../../engineering/diffmagic-gitflow/INSTALLATION.md#runtime-image-design), with call-graph details in [§ Actual pipeline call graph](../../engineering/diffmagic-gitflow/INSTALLATION.md#actual-pipeline-call-graph-and-compatibility-constraints).
- Upstream sources: Java/Python [Bitroix1/diffmagic@aa35f25](https://github.com/Bitroix1/diffmagic/tree/aa35f2546c879a247102c7b7365a818cab32f572); customized Difftastic [peleghila/difftastic_for_diffmagic@c83b188](https://github.com/peleghila/difftastic_for_diffmagic/tree/c83b1885c57b4fa3ff568e78a789f1ec072904dd) (branch `diffmagic`).

**Default for the agent:** branch off `main`, and port from `viewer/minimal-report` only what is needed (its fetching of the pinned runtime scripts is the closest model for an image build).

## Toolchain

| Component | Pin / detail |
|---|---|
| Java | 21, Eclipse Temurin (artifact provenance shows Temurin 21.0.13.1) |
| Maven | the image built with Apache Maven 3.8.7 (provenance); root `pom.xml` compiles with `release` 21 |
| Java deps | Eclipse JDT Core 3.44.0, Gson 2.8.9, org.json 20231013 (root `pom.xml`) |
| Difftastic fork | `c83b188`, built with Rust 1.75.0 (cache key in the workflows) |
| Scripts | `diffmagic.sh` (Difftastic fork), `novel_components.py`, `precompute_diffs.py` (Java repo) |
| Python | networkx 2.8.8 (`install-diffmagic.yml`) |

Diffmagic never builds or compiles the consumer repository; it only parses the changed files. The image therefore needs no consumer toolchain.

## Hard constraints carried into the image

- **Hard-coded Difftastic path.** `difft/src/main.rs:848-849` at `c83b188` reads `/mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic/Files/{lhs,rhs}.json`. The workflows handle this with a symlink from `/mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic` to `$GITHUB_WORKSPACE/Diffmagic/difftastic`. The image can bake the same symlink in. Consequence: the path is global to the container, so run **one analysis per container at a time** (or only after patching the tool).
- **Fixed relative layout.** `Main.java` assumes cwd `Diffmagic/diffmagic/diffmagicmaven`: `BASE_DIR = ../../difftastic/Files/`; it calls `bash ../../difftastic/diffmagic.sh`, then `python ../../diffmagic/novel_components.py` and `python ../../diffmagic/precompute_diffs.py`. The Python scripts resolve `../difftastic/Files` from their own location. The `difftastic` → `difftastic_for_diffmagic` symlink is part of the layout. The Java code invokes the command `python`, so the image needs a `python` command (e.g. `python-is-python3`).
- **Actions-only environment.** `stage-diffmagic-artifact.sh` requires `GITHUB_OUTPUT` (`: "${GITHUB_OUTPUT:?GITHUB_OUTPUT is required}"`), defaults staging under `$GITHUB_WORKSPACE`, records `GITHUB_SHA`/`GITHUB_REF` as `gitflow_commit`/`gitflow_ref`, and builds a run URL from `GITHUB_SERVER_URL`/`GITHUB_REPOSITORY`/`GITHUB_RUN_ID`. Outside Actions these need fallbacks (write outputs to a file or stdout; record the image/source commit instead).
- **Exit codes are not proof.** Java logs subprocess failures as warnings and can exit 0; `diffmagic.sh` has no `set -e`. Validate each required output, as staging already does.
- **Known upstream limitations** (basename-keyed syntax maps, added/deleted files, empty Java sides) remain; see INSTALLATION.md.

## Input preparation

- `materialize.py` uses the GitHub REST API (and `raw.githubusercontent.com`) with an optional `GITHUB_TOKEN`/`GH_TOKEN`. Without a token the REST API allows 60 requests/hour, and the compare endpoint is capped: it refuses when `total_commits > 250` or `len(files) >= 300`.
- **Proposed (P-002):** `git clone` the public repo into a cache (`/cache/repos`) and compute changed paths with `git diff --name-status -M <before> <after>`, then export the old version of each changed path to `Files/lhs` and the new version to `Files/rhs` with `git show <rev>:<path>`. No API quota, no 300-file cap. Keep the materializer's safety rules: regular files only (skip symlinks/submodules), safe relative paths, preserve relative paths. Whether to reproduce the empty-file workaround for added/deleted sides (engineering D-004) is undecided.
- Also accept two local directories (`lhs`/`rhs`) and local repository paths mounted into the container.

## Artifact layout

Produced by `stage-diffmagic-artifact.sh` (checked against a Kafka example artifact):

```
<artifact_name>/
  manifest.json          schema_version 2; identity (sha256 of input-diff.patch), input_references,
                         source_revisions {gitflow_commit, gitflow_ref, difftastic_source_sha, java_source_sha},
                         file_checksums_sha256
  provenance.txt         source revisions, cache hits, toolchain versions
  input-diff.patch       GNU diff -r -u -N -a lhs rhs, mtime suffixes stripped
  outputs/               lhs.json rhs.json result.txt log.txt
                         diff_components.json diff_nodes.json precomputed_diffs.json   (7 outputs)
```

The artifact does **not** contain the `lhs/`/`rhs/` source trees; `input-diff.patch` holds only the changed hunks. The Docker output should keep this layout so the existing viewer can read it. The artifact name is `<prefix>-<sha256(input-diff.patch)[:16]>`.

## Viewer local mode

- Viewer entry `startViewer(token)` throws "GitHub authorization is missing." when no token is given; `index.html` links to `auth/` ("Sign in with GitHub").
- Offline path already exists: `buildReportFromLocalZip` (`proof/viewer-artifact.mjs`) calls `verifyArtifactOffline` (`proof/viewer-core.mjs`), which checks manifest schema 2 and every SHA-256 in `file_checksums_sha256`. But `loadZip` in `viewer.js` first resolves an optional repository hint through `client.apiJson`, i.e. via GitHub.
- Source context for components (`fetchSourceFile`, GitHub Contents API) depends on GitHub; on gh-pages there is a fallback to the manifest's source repository.
- **Proposed (P-003):** a small data-source interface with two adapters: the existing GitHub one, and a local one that talks to the container's server for the run list, artifact ZIPs and source files (served from the cached clones or from files kept per run). In local mode hide sign-in, Install and Setup. Keep the gh-pages/App behavior unchanged.

## Proposed design

All items here are **Proposed**, not accepted.

1. **Shared pipeline script** (P-001): `scripts/diffmagic-pipeline.sh` does layout/symlink setup, runs `mvn -B -q exec:java` in the Java cwd, and validates + stages the artifact. Called by the container entrypoint; the reusable workflow may call it later (Q-003).
2. **Multi-stage image** (`docker/Dockerfile`): builder compiles Difftastic (`c83b188`, Rust 1.75.0) and the Java classes plus runtime classpath (Maven, pinned POM). Runtime stage: Java 21 Temurin, Python 3 + networkx 2.8.8 + `python`, git, diffutils, bash, the `difft` binary, runtime scripts, static viewer files, and the hard-coded-path symlink. No source checkouts, build trees or fixtures. Labels record pinned revisions.
3. **CLI** (entrypoint subcommands):
   - `run <repo-url|local-path> <before> <after> --out DIR` (or `--lhs DIR --rhs DIR`) → artifact folder and ZIP in `/data`.
   - `serve [--port 8080] [--data /data]` → viewer + local results.
   - `version` → pinned tool revisions and versions.
4. **Volumes:** `/data` (results), `/cache/repos` (cloned public repos).
5. **Local server:** Python standard library (`http.server`-based) serving static `app/` files and JSON: `GET /api/runs`, `GET /api/runs/<id>/artifact.zip`, `GET /api/runs/<id>/files/<path>`; later `POST /api/runs` for browser-started runs with a single-job queue (P-004), matching the one-job-per-container limit.
6. **Viewer:** local-mode data adapter (P-003).

## Security notes

- The pipeline parses source; it does not execute consumer code. Still treat cloned repos as untrusted data: run as a non-root user, keep credentials out of the image, and consider `--network none` for the pipeline step after cloning.
- `serve` has no authentication in phase 1: bind to `127.0.0.1` by default.
- Validate paths from requests and from git output (no `..`, no absolute paths, no symlink escape).
- Keep the ZIP size limits already enforced by the viewer's `zip-guard.mjs`.

## Phased plan

| Phase | Work | Rough effort |
|---|---|---|
| 0 | Directory reorganization (D-005), own branch | 0.5 day |
| 1 | Image + `run` CLI; verify against a real Action artifact for the Kafka commits | 2–4 days |
| 2 | `serve` with local run list | 1–2 days |
| 3 | Viewer local mode (no sign-in) | 2–3 days |
| 4 | Browser-started runs, single-job queue | 2–3 days |
| later | Hosted website, REST API, MCP (D-004) | — |

Docker is not installed on the assistant's box.

## Open questions

| ID | Question | Default for the agent |
|---|---|---|
| Q-001 | Base branch | **OPEN.** Branch off `main`; port what's needed from `viewer/minimal-report`. |
| Q-002 | Registry and architectures (amd64/arm64) | **OPEN.** Do not publish an image; build locally. |
| Q-003 | Switch the reusable workflow to the shared pipeline script? | **OPEN.** Leave existing workflows' behavior unchanged; only update paths required by the layout move. |
