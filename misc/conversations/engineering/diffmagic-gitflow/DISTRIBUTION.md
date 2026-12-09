# First-release distribution and consumer contract

**Status:** Manual installation and the caller/reusable-workflow architecture are accepted. The repository is public; the reusable workflow merged in PR #2 and the self-checkout fix merged in PR #9. Browser artifact/redirect/ZIP/Contents retrieval and GitHub App user-token sign-in are VERIFIED. Check Run publishing is INCOMPLETE (placeholder viewer URL only); the report projection mapper and viewer are DESIGN-ONLY. This document describes the consumer contract; it does not authorize execution-workflow changes.

## Product decision: manual installation

Repository owners manually add and maintain a small workflow file under `.github/workflows/`.

Out of scope:
- An App that writes workflow files or opens setup PRs.
- `Contents: write` solely for onboarding.
- Silent repository mutation.

The GitHub App, if used, is for user authorization and read-only viewer access, not installation automation.

## Distribution constraint: public reusable-workflow host

`etbrem/diffmagic-gitflow` is now **public**, so public consumer repositories can call its reusable workflow. Do not change its visibility without explicit approval.

A dedicated public release repo/tag/SHA-pin policy is still open; the engineering repository being public makes it simpler but does not settle it. Consumer workflows must pin the host to a full 40-character commit SHA. A tag may be documented for humans but is not the execution pin.

The caller repository's Actions settings must allow the selected reusable workflow. See [Reuse workflows](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows) and [Reusing workflow configurations / access](https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations).

## Current reusable-workflow contract (read-only inspection)

At the PR #2 head now merged into `main` (branch head SHAs go stale and are not recorded here), `.github/workflows/run-diffmagic.yml` declares:

| Input | Required | Meaning |
|---|---:|---|
| `lhs` | no | LHS GitHub tree-directory URL |
| `before` | no | Full commit SHA for LHS |
| `rhs` | no | RHS GitHub tree-directory URL |
| `after` | no | Full commit SHA for RHS |
| `source_repository` | yes | One `OWNER/REPO` used for before/after |
| `artifact_prefix` | no | 1–32 letters/digits/hyphens, default empty |

Exactly one selector is required per side. Supported pairs include directory/directory, commit/commit and mixed directory/commit. The current reusable workflow exposes `artifact_name`, `artifact_path` and `artifact_run_url` outputs. The artifact name is derived from the materialized diff hash and optional prefix.

**Consumer integration blocker resolved:** the reusable workflow now checks out its own support files at `job.workflow_repository`/`job.workflow_sha` into `.diffmagic-central`, with a fail-closed identity gate, so it reads `.github/scripts/materialize.py`, `.github/scripts/stage-diffmagic-artifact.sh` and root `pom.xml` from the callee revision rather than the caller. This was implemented in PR #9 and live-verified (positive and negative pins). GHES remains unsupported. See [SELF_CHECKOUT_PROPOSAL.md](SELF_CHECKOUT_PROPOSAL.md) and [LIVE_TESTS.md](LIVE_TESTS.md).

## Recommended first-release caller

This example is concrete against the inspected input contract, except for the deliberately unresolved public host and SHA. It supports same-repository PRs only; see the fork policy below.

```yaml
name: Diffmagic

on:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:
  contents: read

jobs:
  diffmagic:
    # The current workflow accepts one source_repository for both SHAs.
    # Do not attempt fork PRs until the source-repository contract is extended.
    if: github.event.pull_request.head.repo.full_name == github.repository
    permissions:
      contents: read
    uses: OWNER/PUBLIC-RELEASE-REPO/.github/workflows/run-diffmagic.yml@<40_HEX_RELEASE_COMMIT_SHA>
    with:
      source_repository: ${{ github.repository }}
      before: ${{ github.event.pull_request.base.sha }}
      after: ${{ github.event.pull_request.head.sha }}
      artifact_prefix: pr-${{ github.event.pull_request.number }}-a${{ github.run_attempt }}
```

The placeholder is intentional. Obtain the SHA from the commit in the approved public release repository that contains the released reusable workflow and support files. Never copy a made-up SHA or substitute a movable branch/tag.

The PR number and run attempt in `artifact_prefix` make rerun artifacts distinguishable even though a workflow rerun retains the same run ID. The run ID, attempt, base SHA and head SHA must also be validated against the report projection.

## Fork policy

**First release: skip fork-originated PRs.** The current `source_repository` input represents one repository, while a fork PR's base and head commits can live in different repositories. The current workflow does not declare separate base/head repository inputs. In addition, GitHub gives fork-triggered `pull_request` workflows a read-only `GITHUB_TOKEN` and withholds other secrets by default. Do not use `pull_request_target` to run untrusted fork code with privileged credentials.

The caller example deliberately checks `pull_request.head.repo.full_name == github.repository`. A future fork-capable release needs a separately reviewed two-repository source contract, safe read-only access to public/private fork content, and explicit write-status behavior. Do not silently fall back to the base repository for the head SHA.

