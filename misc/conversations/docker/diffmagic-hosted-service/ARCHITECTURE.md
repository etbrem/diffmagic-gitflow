> **Near-term scope override (2026-12-18):** This document retains the broader future architecture, including authenticated private-repository flows. Those flows are deferred. The current product direction is anonymous sessions for run ownership, existing public-Git comparisons, and manual LHS/RHS source ZIP uploads. The ZIP path must converge on the existing `FILES_DIR/lhs` + `FILES_DIR/rhs` pipeline contract. See [ANONYMOUS_ZIP_DESIGN.md](ANONYMOUS_ZIP_DESIGN.md). Do not interpret the private-repository sections below as currently authorized implementation work.

# Hosted-service architecture

**Status:** Design proposal. Verify against current source before implementation.

## 0. Serving-platform boundary

This architecture describes the service around the existing Diffmagic pipeline, not the pipeline's internals. The service owns admission, repository access, job lifecycle, execution isolation, identity/authorization, API/MCP exposure, persistence and operations.

The following are external dependencies and explicitly out of scope: semantic algorithm changes; Java/JDT/Difftastic correctness; analysis regression fixes; report schema/projection; report visualization and rich viewer UX. Consume the current pipeline invocation and artifact contract. Do not change them as part of service work unless a narrowly scoped adapter is required and agreed with the pipeline owners.

The first implementation target may remain a single-host service with a serialized worker. Multiple users and queued jobs do not require concurrent pipeline processes. Introduce concurrency only after source-level constraints and resource measurements demonstrate safety and value. Do not make Kubernetes, distributed workers or a multi-host scheduler prerequisites.

All flows below are target design proposals unless separately verified in source and tests. The current implementation must be audited before treating any proposed component or guarantee as present.

## 1. Product model

| Capability | Anonymous visitor | Signed-in GitHub user |
|---|---|---|
| Public repository analysis | Yes, no OAuth | Yes |
| Public source fetch | Unauthenticated GitHub API/Git | May use public path too |
| Private repository analysis | No | Only with user + App authorization |
| Run history | Anonymous-session scope | Account scope |
| Private run/artifact access | No | Owner/authorized-user policy |
| MCP | Same anonymous policy | Same user authorization policy |

Login is prompted only when a user selects a private repository or an account-scoped feature. Public use should work from first page load.

## 2. Anonymous public-repository flow

1. Visitor opens service; no GitHub sign-in is required.
2. Service establishes an opaque anonymous principal, preferably through a secure HttpOnly cookie where supported.
3. Visitor submits repository URL and revisions/paths.
4. Server canonicalizes owner/name and determines visibility using GitHub metadata or a safe unauthenticated fetch. Never trust a client is_public flag.
5. For a confirmed public repository, use unauthenticated GitHub API and HTTPS Git operations. No personal token, App token or user token is needed.
6. Enqueue a job with anonymous principal, canonical repository identity and public visibility.
7. Worker fetches public data, runs the existing pipeline and stores results under that principal.
8. Run/result/artifact/source/MCP reads verify that the requesting anonymous principal owns the run.
9. Apply anonymous quotas, queue limits, retention and abuse controls.

A signed-in user's public-repository request may still use this public path; login must not force tokenized fetching.

### Visibility changes and error handling
- GitHub metadata is authoritative where available; record repository ID as well as canonical name.
- Recheck visibility when a job starts if visibility may have changed since enqueue.
- If a repository becomes private or unauthenticated fetching is denied, stop and require sign-in plus App authorization. Never retry with a privileged global token.
- Avoid revealing whether a private repository exists through detailed anonymous errors.
- Restrict supported hosts and validate URL shape to prevent SSRF and local/network path abuse.

## 3. Authenticated private-repository flow

1. User selects a repository not publicly accessible.
2. If needed, backend completes GitHub App web authorization, validates state/PKCE and establishes an opaque server-side session cookie.
3. User installs the Diffmagic App on the relevant account/organization and selects the repository, or confirms an existing installation.
4. Backend verifies the installation covers the repository and has required read-only permissions.
5. Backend verifies that the signed-in user can access the repository; installation access alone is insufficient.
6. Enqueue run with user ID, repository ID, installation ID and authorization reference/version. Do not place tokens in queue payloads.
7. Worker obtains a short-lived installation token scoped to the repository and permissions, then fetches source and executes the pipeline.
8. Result access checks run ownership and current authorization policy. Define revocation semantics; safe default is to deny subsequent private source/artifact reads after access is revoked.

Use user access tokens only for operations requiring user-context semantics. Use installation tokens for server-side background work after verifying the user's repository access. Never log tokens, put them in Git URLs, persist them in plaintext or expose them to browser code.

## 4. Separate identity and authorization concepts

- Anonymous principal: browser/service identity for quotas and public-run ownership.
- GitHub user: identity established by App user authorization.
- App installation: App grant to selected repositories.
- Repository authorization: proof the user can access the repo and the App installation covers it.
- Run principal: immutable owner context captured at run creation.

