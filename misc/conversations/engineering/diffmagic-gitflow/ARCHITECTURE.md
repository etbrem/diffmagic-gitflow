# Architecture

## Goals

Run Diffmagic for a selected pair of commits on a GitHub-hosted Linux VM, with reusable installation and execution interfaces. Separate build-time source access from run-time source inputs.

## Components

1. **Consumer trigger workflow** — listens for an issue comment in the repository being analyzed. Validates the comment and forwards structured inputs to the reusable workflow.
2. **Reusable run workflow** — lives in this repository and is invoked through `workflow_call`. Validates input shape, checks out/fetches requested revisions, stages changed files, runs the pinned runtime image and uploads results.
3. **Installation workflow** — manually dispatched from a trusted branch. Checks out the umbrella and initializes only the public `diffmagic` and `difftastic_for_diffmagic` code submodules. It separately fetches only `change_viewer/diff-files` examples at the pinned public commit, combines them with Difftastic's `Files/` examples for validation, builds the runtime from public sources and publishes a minimal image to GHCR. No private source credentials are needed.
4. **Runtime image** — immutable, versioned execution environment containing binaries, required runtime dependencies and scripts only. It excludes source checkouts, Git metadata, build trees and validation fixtures.
5. **Run wrapper** — stable interface between Actions and Diffmagic. Accepts two directory roots (or a prepared workspace), executes the pipeline, validates outputs and exits nonzero on failure.

## Data flow

```text
Issue comment in target repository
  -> consumer issue_comment listener (default branch)
  -> exact command + actor + issue validation
  -> derive source repository from caller repository/config; parse base SHA + head SHA
  -> reusable workflow_call
  -> fetch both commits / compute changed paths
  -> materialize lhs and rhs trees for changed paths only
       missing path on either side -> empty counterpart file
  -> run immutable GHCR runtime image
  -> validate and collect outputs + provenance
  -> upload Actions artifact
```

## Changed-file staging contract

The POC command identifies source repository (owner/name), base commit SHA and head commit SHA. The runner fetches those exact commits, not moving branch names. It computes the changed path set with rename detection disabled. For each path, copy base contents to `lhs/<path>` or create an empty file if absent; copy head contents to `rhs/<path>` or create an empty file if absent.

Preserve repository-relative paths. Never check out or copy the entire project working tree as pipeline input. Record the exact path list and synthesized-side flags in a manifest. Reject or separately handle gitlinks, symlinks, unsupported special files and paths outside the intended input contract.

## Reusable workflow boundary

The consumer repository owns the event listener and comment context. The reusable workflow owns execution mechanics. For same-repository comparisons, the listener passes `github.repository` as `source_repository`; the comment supplies only the two SHAs.

Candidate reusable inputs:
- `source_repository` (owner/name);
- `base_sha` (full 40-character commit SHA);
- `head_sha` (full 40-character commit SHA);
- `artifact_name` (optional, constrained);
- `runtime_image` (normally fixed by the reusable workflow, not user-controlled).

## Runtime outputs

Currently documented output names include `lhs.json`, `rhs.json`, `result.txt`, `log.txt`, `diff_components.json` and `diff_nodes.json`. The upstream example runner also references `precomputed_diffs.json`; its relevance must be verified. Do not claim outputs are guaranteed until the runtime audit verifies each one.

The artifact should additionally contain `manifest.json`, tool/image provenance and sanitized stdout/stderr. Fail clearly if required outputs are missing or malformed.

## Trust boundaries

- Issue comments, source repositories, commits and source contents are untrusted.
- Installation/build consumes only public, pinned upstream sources and needs no GitHub source-read credentials.
- Runtime execution receives no repository-read PAT or installation credentials.
- The runtime image is a versioned supply-chain artifact; runs pin its digest.
- Artifacts contain only intended outputs and sanitized diagnostics.

## Workflow placement

An `issue_comment` listener must be installed in each consumer repository. The consumer listener calls the reusable workflow from this repository; a central workflow alone cannot receive issue comments generated elsewhere.
