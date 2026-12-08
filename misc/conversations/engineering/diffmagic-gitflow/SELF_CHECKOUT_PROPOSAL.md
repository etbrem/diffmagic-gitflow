# Proposal: reusable workflow self-checkout of central support files

**Status: proposal only. NOT implemented.** This document does not modify `run-diffmagic.yml`, any workflow, `materialize.py`, the staging script or the pipeline. **Requires I B authorization to modify `run-diffmagic.yml`.** No test was run.

This proposal addresses verified finding 10: in a called reusable workflow, the `github` context is caller-associated, so the current default `actions/checkout@v4` checks out the caller repository. Subsequent steps then read central files that an arbitrary consumer repository will not contain:

- `.github/scripts/materialize.py`
- `.github/scripts/stage-diffmagic-artifact.sh`
- root `pom.xml` (also used by `hashFiles('pom.xml')` in the Maven cache key and installed into the Maven module)

The fix must fetch the central support files from the **same immutable release commit that contains the called workflow**, while source materialization remains scoped to the caller-selected `source_repository`. It must not require a credential that a public consumer cannot safely provide.

Related documents: [DISTRIBUTION.md](DISTRIBUTION.md), [DECISIONS.md](DECISIONS.md), [SECURITY.md](SECURITY.md), [EVIDENCE.md](EVIDENCE.md), [PROGRESS.md](PROGRESS.md).

## Constraints

1. **Immutable identity.** Support files must come from the exact commit pinned in the caller's `uses: ...@<40_HEX_RELEASE_COMMIT_SHA>`. A branch, tag or "latest" is not acceptable.
2. **Caller source stays caller-scoped.** The materializer already retrieves source through the GitHub API using `source_repository`; no central checkout should replace or shadow that. Any caller checkout, if needed later, must use `repository: ${{ inputs.source_repository }}` and an explicit ref.
3. **No new credentials for public consumers.** The reusable workflow must not require a PAT, GitHub App token or other cross-repository credential to read its own public support files.
4. **Private-repository constraint (finding 1).** The current `etbrem/diffmagic-gitflow` repository is private. A public consumer's `GITHUB_TOKEN` cannot read a private central repository, and adding a credential to every consumer is rejected for the first release. Therefore the release host that contains the reusable workflow and support files must be public, or a separately approved access model is required. **Do not change repository visibility without explicit approval.**
5. **Fail closed.** If the central repository/SHA cannot be resolved or does not match the pin, the job must fail clearly rather than silently using caller files.
6. **Least privilege.** Use `persist-credentials: false` and a separate checkout path so the central checkout does not overwrite or mix with any caller checkout.

## Options considered

### Option A — Use the job context identity (`job.workflow_repository` / `job.workflow_sha`)

Check out the callee repository at the exact SHA that defines the running job:

```yaml
- name: Checkout central support files
  uses: actions/checkout@v4
  with:
    repository: ${{ job.workflow_repository }}
    ref: ${{ job.workflow_sha }}
    path: .diffmagic-central
    persist-credentials: false
    sparse-checkout: |
      .github/scripts
      pom.xml
```

- **Pros:** No extra input; automatically tracks the `uses:` pin; works for public release hosts without a credential; separate path keeps caller files untouched; the SHA is the callee's immutable workflow commit.
- **Cons:** `job.workflow_*` identity properties are newer and are not available on GitHub Enterprise Server; availability on the target GitHub.com runners should be confirmed during implementation. `actions/checkout` must be able to read the public release host. `hashFiles` paths and script paths must be updated to the new directory.
- **Caveat:** The older `github.job_workflow_sha` property has a history of being unavailable/undocumented. Do not rely on it. Use the documented `job.workflow_sha` / `job.workflow_repository` pair, or the explicit input fallback.

### Option B — Explicit pinned `release_repository` and `release_sha` inputs

Add optional inputs (or required inputs for GHES) and validate them:

```yaml
- name: Checkout central support files
  uses: actions/checkout@v4
  with:
    repository: ${{ inputs.release_repository }}
    ref: ${{ inputs.release_sha }}
    path: .diffmagic-central
    persist-credentials: false
```

- **Pros:** Works where `job.workflow_*` is unavailable; explicit and auditable; no new credential for a public host.
- **Cons:** Duplicates the pin already present in `uses:`; a caller can pass a different or mutable value, so the workflow must validate `release_sha` as a full 40-hex SHA and enforce an allowlisted `release_repository`; every release requires caller updates; drift between the `uses:` pin and `release_sha` must be detected. This is a fallback, not the default.

### Option C — Fetch individual files with `curl` from `raw.githubusercontent.com` at the pinned SHA

- **Pros:** No full checkout; no credential for a public host; small downloads.
- **Cons:** Several requests must be kept atomic; file integrity must be verified; still needs a trusted SHA source; does not naturally cover the POM plus scripts as one unit; more custom failure handling. Acceptable only as a fallback.

