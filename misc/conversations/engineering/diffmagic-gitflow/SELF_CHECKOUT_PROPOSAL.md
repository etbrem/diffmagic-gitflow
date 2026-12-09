# Proposal: reusable workflow self-checkout of central support files

**Status: IMPLEMENTED in PR #9 and merged into `main`.** Option A (`job.workflow_repository` + `job.workflow_sha` into `.diffmagic-central`, fail-closed identity gate, verify step) is live in `run-diffmagic.yml`; the fix commit was `bb77976` before the history rewrite and is now `a64ffe6`. Live evidence: [LIVE_TESTS.md](LIVE_TESTS.md) and run [48188695034](https://github.com/etbrem/diffmagic-gitflow/actions/runs/48188695034) (positive pinned call with decoy caller files ignored; negative pin without support files failed closed at "Verify central support files"; gate contract test). Empty/malformed `job.workflow_*` cannot be produced on GitHub.com, so that gate is covered by the contract test only; GHES is unsupported. This document remains the options analysis and test record.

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
4. **Public-host constraint (finding 1).** `etbrem/diffmagic-gitflow` is now public, so a public consumer's `GITHUB_TOKEN` can read the central repository. A dedicated release repo/tag/SHA-pin policy is still undecided. Do not change repository visibility without explicit approval.
5. **Fail closed.** If the central repository/SHA cannot be resolved or does not match the pin, the job must fail clearly rather than silently using caller files.
6. **Least privilege.** Use `persist-credentials: false` and a separate checkout path so the central checkout does not overwrite or mix with any caller checkout.

## Options considered

### Option A — Use the job context identity (`job.workflow_repository` / `job.workflow_sha`) — REQUIRED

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
- **Documented availability:** The current GitHub contexts reference documents `job.workflow_repository`, `job.workflow_sha`, `job.workflow_ref` and `job.workflow_file_path`, and includes an example that checks out the reusable workflow's own source with `repository: ${{ job.workflow_repository }}` and `ref: ${{ job.workflow_sha }}`. See [Contexts reference](https://docs.github.com/en/actions/learn-github-actions/contexts#job-context). The same reference states that these properties are **not available on GitHub Enterprise Server**. So this approach is documented for GitHub.com Actions and documented as unavailable on GHES; it has **not** been executed against this project's target runners, so runtime availability there remains unverified.
- **Cons:** Not available on GHES (per the documentation above). `actions/checkout` must be able to read the public release host. `hashFiles` paths and script paths must be updated to the new directory.
- **Fail closed:** If the job context properties are empty/unavailable on the target platform, the job must stop with a clear error. Do not substitute caller inputs or a branch/tag.
- **Caveat:** The older `github.job_workflow_sha` property is not part of the current contexts reference and must not be relied on. Use only the documented `job.workflow_sha` / `job.workflow_repository` pair.

### Option B — Explicit pinned `release_repository` and `release_sha` inputs — NOT an equivalent fallback

A caller-supplied `release_repository`/`release_sha` pair **cannot prove** that the SHA matches the reusable workflow's `uses:` pin. The caller controls those inputs, so they can point at a different (or mutable) commit while still invoking this workflow. Treating them as a drop-in replacement for `job.workflow_repository`/`job.workflow_sha` would defeat the immutable-identity constraint.

They are acceptable only if a **separate trusted verification mechanism** proves the inputs equal the actual `uses:` pin, and that mechanism would itself need review and testing. No such mechanism is implemented or verified here. Without it, these inputs must not be used to fetch central files.

```yaml
# ILLUSTRATIVE ONLY — do not use without a separate trusted verification step.
- name: Checkout central support files from caller-supplied pin
  uses: actions/checkout@v4
  with:
    repository: ${{ inputs.release_repository }}
    ref: ${{ inputs.release_sha }}
    path: .diffmagic-central
    persist-credentials: false
```

- **Pros (only with a separate trusted verifier):** Could work where `job.workflow_*` is unavailable, if the verifier can prove the pair matches the `uses:` pin.
- **Cons / rejection without a verifier:** Duplicates the pin already present in `uses:` without proving equality; a caller can pass a different or mutable value; every release requires caller updates. This is **not** a safe GHES fallback as written.

### Option C — Fetch individual files with `curl` from `raw.githubusercontent.com` at the pinned SHA

- **Pros:** No full checkout; no credential for a public host; small downloads.
- **Cons:** Several requests must be kept atomic; file integrity must be verified; still needs a trusted SHA source (it cannot derive the `uses:` pin from caller inputs); does not naturally cover the POM plus scripts as one unit; more custom failure handling. Acceptable only with a separately verified SHA source, not as a drop-in fallback.

### Option D — Publish support files as a release asset or container layer

- **Pros:** Immutable, versioned distribution.
- **Cons:** Adds release tooling and another supply-chain surface; out of scope for this fix.

### Option E — Use `github.workflow_sha` / `github.workflow_ref`

Rejected. In a called reusable workflow these identify the caller, not the callee, which is the original defect.

## Recommendation

**Require Option A** (`job.workflow_repository` + `job.workflow_sha`). Do **not** use caller-supplied `release_repository`/`release_sha` as an equivalent fallback: they cannot prove the SHA matches the `uses:` pin. Do not use `github.job_workflow_sha`, `github.workflow_sha` or a movable ref. **If Option A's job context is unavailable (documented as the case on GHES), fail closed** with a clear error rather than reading caller files or a caller-selected ref.