Sign-in does not automatically grant private repository access. App installation does not automatically grant the human access. Public repository use requires neither.

## 5. Authorization and credential provider

Use one shared policy across REST, viewer, worker and MCP. Illustrative operations:
- resolve_principal(request)
- classify_repository(repository)
- authorize_repository(principal, repository, operation)
- get_public_fetch_context(repository)
- get_user_access_context(user, repository, operation)
- get_installation_context(installation, repository, permissions)
- authorize_run_read(principal, run)
- authorize_artifact_read(principal, run, artifact)

The existing injectable ApiService.source_fetcher is a useful seam for separating public unauthenticated fetch from authenticated private fetch; confirm actual code before choosing module boundaries.

Do not treat one process-global GITHUB_TOKEN/GH_TOKEN as every request's identity. Keep it only for explicit legacy single-operator mode. In multi-user mode credentials resolve from the job's principal and repository authorization.

## 6. Data isolation

Persist users, anonymous principals/sessions, sessions, encrypted GitHub credentials, App installations and repository selections, and runs with principal type/ID, repository ID, visibility and installation reference.

Illustrative layout:

    /data/
      public/runs/<run-id>/
      principals/<principal-id>/runs/<run-id>/
      metadata.sqlite
    /cache/
      public/repos/<repository-id>/
      private/installations/<installation-id>/repos/<repository-id>/

A per-user private cache may be simpler initially. Public repository cache can be shared. Authorization is still required before returning private cached content or any run result.

## 7. Anonymous abuse controls

Anonymous public access is not unrestricted compute. Apply per-IP and per-session limits, queue caps, per-principal concurrency limits, repository-size/changed-file/input/output bounds, fetch timeouts, retry budgets, execution deadlines, deduplication where safe, retention and monitoring. Return clear 429/quota responses. Authenticated users also need quotas; do not make sign-in the only anti-abuse mechanism.

## 8. Queue and worker

Keep the current serialized queue unless source evidence requires change. Multi-user support needs context propagation, not parallelism. Queue records contain principal ID/type, run ID, repository ID, visibility and installation/authorization references. Resolve fresh credentials when executing. Never store tokens or private keys in queue records.

Recheck private authorization at enqueue and before fetch. Decide whether revocation invalidates already-generated outputs; safe default is to deny subsequent reads after revocation.

## 9. REST, viewer and MCP consistency

Apply the same policy to run creation/listing, status, result, artifacts, source/provenance, viewer deep links and MCP tools/resources. No API-key or MCP route may enumerate or retrieve cross-user data. Public source visibility does not make a user's run public. If public share links are later desired, implement explicit scoped/revocable capabilities.

## 10. Compatibility modes

Retain explicit modes:
- local/public: no accounts; public repository use.
- single-operator: existing API key and optional global GitHub token for one trusted operator.
- multi-user: anonymous public access plus optional GitHub App sign-in/authorization for private repositories.

Candidate configuration names (not a contract):

    DIFFMAGIC_AUTH_MODE=github
    GITHUB_APP_ID=...
    GITHUB_APP_CLIENT_ID=...
    GITHUB_APP_CLIENT_SECRET=...
    GITHUB_APP_PRIVATE_KEY_PATH=/run/secrets/github-app.pem
    DIFFMAGIC_SESSION_SECRET=...
    DIFFMAGIC_TOKEN_ENCRYPTION_KEY=...
    DIFFMAGIC_ALLOW_POST_RUNS=1

Multi-user mode must not require a global GitHub token to fetch public repositories. Store secrets in deployment secret storage; encrypt persisted credentials; never commit real values.

## 11. Implementation phases

1. Audit routes, source fetch, Git transport, queue, run discovery, filesystem and MCP.
2. Add anonymous principal handling and shared ownership checks.
3. Prove anonymous public metadata/source/clone/run path with no token or OAuth.
4. Implement GitHub App auth, sessions, identity and installation/repository discovery.
5. Add per-job private credential resolution and authenticated Git transport without credential leakage.
6. Migrate run metadata/artifact paths and cache namespaces; authorize before reads.
7. Integrate viewer and MCP; test cross-principal denial.
8. Harden quotas, revocation, permissions, retention and deployment operations.

## 12. Acceptance tests

- Anonymous visitor submits and retrieves a public-repository run with no GitHub token, OAuth session or App installation.
- Signed-in user can still use public repositories through the public fetch path.
- Anonymous visitor cannot read another anonymous principal's run by changing its ID.
- Anonymous visitor cannot read private contents or infer private repository existence from detailed errors.
- Private access fails without sign-in, covering App installation or user's repository permission.
- Private fetch uses scoped short-lived credentials; no leakage in process args, Git config, logs or queue storage.
- Cache hits never bypass repository/run authorization.
- REST, viewer, artifact, source and MCP paths enforce consistent ownership.
- Revoked installation or lost repository access blocks subsequent private reads.
- Existing local and single-operator modes pass regression tests.


