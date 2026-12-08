# Caller-owned Check Run publisher

**Status: design only. The integration test is UNPROVEN.** No workflow was modified, no Check Run was created and no GitHub API call was made. This document describes a separate publisher job in the consumer's thin caller workflow. It does not change the reusable execution workflow, `materialize.py`, the staging script or the pipeline.

Related documents: [DISTRIBUTION.md](DISTRIBUTION.md), [GITHUB_PAGES.md](GITHUB_PAGES.md), [REPORT_SCHEMA.md](REPORT_SCHEMA.md), [SECURITY.md](SECURITY.md), [DECISIONS.md](DECISIONS.md).

## Goal

Attach a concise PR status to the exact Diffmagic report produced by the exact workflow run and attempt, with a `details_url` that opens the exact viewer report. The publisher is caller-owned because the reusable workflow declares only `contents: read` and cannot elevate its own token.

## Placement and permissions

- The publisher is a **separate job** (`publish-check`) in the consumer's caller workflow, with `needs: diffmagic`.
- It runs only after the reusable run job succeeds and only for same-repository PRs.
- Job permissions: **`actions: read` and `checks: write` only.** No `contents: write`, no repository mutation.
- Workflow-level default stays `contents: read`.
- An optional PR-comment fallback would additionally require `pull-requests: write`; it is off by default. The always-on fallback is the Actions job summary.

GitHub documents that `GITHUB_TOKEN` is an installation access token for the Actions GitHub App, and the Checks API accepts installation access tokens. This is the documented basis for the design, not an integration result. See [Create a check run](https://docs.github.com/en/rest/checks/runs#create-a-check-run) and [GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token).

## Artifact discovery

Do not search for "the latest artifact for this PR". Use this exact chain:

1. Read `artifact_name` from the reusable workflow output: `${{ needs.diffmagic.outputs.artifact_name }}`.
2. Use the exact `github.run_id` (`context.runId`) and `github.run_attempt` (`context.runAttempt`).
3. Call `GET /repos/{owner}/{repo}/actions/runs/{run_id}/artifacts` with the optional `name` filter.
4. Require exactly one artifact whose `name` equals the output exactly.
5. Verify `artifact.workflow_run.id == run_id`, the artifact is not `expired`, and (when present) `artifact.workflow_run.head_sha` matches the PR head SHA.
6. Use the artifact ID, digest, size, `created_at` and `expires_at` from the API metadata. Do not trust report-embedded values for these.

The artifact metadata API requires `Actions: read`. See [Actions artifacts API](https://docs.github.com/en/rest/actions/artifacts).

## Viewer URL format

The Check Run `details_url` is the exact viewer URL. It carries only non-secret selectors in the URL fragment so they are not sent to the static host in an HTTP request. Never include a token, signed download URL, source text or report JSON.

```text
https://<VIEWER_ORIGIN><VIEWER_PATH>#repo=<urlencoded OWNER/REPO>&pr=<PR number>&run_id=<run id>&run_attempt=<attempt>&artifact=<urlencoded artifact name>&base=<base SHA>&head=<head SHA>
```

Example with placeholders:

```text
https://OWNER.github.io/diffmagic-viewer/#repo=OWNER%2FREPOSITORY&pr=42&run_id=987654321&run_attempt=2&artifact=pr-42-a2-0123456789abcdef&base=<40_HEX_BASE_SHA>&head=<40_HEX_HEAD_SHA>
```

The viewer must treat all of these as selectors, re-check them against GitHub and the validated report, and never use them as credentials. The `run_attempt` and `artifact` name keep reruns distinct even though a rerun retains the same run ID.

## Example caller workflow (design only)

The reusable-workflow host and its immutable pin are placeholders. This YAML is inside a markdown block and is not installed by this document.

```yaml
name: Diffmagic

on:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:
  contents: read

jobs:
  diffmagic:
    if: github.event.pull_request.head.repo.full_name == github.repository
    permissions:
      contents: read
    uses: OWNER/PUBLIC-RELEASE-REPO/.github/workflows/run-diffmagic.yml@<40_HEX_RELEASE_COMMIT_SHA>
    with:
      source_repository: ${{ github.repository }}
      before: ${{ github.event.pull_request.base.sha }}
      after: ${{ github.event.pull_request.head.sha }}
      artifact_prefix: pr-${{ github.event.pull_request.number }}-a${{ github.run_attempt }}

  publish-check:
    needs: diffmagic
    if: >-
      always() &&
      needs.diffmagic.result == 'success' &&
      github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    permissions:
      actions: read
      checks: write
    steps:
      - name: Publish Check Run and job summary
        # Pin third-party actions to a full commit SHA for production use.
        uses: actions/github-script@v7
        env:
          ARTIFACT_NAME: ${{ needs.diffmagic.outputs.artifact_name }}
          VIEWER_BASE: ${{ vars.DIFFMAGIC_VIEWER_URL }}
          RUN_ID: ${{ github.run_id }}
          RUN_ATTEMPT: ${{ github.run_attempt }}
        with:
          script: |
            const owner = context.repo.owner;
            const repo = context.repo.repo;
            const runId = Number(process.env.RUN_ID);
            const attempt = Number(process.env.RUN_ATTEMPT);
            const artifactName = process.env.ARTIFACT_NAME;
            const viewerBase = process.env.VIEWER_BASE;
            const pr = context.payload.pull_request;
            const headSha = pr.head.sha;
            const baseSha = pr.base.sha;

            if (!artifactName) {
              await core.summary.addRaw("Diffmagic report unavailable: reusable workflow returned no artifact_name.").write();
              return;
            }
            if (!viewerBase) {
              await core.summary.addRaw("Diffmagic report unavailable: DIFFMAGIC_VIEWER_URL is not configured.").write();
              return;
            }

            const listed = await github.rest.actions.listWorkflowRunArtifacts({
              owner,
              repo,
              run_id: runId,
              name: artifactName,
              per_page: 100
            });
            const matches = listed.data.artifacts.filter((a) => a.name === artifactName);
            if (matches.length !== 1) {
              await core.summary.addRaw(
                `Diffmagic report unavailable: expected exactly one artifact named \`${artifactName}\`, found ${matches.length}.`
              ).write();
              return;
            }

            const artifact = matches[0];
            if (artifact.expired) {
              await core.summary.addRaw(`Diffmagic artifact \`${artifactName}\` has expired.`).write();
              return;
            }
            if (artifact.workflow_run && artifact.workflow_run.id !== runId) {
              await core.summary.addRaw("Diffmagic artifact belongs to a different workflow run; refusing to publish.").write();
              return;
            }
            if (artifact.workflow_run && artifact.workflow_run.head_sha && artifact.workflow_run.head_sha !== headSha) {
              await core.summary.addRaw("Diffmagic artifact head SHA does not match the PR head SHA; refusing to publish.").write();
              return;
            }

            const params = new URLSearchParams({
              repo: `${owner}/${repo}`,
              pr: String(pr.number),
              run_id: String(runId),
              run_attempt: String(attempt),
              artifact: artifactName,
              base: baseSha,
              head: headSha
            });
            const detailsUrl = `${viewerBase.replace(/#.*$/, "")}#${params.toString()}`;

            await github.rest.checks.create({
              owner,
              repo,
              name: "Diffmagic report",
              head_sha: headSha,
              status: "completed",
              conclusion: "neutral",
              external_id: `diffmagic:${runId}:${attempt}`,
              details_url: detailsUrl,
              output: {
                title: "Diffmagic report ready",
                summary: `Artifact \`${artifactName}\` (${artifact.size_in_bytes} bytes, digest ${artifact.digest || "unavailable"}) for run ${runId} attempt ${attempt}.`
              }
            });

            await core.summary
              .addRaw(`Diffmagic report: [open viewer](${detailsUrl})`)
              .addRaw(`\n\nArtifact: \`${artifactName}\` (${artifact.size_in_bytes} bytes)\n`)
              .write();
