# Progress

**Snapshot: 2026-12-18.** Scope clarified with I B: this workstream is solely about serving the existing Diffmagic pipeline as a hosted/self-hostable service. Diffmagic engine reliability and report/viewer product development are explicitly excluded and remain with their respective owners.

## Product boundary

- [x] Own the execution-serving platform, not the analysis engine.
- [x] Treat the existing pipeline invocation and artifact contract as dependencies.
- [x] Exclude semantic correctness fixes, Java/JDT/Difftastic changes, report schema/projection work and rich report UX.
- [x] Preserve public-repository use without login.
- [x] Preserve local and single-operator deployment compatibility.
- [x] Do not make simultaneous pipeline execution a prerequisite for multi-user support.
- [x] Use the existing Docker/API/MCP foundation rather than starting a replacement implementation.

## Existing foundation (reported by repository docs; source audit pending)

- [x] Docker CLI and local serve mode documented/implemented.
- [x] Shared pipeline script used by Docker and GitHub Actions.
- [x] REST API, health endpoint, API-key option, rate limiting, queue cap, dedupe, retention and persisted job state.
- [x] Browser-started run submission and worker queue.
- [x] MCP stdio and HTTP integration via the API service.
- [x] Public Git repository materialization and cache.
- [ ] Re-verify each item against current main source, tests and deployment configuration.

## Work remaining

### T0 — Reconcile implementation truth
- [ ] Inspect current main HEAD, working tree/branch context and repository layout.
- [ ] Audit API routes, service layer, queue/worker, job persistence/restart behavior, workspace lifecycle, source fetch, caches, artifacts and MCP authorization.
- [ ] Identify exact current concurrency semantics and hard-coded pipeline constraints; do not infer from old docs.
- [ ] Reconcile the Docker and hosted-service workspaces; link canonical details rather than duplicate them.
- [ ] Produce a gap matrix: implemented + tested, implemented but unverified, missing, and deliberately deferred/out of scope.

### T1 — Production execution service
- [ ] Define durable job state transitions and crash/restart recovery.
- [ ] Define cancellation, timeout, retry and idempotency semantics.
- [ ] Enforce per-run workspace isolation and cleanup.
- [ ] Set CPU, memory, disk, process and wall-clock limits.
- [ ] Make queue backpressure and admission control explicit.
- [ ] Establish service health/readiness and operational metrics.
- [ ] Preserve the current pipeline invocation and artifact contract.

### T2 — Multi-user identity and access
- [ ] Anonymous principal/session for public runs.
- [ ] Per-principal run ownership across REST, MCP, status, logs and artifact downloads.
- [ ] Optional GitHub App user authentication and private repository authorization.
- [ ] Per-job credential resolution; no implicit process-global token in multi-user mode.
- [ ] Per-user API keys, scopes and revocation where appropriate.
- [ ] Quotas, abuse controls, retention and private-cache isolation.

### T3 — Hosting and developer integration
- [ ] Choose a first deployment topology and supported operational envelope.
- [ ] Document secrets, TLS/reverse proxy, storage, backups, upgrades and restore.
- [ ] Provide a thin developer workflow for submit/status/result; do not take on report UX.
- [ ] Keep web, REST and MCP on one service/job implementation.
- [ ] Add integration tests against a deployed-like instance.
- [ ] Establish release/versioning and security-response basics.

## Current open decisions

1. Primary initial deployment target and whether the first public instance is single-host.
2. Persistence choice and migration strategy (current persisted job state needs source audit).
3. Anonymous session lifecycle and public-run retention/visibility.
4. Private GitHub credential flow: user access token versus installation token by operation.
5. Revocation behavior for already-created private runs and artifacts.
6. Whether/when measured demand justifies more than one active pipeline process.
7. Whether API-backed materialization is materially better than the existing Git-backed materializer (issue #36).

## Gates

- No public/private cross-principal data access.
- No private-repository access without verified user permission plus App installation coverage.
- No global-token fallback for private requests in multi-user mode.
- Anonymous public execution requires no GitHub login, App installation or supplied token.
- A process restart cannot silently lose or falsely complete accepted jobs.
- Resource exhaustion or malicious repository input cannot compromise other runs or the host.
- Local CLI and single-operator mode remain compatible.
- Engine and report changes remain outside this workstream.

## Next action

Perform T0 as a read-only source audit on current main; do not implement, deploy, dispatch workflows or publish images during that audit.
