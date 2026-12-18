# Diffmagic Pipeline Serving Service

## Purpose

Turn the existing Diffmagic execution pipeline into a dependable service that can be hosted on a server and exposed to Java developers through a web interface, REST API and MCP. This workspace owns the **serving platform**, not the Diffmagic analysis engine or report product.

The service accepts repository/revision inputs, safely materializes the required inputs, schedules and executes the existing pipeline, and makes run status and generated artifacts available to authorized callers.

## Ownership boundary

**In scope (this workspace):**
- Server deployment and operational model.
- Job submission, queueing, worker lifecycle, cancellation, recovery and resource limits.
- Repository access and source materialization as service infrastructure.
- Anonymous public-repository access.
- Optional GitHub identity/App authorization for private repositories.
- Multi-user ownership, API credentials, quotas, retention and artifact access control.
- REST, MCP and thin developer-facing submission/status experience.
- Monitoring, backups, upgrades, security and release readiness.

**Out of scope (owned by other Diffmagic contributors):**
- Diffmagic semantic algorithm and Java/JDT/Difftastic behavior.
- Fixing analysis correctness, changed-file semantics or pipeline output quality.
- Designing or implementing report schemas, semantic report projections, report visualization, or rich report UX.
- Changing the pipeline's analysis contract or its outputs, except for a strictly necessary serving adapter agreed with the pipeline owners.

Treat the pipeline as an existing executable dependency with a stable invocation and artifact contract. If an engine or report defect blocks serving, record the dependency and coordinate with its owners; do not absorb that work into this project.

## Product requirements

1. **Public repositories work without sign-in.** A developer can submit a public GitHub repository and revision pair without OAuth, a GitHub App installation or a personal token.
2. **Private repositories are optional authenticated capability.** Require GitHub user identity and explicit App-backed repository authorization; fail closed.
3. **One service, multiple interfaces.** Web submission, REST and MCP call the same job/service layer.
4. **Preserve self-hosting.** Keep local CLI and single-operator deployment working while adding hosted multi-user mode.
5. **No premature parallelism.** Multi-user identity and job isolation do not imply multiple simultaneous pipeline processes. Retain serialized execution initially unless measured capacity and pipeline constraints justify bounded concurrency.
6. **No engine/report ownership creep.** Consume the pipeline and its artifacts; do not redesign them.

## Existing foundations

- Docker image with CLI and serve modes.
- Shared pipeline script used by Docker and GitHub Actions.
- HTTP API with run submission, status/listing, artifacts, health check, authentication/rate limits, deduplication, retention and persisted job state.
- Worker queue and browser-started run submission.
- MCP stdio and HTTP integration through the API service.
- Public-repository Git materialization and repository cache.
- Local viewer integration exists, but rich report UX and report projection are outside this workspace's ownership.

These are repository-documentation claims, not a substitute for checking the current main source and tests. Track implementation truth in the code and verified evidence.

## Entry points

- [INDEX.md](INDEX.md) — navigation and task-specific reading paths.
- [PROGRESS.md](PROGRESS.md) — current status, next actions and gates.
- [NEXT_PROMPT](NEXT_PROMPT) — next bounded task.
- [ARCHITECTURE.md](ARCHITECTURE.md) — hosted service and tenancy architecture.
- [DECISIONS.md](DECISIONS.md) — requirements, decisions and proposals.
- Existing execution foundation: [../diffmagic-docker/README.md](../diffmagic-docker/README.md), [PROGRESS.md](../diffmagic-docker/PROGRESS.md), [DECISIONS.md](../diffmagic-docker/DECISIONS.md).
- Materialization investigation: [../diffmagic-docker/MATERIALIZATION.md](../diffmagic-docker/MATERIALIZATION.md), [GitHub issue #36](https://github.com/etbrem/diffmagic-gitflow/issues/36).
- Historical GitHub App/browser POC: [../../engineering/diffmagic-gitflow/README.md](../../engineering/diffmagic-gitflow/README.md).
- [Conversation workspace playbook](../../../playbooks/conversations.md).

## Status

**DESIGN / OPEN — scope clarified 2026-12-18.** The hosted execution foundation exists, but production multi-user hosting and its security/operational gates are not yet demonstrated. First task is a source-level audit of the current service implementation, followed by a minimal implementation plan. No implementation or deployment is authorized by this documentation update.