```

## Optional PR-comment fallback

Only if the project accepts the extra permission, add `pull-requests: write` to the publisher job and update a single marker comment instead of creating one per synchronize event. The job summary remains the primary fallback because it needs no extra permission. Do not use `pull_request_target` and do not grant write permissions to fork PRs.

## Behavior matrix

| Situation | Publisher behavior |
|---|---|
| Run job skipped (fork PR or head repo mismatch) | Publisher job does not run; no Check Run. |
| Run job failed/cancelled | No artifact; write a short job summary if a separate always-step is added. No fake report link. |
| Artifact missing or ambiguous | Job summary says unavailable; no Check Run, or a neutral "report unavailable" Check Run with no report link. |
| Artifact expired | Job summary states expired; no report link. |
| Artifact belongs to another run/head | Refuse to publish; job summary records the mismatch. |
| Check Run API `403`/unsupported token | Fall back to job summary; do not retry with a PAT or a proxy. |
| Rerun of the same workflow run | New `run_attempt`; use `external_id` to correlate. Do not silently point at the older attempt. |
| Success | Check Run on the PR head SHA with exact viewer `details_url` plus job summary. |

## Idempotency and reruns

`external_id` is `diffmagic:<run_id>:<run_attempt>`. GitHub allows multiple Check Runs with the same name on a SHA, so a publisher that must be idempotent should list check runs for the ref/name, match `external_id`, and update the existing run with `PATCH /repos/{owner}/{repo}/check-runs/{check_run_id}` rather than create duplicates. The design prefers an explicit update path but leaves the final choice to the integration test.

## Integration test plan (UNPROVEN)

1. Use a disposable consumer repository and a same-repository PR. Confirm the reusable run succeeds and `artifact_name` is non-empty.
2. Confirm the publisher job requests only `actions: read` and `checks: write` and creates exactly one Check Run on the PR head SHA.
3. Confirm `details_url` opens the exact viewer report for the exact run and attempt, and that the viewer rejects a mismatched run/attempt/artifact.
4. Confirm the job summary appears even if Check Run creation is rejected.
5. Rerun the workflow. Confirm a distinct attempt/external ID and no silent substitution of the older report.
6. Delete or expire the artifact and confirm no stale Check Run link is published.
7. Open a fork PR and confirm the publisher is skipped and no write token is used.
8. Inspect the run log and Check Run payload for tokens, signed URLs, source text or report JSON. None may appear.

Every step above is **UNPROVEN** in this environment.

## Out of scope

No pipeline, workflow, staging, materializer or report-projection change is proposed here. The publisher reads an existing artifact and publishes a status link only.
