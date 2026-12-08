# First-release distribution and automation design

**Status:** Accepted product decisions plus proposed technical design. No consumer-facing installation or viewer implementation is included in this documentation change.

## Product decision: manual workflow installation

For the first release, users install Diffmagic by manually adding a small workflow file to each repository they want analyzed.

Explicitly out of scope for the first release:
- GitHub App creating or modifying repository files.
- Automatic setup PRs.
- Repository Contents: write permission for the Diffmagic App solely to install workflows.
- Silent repository modification.

The installation guide will provide a copyable caller workflow, required repository settings, and a pinned reusable-workflow reference. The repository owner commits and maintains that file. This makes activation visible, reviewable, reversible, and compatible with normal repository governance.

The GitHub App may still be used for repository selection and viewer user authorization. Installing the App does not install the workflow.

## Target user experience

1. A repository administrator enables GitHub Actions if necessary.
2. The administrator installs the Diffmagic GitHub App and selects the repository, if App installation is part of the release configuration.
3. The administrator manually adds the documented caller workflow under `.github/workflows/` and commits it.
4. A pull request event triggers the workflow.
5. The caller invokes the centrally maintained Diffmagic reusable workflow.
6. The workflow analyzes the PR's base/head revisions in the caller repository's Actions context.
7. The run uploads its report artifact to the caller repository.
8. The workflow publishes a Check Run (preferred) or a concise PR summary/comment with a link to the viewer.
9. A reviewer opens the viewer, authenticates with GitHub, and the browser retrieves the matching artifact and immutable source revisions directly from GitHub.

The workflow must bind every report to the caller repository ID, PR number, base SHA, head SHA, workflow run ID, run attempt, reusable-workflow version and report schema version. Never select an artifact merely because it is the latest artifact in a repository.

## Workflow distribution

### Thin caller workflow

Each consumer repository owns only a small event-triggering workflow. It should:
- Trigger on `pull_request` events needed for initial analysis (opened, synchronize, reopened; refine event list before release).
- Set the minimum permissions explicitly.
- Call a public reusable workflow by immutable commit SHA.
- Pass only configuration inputs that are genuinely needed.
- Contain no pipeline implementation, build logic, credentials, or source/report upload destination outside GitHub.

Illustrative shape (not yet a release-ready file):

```yaml
name: Diffmagic

on:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:
  contents: read
  actions: read
  # checks: write only if the chosen Check Run publishing path needs it.

jobs:
  diffmagic:
    uses: Diffmagic/diffmagic-gitflow/.github/workflows/run-diffmagic.yml@<immutable-commit-sha>
```

The actual reusable workflow path, public host repository, input contract, permissions and SHA must be confirmed before publishing the template. The current `etbrem/diffmagic-gitflow` repository is private; external public callers cannot consume a private reusable workflow. A public release therefore requires a public host repository (or moving the reusable workflow to another public repository). GitHub's access rules also require consumer repository Actions settings to permit the called workflow. See [GitHub reusable workflow documentation](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows) and [access configuration](https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations).

### Central reusable workflow

The central workflow owns:
- Input validation and immutable revision resolution.
- Runtime/cache preparation and materialization.
- Diffmagic execution.
- Report projection/validation.
- Artifact upload to the caller repository.
- Run outputs and GitHub-facing status publication.

A reusable workflow runs in the caller's GitHub context. This is the desired ownership model: the run and artifact belong to the repository being analyzed, not the central implementation repository.

Pin the reusable workflow to a full commit SHA. A release tag can be provided for humans as a convenience, but should not be the security/reproducibility pin in consumer workflow files.

## Report artifact and discovery

### Ownership and access

The report artifact is uploaded by the consumer repository's workflow run and remains associated with that repository and run. The viewer uses the current user's GitHub authorization to list/download it. Repository readers are the intended access boundary; the viewer must not widen it.

Required report locator fields:
- Repository numeric ID and owner/name at time of run.
- Pull request number (when applicable).
- Base and head commit SHAs.
- Workflow run ID and attempt.
- Artifact ID and artifact name.
- Report schema version.
- Diffmagic workflow/runtime version.
- Creation time and retention/expiry metadata.

The workflow should expose the artifact ID/name and run URL as outputs where possible. The viewer should resolve and verify the exact run/artifact binding before rendering.

### Artifact content policy

Do not confuse the current engineering artifact with the eventual viewer report contract. The current artifact includes raw pipeline outputs and an input diff; some outputs contain source-derived node content and identifiers. It is not safe to publish these files to a public static site or any unauthenticated location.

The viewer should consume a separately versioned, allowlisted report projection. It must contain only the information required to render the review experience. Until a source-free projection is defined and validated, keep the existing artifact private to the analyzed repository and do not mirror it to Pages, a public repository, a CDN, or external object storage.

The projection must have schema validation, size/path bounds, and canary tests that prove source identifiers/literals do not leak if the intended policy is source-free. The exact fields depend on the validated producer output and are not invented here.

### Retention and stale links

Artifacts expire according to repository policy and the workflow's configured retention. The current engineering workflow uses a finite retention period; the product workflow must set and document its own value. The viewer needs explicit states for:
- Artifact found and valid.
- Run still queued/in progress.
- Run failed or cancelled.
- Artifact expired/deleted.
- User lacks repository or Actions access.
- Artifact/report schema unsupported.
- Report does not match the requested PR revision.

A rerun creates a new run/artifact identity. Old viewer links should not silently resolve to a newer report.

## PR status and viewer link

Preferred first integration: a GitHub Check Run associated with the analyzed head SHA. It should expose queued/in-progress/completed state, a concise result, and the viewer URL.

Before relying on this, verify whether the consumer workflow's `GITHUB_TOKEN` with `checks: write` can create/update the required Check Run in the intended setup. If not, use the simplest supported fallback (for example, Actions job summary plus a PR comment) rather than immediately introducing a webhook backend.

Do not create a new noisy PR comment on every push if a Check Run or stable summary can provide the entry point. If comments are used, make them revision-specific and update/replace where feasible.

## Security boundaries

- The consumer repository owns the workflow trigger and the resulting run/artifact.
- The central reusable workflow is pinned and treated as executable supply-chain code.
- Workflow permissions are explicit and least-privilege.
- Do not execute fork-controlled code with privileged credentials through `pull_request_target`.
- Fork PR behavior must be explicitly defined; GitHub restricts fork `pull_request` tokens and secrets.
- Never place access tokens, refresh tokens, artifact download URLs, or source/report payloads in viewer URLs.
- Do not use a shared installation token to bypass the viewer's human permissions. The browser's GitHub user authorization must be the effective access boundary.
- No source/report proxy, report database, R2 bucket, or long-lived execution server is part of the first-release design.

## First-release implementation sequence

1. Publish the central reusable workflow in a repository that external consumer repositories can access.
2. Freeze and document the caller workflow template and its required permissions/settings.
3. Define the exact report artifact locator and source-free viewer projection separately from raw pipeline outputs.
4. Prove browser access to a private test repository's workflow artifact and immutable source files using two independently authorized users.
5. Host the static viewer on GitHub Pages if the browser proof works without a data proxy.
6. Complete the minimal GitHub App user-authentication design; retain an auth-only callback only if required by the selected web authorization flow.
7. Add Check Run publishing only after verifying token permissions; otherwise ship a job-summary/comment fallback.
8. Test fork behavior, artifact expiry, authorization denial, reruns, and stale report links.

## Current scope boundary

This is distribution/viewer design. It does not authorize changes to the Diffmagic matching pipeline, additional semantic tests, automatic repository setup, or implementation of the viewer. The immediate engineering pipeline is left as-is.
