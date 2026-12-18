# Decisions and proposals

Status vocabulary: ACCEPTED REQUIREMENT, PROPOSED, OPEN. A proposal is not an accepted implementation decision.

## D-001 — Public repositories work without authentication
**Status:** ACCEPTED REQUIREMENT.

Anyone can use Diffmagic against a public GitHub repository without an account, sign-in, App installation or supplied token. Authentication is optional and is required only for private repositories and account-scoped features.

## D-002 — Separate public and private access paths
**Status:** PROPOSED.

Public repositories use unauthenticated GitHub API and HTTPS Git access. Private repositories require a verified user session and App-backed repository authorization. Determine visibility server-side; never trust a client-provided visibility flag.

## D-003 — Anonymous runs have an anonymous principal
**Status:** PROPOSED.

Issue an opaque server-managed anonymous session identifier and associate public runs with it. Anonymous users can access their own run data only. Run IDs alone are not authorization.

## D-004 — Anonymous use is quota-limited, not login-gated
**Status:** PROPOSED.

Use layered per-IP and per-session rate limits, queue caps, repository/input/output bounds, execution timeouts, retention and abuse monitoring. Authenticated users also need quotas. Sign-in must not be the sole abuse control.

## D-005 — Sign-in and App installation are distinct
**Status:** PROPOSED.

Sign-in establishes GitHub user identity. App installation grants the App access to selected repositories. Neither alone proves both that the App can fetch a repository and that the human user may access it.

## D-006 — Private access is least-privilege
**Status:** PROPOSED.

Require a valid Diffmagic session, valid user authorization, an App installation covering the repository with required read-only permissions, and the user's own current repository access. Contents and Metadata read are core; Actions read is needed only if workflow artifacts are accessed. No write permission is required for the described service.

## D-007 — Resolve credentials per job, not process-global user token
**Status:** PROPOSED.

Use a credential provider. Installation tokens are suitable for server-side background fetches after enqueue-time user authorization; user access tokens are used when an operation needs user-context semantics. Keep global GITHUB_TOKEN/GH_TOKEN only for explicit local/single-operator compatibility, never as implicit multi-user identity.

## D-008 — Enforce ownership across every data surface
**Status:** PROPOSED.

Runs, artifacts, source, results, viewer links and MCP tools/resources enforce the same principal/authorization policy. Anonymous runs belong to anonymous principals; authenticated runs belong to users. Private data must not become public through a shareable run URL.

## D-009 — Cache authorization precedes disclosure
**Status:** PROPOSED.

Public repository cache may be shared. Private cache must be partitioned by installation/repository or user/repository. Always authorize before returning private cached content. A cache hit never bypasses access checks.

## D-010 — Preserve serialized execution initially
**Status:** ACCEPTED DIRECTION (2026-12-18).

Multi-user identity, per-run isolation and queueing do not require multiple pipeline processes. Keep at most one active pipeline process initially unless source audit and measured workload evidence establish a safe, valuable reason to increase concurrency. Do not build a distributed worker system as a prerequisite.

## D-011 — Preserve deployment compatibility
**Status:** PROPOSED.

Keep explicit local/public and single-operator modes. Add multi-user mode as anonymous public access plus optional GitHub sign-in for private access. Exact configuration and migration behavior remain open.

## D-012 — Private access fails closed
**Status:** ACCEPTED SECURITY REQUIREMENT.

If user session, App installation, repository selection or required permission is missing, expired, revoked or ambiguous, private operations fail closed. Never fall back to anonymous access or a global token for a request identified as private.

## D-013 — This workstream serves the pipeline; it does not own Diffmagic
**Status:** ACCEPTED (I B, 2026-12-18).

The user's responsibility is the service that hosts and exposes the existing Diffmagic pipeline. Semantic engine reliability, Java/JDT/Difftastic behavior, pipeline algorithm changes, report schema/projection and report/viewer UX are owned by other contributors and are out of scope here. Treat the pipeline invocation and artifact contract as dependencies; coordinate external blockers rather than taking ownership of them.

## D-014 — No engine/report phases in the serving roadmap
**Status:** ACCEPTED (I B, 2026-12-18).

The roadmap begins with source audit and productionization of execution serving, followed by multi-user identity/access, developer interfaces and hosting/release operations. The previously suggested engine-reliability and report-product phases are explicitly skipped in this workstream.

## D-015 — One shared service layer for all interfaces
**Status:** PROPOSED.

Web, REST and MCP should call the same service/job layer and share authentication, authorization, quota and lifecycle behavior. Avoid separate execution implementations per interface.


## D-016 — Defer GitHub login/private-repository authentication
**Status:** ACCEPTED DIRECTION (I B, 2026-12-18).

The immediate product is anonymous-first. GitHub OAuth, GitHub App installation, private repository access and user-account authentication are deferred. An anonymous principal/session token exists only to establish ownership of a visitor's runs and uploads; it is not a GitHub identity, login requirement or repository credential. Public Git comparisons remain unauthenticated.

## D-017 — Manual LHS/RHS ZIPs are a second run input mode
**Status:** ACCEPTED PRODUCT REQUIREMENT; implementation details remain proposed.

Visitors must be able to upload two source snapshots, LHS and RHS, without logging in. The upload path must join the same run ownership, serialized queue, pipeline and result/artifact lifecycle as Git-based comparisons. A ZIP materializer should produce the existing `FILES_DIR/lhs` and `FILES_DIR/rhs` layout; the analysis pipeline remains unchanged. See [ANONYMOUS_ZIP_DESIGN.md](ANONYMOUS_ZIP_DESIGN.md) for the proposed API, security contract and open implementation details.
