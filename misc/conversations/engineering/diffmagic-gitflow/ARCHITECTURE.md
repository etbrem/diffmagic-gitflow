# Architecture

## Goals

Run Diffmagic for a selected pair of commits on a GitHub-hosted Linux VM, with reusable installation and execution interfaces. Separate build-time source access from run-time source inputs.

## Components

1. **Consumer trigger workflow** — listens for an issue comment in the repository being analyzed. Validates the comment and forwards structured inputs to the reusable workflow.
2. **Reusable run workflow** — lives in this repository and is invoked through `workflow_call`. Validates input shape, checks out/fetches the requested revisions, stages changed files, runs the pinned runtime image and uploads results.
3. **Installation workflow** — manually dispatched from a trusted branch. Checks out/clones the public upstream repositories listed in INSTALLATION.md, applies documented compatibility patches, compiles the runtime from public sources and publishes a minimal image to GHCR. No private source credentials are needed.
4. **Runtime image** — immutable, versioned execution environment containing binaries, required runtime dependencies and scripts only.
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

For the POC, the command identifies:
- source repository (owner/name);
- base commit SHA;
- head commit SHA.

The runner fetches those exact commits, not moving branch names. It computes the changed path set with rename detection disabled (so a rename is treated as a deletion plus an addition). For each path:
- if the path exists at base, copy its contents to `lhs/<path>`;
- otherwise create an empty `lhs/<path>`;
- if the path exists at head, copy its contents to `rhs/<path>`;
- otherwise create an empty `rhs/<path>`.

Preserve repository-relative paths. Never check out or copy the entire project working tree as pipeline input. Record the exact path list and whether each side was synthesized in a manifest.

The POC should explicitly reject or separately handle submodule gitlinks, symlinks, unsafe/unsupported file types, and paths outside the intended input contract. Do not silently dereference a submodule or follow a symlink.

## Reusable workflow boundary

The consumer repository owns the event listener and comment context. The reusable workflow owns execution mechanics. For a same-repository comparison, the consumer listener passes `github.repository` as `source_repository`; the comment supplies only the two SHAs. The central repository must not guess which external issue generated a run.

Candidate reusable inputs:
- `source_repository` (owner/name);
- `base_sha` (full 40-character commit SHA);
- `head_sha` (full 40-character commit SHA);
- `artifact_name` (optional, constrained);
- `runtime_image` (normally fixed by the reusable workflow, not user-controlled).

The consumer-side trigger can initially be copied from a template. Later, a starter repository can make setup one-click. Keep the actual implementation centralized.

## Runtime outputs

The currently documented pipeline output names include:
- `lhs.json`
- `rhs.json`
- `result.txt`
- `log.txt`
- `diff_components.json`
- `diff_nodes.json`

The upstream example runner also references `precomputed_diffs.json`; its actual current relevance must be verified. The artifact should additionally contain:
- `manifest.json` (repository, base/head, changed paths, synthetic empty-file flags);
- `tool-versions.txt` or equivalent provenance;
- sanitized stdout/stderr and execution logs.

Do not claim all outputs are guaranteed until the runtime audit verifies each one. Fail clearly if required outputs are missing or malformed.

## Trust boundaries

- The issue comment is untrusted input, even when written by an authorized collaborator.
- The source repository and its commit contents are untrusted data for the execution stage.
- The installer/build job runs only trusted, pinned source revisions and may need read access to private source repositories.
- The runtime execution job must not receive repository-read PATs or other installation credentials.
- The runtime image is a versioned executable supply-chain artifact; runs must pin its digest.
- The Actions artifact is an output boundary: include only intended outputs and sanitized diagnostics, not tokens, full repositories or accidental environment dumps.

## Workflow placement

The POC can first run in this repository against a designated source repository. For adoption by arbitrary repositories, issue-comment events must be listened for in each consumer repository. The consumer listener calls the reusable workflow from this repository. A central workflow alone cannot receive `issue_comment` events generated in a different repository.