A GHES deployment would need a separately designed and verified trusted mechanism to recover the callee SHA; that mechanism is out of scope here and is explicitly **unverified**. Do not implement it by trusting caller inputs alone.

Implementation outline, subject to authorization:

1. Add a step that checks out `job.workflow_repository` at `job.workflow_sha` into `.diffmagic-central` with `persist-credentials: false` and a sparse checkout of `.github/scripts` and `pom.xml`.
2. Verify the checkout: `.diffmagic-central/.github/scripts/materialize.py`, `.diffmagic-central/.github/scripts/stage-diffmagic-artifact.sh` and `.diffmagic-central/pom.xml` exist and are non-empty. Record `job.workflow_sha` in provenance.
3. Before checkout, require both `job.workflow_repository` and `job.workflow_sha` to be non-empty and the SHA to be 40 lowercase hex; otherwise fail the job. This is the fail-closed gate for GHES without a trusted mechanism.
4. Invoke `python3 .diffmagic-central/.github/scripts/materialize.py ...` with the caller-selected `source_repository` unchanged.
5. Use `.diffmagic-central/pom.xml` for the Maven cache key (`hashFiles('.diffmagic-central/pom.xml')`) and for installation into `Diffmagic/diffmagic/diffmagicmaven/pom.xml`.
6. Run `bash .diffmagic-central/.github/scripts/stage-diffmagic-artifact.sh`.
7. Keep any future caller source checkout in a separate directory with an explicit `repository`/`ref`; never let it shadow the central checkout.
8. Do not add a caller-input fallback. If a future separate trusted verifier for a caller-declared pin is approved, it must be documented and tested on its own; it is not part of this proposal.

Applied excerpt (shape of the merged fix):

```yaml
- name: Fail closed if the job workflow identity is unavailable
  env:
    CENTRAL_REPOSITORY: ${{ job.workflow_repository }}
    CENTRAL_SHA: ${{ job.workflow_sha }}
  run: |
    set -euo pipefail
    if [[ -z "${CENTRAL_REPOSITORY}" || -z "${CENTRAL_SHA}" ]]; then
      echo "::error::job.workflow_repository/job.workflow_sha are unavailable on this platform. Refusing to read central support files from caller inputs or a movable ref."
      exit 1
    fi
    if [[ ! "${CENTRAL_SHA}" =~ ^[0-9a-f]{40}$ ]]; then
      echo "::error::job.workflow_sha is not a full 40-character lowercase hex SHA."
      exit 1
    fi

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

## GitHub.com vs GitHub Enterprise Server availability

What is documented (current GitHub contexts reference):

- `job.workflow_repository`, `job.workflow_sha`, `job.workflow_ref` and `job.workflow_file_path` are documented properties of the `job` context, with a documented example that checks out the reusable workflow's own source.
- The reference states that these `job.workflow_*` properties are **not available on GitHub Enterprise Server**.
- The older `github.job_workflow_sha` property is not listed in the current contexts reference.

What is now verified:

- Runtime availability on this project's GitHub.com runners is VERIFIED: the positive pinned call in run 48188695034 logged the central support SHA and ignored decoy caller files.
- The negative pin without support files failed closed at "Verify central support files" (same run).

What is still not verified:

- Empty/malformed `job.workflow_*` cannot be produced on GitHub.com, so only the contract test covers that gate; no live reproduction exists.
- GHES remains unsupported: whether a future GHES version changes the documented limitation was not checked, and a trusted, non-caller-input way to recover the callee SHA on GHES is **not** designed, implemented or verified.

Consequence: the fix is specified for the documented GitHub.com behavior and must fail closed everywhere the identity is unavailable. Do not silently downgrade to caller-supplied inputs.

## Host access

- The release host is now **public** (`etbrem/diffmagic-gitflow`), so `actions/checkout` can read it with the default token and no extra credential. This is the implemented first-release path.
- A dedicated public release repo/tag/SHA-pin policy is still an open distribution decision. Granting consumers a narrowly scoped read credential remains rejected for the first release.

## Test plan (VERIFIED / remaining)

Done live:

- **Static / merge:** the workflow edits were merged (PR #9).
- **Exact-SHA checkout:** VERIFIED in run 48188695034; the central checkout was at the pinned SHA and contained the support files.
- **Shadowing:** VERIFIED; decoy caller `materialize.py`, staging script and `pom.xml` were ignored (`DECOY` absent from logs).
- **Cache identity:** VERIFIED; the Maven cache key used the central POM hash, so the decoy POM was ignored.
- **Fail closed (negative pin):** VERIFIED; pinning to a commit whose tree lacks the support files failed at "Verify central support files", and the caller copies were not used.
- **Fail closed (empty/malformed `job.workflow_*`):** covered by the contract test only; cannot be produced live on GitHub.com.

Still not done:

- **No caller-file dependency:** not run in a separate clean consumer repository.
- **Source scope:** not separately asserted beyond the run's materialization.
- **Caller inputs ignored:** caller-supplied pins are not part of the implemented design, so this is not separately tested.
- **Public-consumer cross-repo call:** not run from a separate public consumer repository; GHES behavior untested and unsupported.
- **Least privilege:** `persist-credentials: false` is set; a dedicated log/artifact secret scan was not repeated this round.
- **Rollback:** not exercised.

## Authorization and scope

I B authorized and merged the workflow change (PR #9). The implementation is in `run-diffmagic.yml` on `main`; this document records the options analysis and the test results. No `materialize.py`, staging script, Java/Difftastic/Python/shell pipeline code or repository visibility was changed by this round.