### Option D — Publish support files as a release asset or container layer

- **Pros:** Immutable, versioned distribution.
- **Cons:** Adds release tooling and another supply-chain surface; out of scope for this fix.

### Option E — Use `github.workflow_sha` / `github.workflow_ref`

Rejected. In a called reusable workflow these identify the caller, not the callee, which is the original defect.

## Recommendation

**Prefer Option A** (`job.workflow_repository` + `job.workflow_sha`) for GitHub.com, with **Option B as a validated fallback** when the job context is unavailable (for example GHES or an older runner). Do not use `github.job_workflow_sha`, `github.workflow_sha` or a movable ref.

Implementation outline, subject to authorization:

1. Add a step that checks out `job.workflow_repository` at `job.workflow_sha` into `.diffmagic-central` with `persist-credentials: false` and a sparse checkout of `.github/scripts` and `pom.xml`.
2. Verify the checkout: `.diffmagic-central/.github/scripts/materialize.py`, `.diffmagic-central/.github/scripts/stage-diffmagic-artifact.sh` and `.diffmagic-central/pom.xml` exist and are non-empty. Record `job.workflow_sha` in provenance.
3. Invoke `python3 .diffmagic-central/.github/scripts/materialize.py ...` with the caller-selected `source_repository` unchanged.
4. Use `.diffmagic-central/pom.xml` for the Maven cache key (`hashFiles('.diffmagic-central/pom.xml')`) and for installation into `Diffmagic/diffmagic/diffmagicmaven/pom.xml`.
5. Run `bash .diffmagic-central/.github/scripts/stage-diffmagic-artifact.sh`.
6. Keep any future caller source checkout in a separate directory with an explicit `repository`/`ref`; never let it shadow the central checkout.
7. If Option B is used, require both inputs, validate `release_repository` against an allowlist and `release_sha` as 40 hex, and fail if they disagree with the `uses:` pin.

Illustrative (not applied) workflow excerpt:

```yaml
- name: Checkout central support files at the pinned release commit
  uses: actions/checkout@v4
  with:
    repository: ${{ job.workflow_repository }}
    ref: ${{ job.workflow_sha }}
    path: .diffmagic-central
    persist-credentials: false
    sparse-checkout: |
      .github/scripts
      pom.xml

- name: Verify central support files
  run: |
    set -euo pipefail
    test -s .diffmagic-central/.github/scripts/materialize.py
    test -s .diffmagic-central/.github/scripts/stage-diffmagic-artifact.sh
    test -s .diffmagic-central/pom.xml
    echo "Central support SHA: ${{ job.workflow_sha }}"
```

## Private-repository access

The proposal does not solve private central hosting by itself.

- If the release host is **public**, `actions/checkout` can read it with the default token/no extra credential. This is the intended first-release path.
- If the release host stays **private**, a public consumer cannot read it with its `GITHUB_TOKEN`. The alternatives are (a) make a dedicated public release host (requires approval), (b) grant consumers a narrowly scoped read credential (rejected for the first release), or (c) mirror only the required support files to a public host (a distribution decision, not a workflow tweak). Do not change visibility as part of this fix.

## Test plan (UNPROVEN)

All tests below are un-executed. They require explicit authorization to change the workflow and a disposable consumer repository.

1. **Static:** parse the YAML and run `actionlint` if available. This environment did not run either.
2. **Exact-SHA checkout:** in a disposable consumer repo, call the workflow pinned to a full release SHA. Confirm the central checkout is at that exact SHA and contains the three support files.
3. **No caller-file dependency:** confirm the consumer repository has no `.github/scripts/materialize.py`, no staging script and no root `pom.xml`; the run still succeeds.
4. **Shadowing:** add decoy files with the same names to the consumer repo and confirm they are ignored.
5. **Source scope:** confirm `source_repository`, `before`/`after` and directory selectors still materialize only the caller-selected source, and that the central checkout does not appear in the materialized inputs.
6. **Cache identity:** confirm the Maven cache key uses the central POM hash and that a central POM change invalidates it.
7. **Fail closed:** force an unresolvable/invalid central SHA or repository and confirm a clear failure with no fallback to caller files.
8. **Private-host behavior:** confirm a public consumer cannot call a private host, and that the approved public-host path works. Do not change visibility during the test.
9. **Least privilege:** inspect logs/artifacts for credentials, tokens or source leakage; confirm `persist-credentials: false`.
10. **Rollback:** confirm reverting the workflow restores the current behavior without changing consumer files.

## Authorization and scope

**Requires I B authorization to modify `run-diffmagic.yml`.** Until that authorization is granted, this remains a design proposal. No execution workflow, `materialize.py`, staging script, Java/Difftastic/Python/shell pipeline code, workflow file or repository visibility was changed.