References: [pull_request event and fork behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request), [private-repository fork workflow settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#enabling-workflows-for-forks-of-private-repositories).

## Artifact discovery and viewer link

The called workflow uploads its artifact into the caller repository's workflow run. The viewer must not search for "the latest artifact for this PR".

Use this exact lookup chain:

1. Caller repository identity + `github.run_id` + `github.run_attempt`.
2. `GET /repos/{owner}/{repo}/actions/runs/{run_id}/artifacts`.
3. Match the exact `artifact_name` output from the reusable workflow; verify the artifact's `workflow_run.id`, name, `expired`, creation time and digest.
4. Download by the resulting artifact ID.
5. Validate the report's repository ID, PR number, base/head SHAs, run ID and run attempt before rendering.

The artifact listing API returns artifact IDs, names, creation/expiry timestamps, digest, and workflow-run metadata. Artifact metadata and ZIP download require fine-grained `Actions: read`. See [Actions artifacts API](https://docs.github.com/en/rest/actions/artifacts).

The viewer URL may carry non-secret lookup values such as repository, PR, run ID, attempt, artifact name, base SHA and head SHA. These are selectors, not credentials. The viewer must re-check all values against GitHub and the report. Never put a token, signed download URL, source text or report JSON in the URL.

The artifact API metadata is the authoritative source for `artifact_id`, `created_at`, `expires_at`, `digest` and `size_in_bytes`. The projection itself cannot reliably contain its own artifact ID: GitHub assigns that ID only after upload. Join the API metadata with the report's embedded run identity.

## PR status and Check Run

A Check Run is the preferred PR integration: associate it with the PR head SHA, set a concise title/summary and set `details_url` to the exact viewer URL. Use an external ID such as `diffmagic:<run_id>:<run_attempt>` to correlate the check to the workflow attempt.

The Checks REST API requires a GitHub App installation or user token with `Checks: write`. GitHub documents that Actions' `GITHUB_TOKEN` is itself a GitHub App installation access token; therefore a separate caller job with `checks: write` is a supported candidate, not a PAT requirement. The current reusable workflow declares only `contents: read`, so it cannot elevate its token. A separate caller-owned publisher job can request `checks: write` and `actions: read`, discover the exact artifact using the workflow output, and create the Check Run. This is INCOMPLETE: creation and same-attempt update were exercised live with a placeholder viewer URL, not a real viewer URL. The concrete design and viewer URL format are in [CHECK_RUN_PUBLISHER.md](CHECK_RUN_PUBLISHER.md).

References: [Create a check run](https://docs.github.com/en/rest/checks/runs#create-a-check-run), [GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token), [workflow permissions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions).

Fallback if the Check Run call is rejected or the integration is not ready:
- Always write a concise Actions job summary with the report status and viewer link.
- Optionally add/update a PR comment using `pull-requests: write` for same-repository PRs; avoid one new comment per synchronize event.
- Fork PRs remain skipped in this release, so do not depend on write permissions for forks.

## Report content and privacy

The current engineering artifact contains seven raw pipeline outputs, `input-diff.patch`, `provenance.txt` and `manifest.json`. Raw outputs can contain source-derived content and identifiers. Do not publish this artifact to Pages or another public host.

The viewer consumes a separate, versioned, allowlisted projection. The proposed contract is in [REPORT_SCHEMA.md](REPORT_SCHEMA.md). It contains summary counts, enumerated component change types and source-location metadata, but no source text, symbol names, literals, raw node identifiers, raw outputs or diff. The browser fetches source separately at immutable base/head SHAs under the viewer's user authorization.

## Retention, reruns and stale links

The current execution workflow sets artifact retention to 30 days. GitHub's default is 90 days, but repository/organization policy can differ and the artifact's API `expires_at` is authoritative. Do not promise permanent links. See [artifact retention](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/remove-workflow-artifacts).

Required viewer states:
- Run queued/in progress; no artifact yet.
- Run completed with exact matching artifact.
- Run failed/cancelled or artifact missing.
- Artifact expired/deleted (`410` on download or absent/expired metadata).
- User lacks repository or Actions permission (show access denied without disclosing private metadata).
- Unsupported schema or report identity mismatch.
- Older attempt superseded by a newer attempt; never silently substitute the newer report.

## First-release gates

1. Public host: DONE (repository public); dedicated release repo/tag/SHA-pin policy still OPEN.
2. Central-workflow self-checkout: DONE (PR #9, live-verified).
3. Caller workflow and same-repository-only fork policy: accepted; fork-skip not exercised live.
4. Source-free report projection and validation: DESIGN-ONLY (mapper not implemented).
5. Browser artifact/redirect/ZIP/Contents retrieval: VERIFIED; multi-user denial/revocation still deferred.
6. GitHub App user auth and user-permission enforcement: sign-in VERIFIED; unauthorized-user denial not tested.
7. Separate Check Run publisher: INCOMPLETE (placeholder viewer URL only); summary fallback retains.
8. Expiration, missing artifacts, reruns, stale links and denied access: partly observed (rerun deletes old artifact; deleted artifact `404`); full UX not implemented.

No pipeline implementation or tests were changed as part of this design work.
