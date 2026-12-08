# Architecture

## Goals

Run Diffmagic for a selected pair of source trees on a GitHub-hosted Linux VM, with reusable installation and execution interfaces. Separate build-time source access from run-time source inputs. The runtime accepts prepared `lhs/` and `rhs/` directories; input preparation supports either explicit GitHub directory URLs or a before/after commit pair.

## Components

1. **Consumer trigger workflow** — eventually listens for an issue comment in the repository being analyzed. Validates the comment and forwards structured inputs. Deferred until installation/runtime validation passes.
2. **Reusable run workflow** — eventually validates inputs, prepares the two source trees, runs the pinned runtime image and uploads results. Deferred.
3. **Installation workflow** — eventually checks out the umbrella and initializes only the public `diffmagic` and `difftastic_for_diffmagic` code submodules. It separately fetches only `change_viewer/diff-files` examples at the pinned public commit, combines them with Difftastic's `Files/` examples for validation, builds the runtime from public sources and publishes a minimal image to GHCR.
4. **Runtime image** — immutable, versioned execution environment containing binaries, required runtime dependencies and scripts only. It excludes source checkouts, Git metadata, build trees and validation fixtures.
5. **Run wrapper** — stable interface accepting two directory roots and an output directory, executing the pipeline, validating outputs and exiting nonzero on failure.
6. **Input preparer** — resolves either explicit directory URLs or two commits into a deterministic pair of `lhs/` and `rhs/` trees containing only the files required for the comparison.

## Execution environment

Use GitHub-hosted ephemeral Linux runners for Actions execution. A separate persistent VPS is not part of the current architecture. The persistent reusable component is the runtime image in GHCR; each Actions VM is created for a run and discarded afterward.

## Input modes

The future command/workflow must accept exactly one of these modes:

- **Directory mode:** an `lhs` GitHub directory URL and an `rhs` GitHub directory URL. These are intended for curated fixtures such as `change_viewer/diff-files/0-kafka/lhs` and `.../rhs`. Resolve each URL's repository, ref and directory path; resolve mutable refs to immutable commit SHAs before retrieving content. Enumerate and retrieve only files under the selected directory subtree. Do not clone or download the whole repository.
- **Commit mode:** a `before` commit and an `after` commit in the source repository. Compute the changed path set with rename detection disabled, then materialize only those paths on both sides. Preserve repository-relative paths and create an empty counterpart where a path does not exist on that side.

The command grammar and whether directory URLs may refer to different repositories remain to be finalized during the deferred workflow-design phase. Do not accept arbitrary shell fragments or arbitrary filesystem paths.

## Data flow

### Directory mode

```text
explicit lhs directory URL + rhs directory URL
  -> parse repository/ref/path for each side
  -> resolve refs to immutable commits
  -> enumerate each selected subtree
  -> fetch only blobs inside those subtrees
  -> stage as lhs/ and rhs/ while preserving relative paths
  -> run immutable runtime image
  -> validate outputs and provenance
```

Prefer a narrow GitHub Contents/tree traversal or a filtered sparse checkout. Directory traversal must be scoped to the selected path; do not recursively initialize unrelated submodules. Record each side's original URL, resolved repository/ref/SHA/path and retrieved file manifest.

### Commit mode

```text
before SHA + after SHA
  -> fetch exact commit/tree objects
  -> compute changed paths (no rename detection)
  -> retrieve only changed blobs from both revisions
  -> stage lhs/<path> and rhs/<path>
       missing path on either side -> empty counterpart file
  -> run immutable runtime image
  -> validate outputs and provenance
```

Use a partial/filtered Git fetch or equivalent tree/blob API retrieval so unchanged file contents and the full working tree are not downloaded. Preserve repository-relative paths. Record the exact path list and synthesized-side flags in a manifest. Reject or separately handle gitlinks, symlinks, unsupported special files and paths outside the intended input contract.

## Changed-file staging contract

The two input modes have different selection semantics:
- Directory mode consumes the contents of the two explicitly selected directory trees. It does not calculate a diff to choose files; the supplied directories are already the intended fixture pair.
- Commit mode calculates the changed path set and includes only those paths from the before/after trees.

The runtime currently has basename-based Java syntax maps and a Difftastic shell script that skips missing RHS counterparts. The preparer must preserve relative paths, but this alone does not solve those upstream limitations. Do not flatten paths or silently overwrite duplicate basenames. Resolve these runtime constraints before claiming generic directory/commit support.

## Reusable workflow boundary

The consumer repository eventually owns the event listener and comment context. The reusable workflow owns execution mechanics. Candidate inputs:
- `input_mode` (directory or commits);
- `lhs_url` and `rhs_url` for directory mode;
- `source_repository`, `before_sha` and `after_sha` for commit mode;
- `artifact_name` (optional, constrained);
- `runtime_image` (normally fixed by the reusable workflow, not user-controlled).

These are design notes only; no workflow or command parser is implemented in the current installation/runtime stage.

## Runtime outputs

The source call graph currently writes `lhs.json`, `rhs.json`, `log.txt`, `result.txt`, `diff_components.json`, `diff_nodes.json` and `precomputed_diffs.json`. The exact required/optional output contract still needs an actual successful run. The artifact should additionally contain `manifest.json`, tool/image provenance and sanitized stdout/stderr. Fail clearly if required outputs are missing or malformed.

## Trust boundaries

- Issue comments, directory URLs, source repositories, commits and source contents are untrusted.
- Installation/build consumes only public, pinned upstream sources and needs no GitHub source-read credentials.
- Runtime execution receives no repository-read PAT or installation credentials.
- The runtime image is a versioned supply-chain artifact; runs pin its digest.
- Artifacts contain only intended outputs and sanitized diagnostics.

## Workflow placement

An `issue_comment` listener must eventually be installed in each consumer repository. The consumer listener calls the reusable workflow from this repository; a central workflow alone cannot receive issue comments generated elsewhere.
