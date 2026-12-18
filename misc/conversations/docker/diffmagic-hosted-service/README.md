# Diffmagic Hosted Service: Anonymous Public + Authenticated Private Repositories

## Purpose
Design optional multi-user support for the Docker-hosted Diffmagic API, viewer and MCP service while preserving anonymous use of public GitHub repositories.

## Core requirement
**Anyone can use Diffmagic on a public GitHub repository without signing in.** GitHub authentication is optional, not a prerequisite. Anonymous visitors can submit and inspect their own public-repository runs. Sign-in and GitHub App installation are required only for private-repository access and account-scoped features.

A signed-in user's public-repository request may still use the unauthenticated public path. Do not force public requests through OAuth merely because the service supports accounts.

## Scope
- Anonymous public-repository execution.
- GitHub App sign-in and repository authorization for private repositories.
- Per-principal run, artifact, source and MCP access control.
- Credential resolution, cache isolation, quotas and retention.
- Compatibility with local and single-operator deployments.

## Out of scope
No semantic-pipeline changes, no requirement for distributed execution, no authentication wall for public repositories, and no implementation in this documentation task.

## Entry points
- [INDEX.md](INDEX.md), [PROGRESS.md](PROGRESS.md), [NEXT_PROMPT](NEXT_PROMPT)
- [DECISIONS.md](DECISIONS.md), [ARCHITECTURE.md](ARCHITECTURE.md)
- Existing Docker workspace: [../diffmagic-docker/README.md](../diffmagic-docker/README.md)
- Existing GitHub App/browser POC: [../../engineering/diffmagic-gitflow/README.md](../../engineering/diffmagic-gitflow/README.md)
- [Conversation workspace playbook](../../../playbooks/conversations.md)

## Status
AUDIT COMPLETE (2026-12-18, `main` @ `e3e5c15`). Serving code lives in `docker/`; anonymous **submission** works; **multi-tenant read isolation and private GitHub App auth are not implemented**. Canonical findings: [AUDIT.md](AUDIT.md). Next work: [NEXT_PROMPT](NEXT_PROMPT).
