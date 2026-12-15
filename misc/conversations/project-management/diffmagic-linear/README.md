# Diffmagic Linear project organization

## Purpose

Design and establish a clear, maintainable structure for organizing the full Diffmagic product and engineering backlog in the existing Linear **Diffmagic** project.

This workspace is the canonical planning record for the Linear organization effort. It covers project taxonomy, issue hierarchy, milestones, workflow states, routing metadata and the migration of existing work into Linear.

## Scope

- Inventory the Diffmagic product workstreams, repositories and existing conversation workspaces.
- Reconcile current implementation status and accepted product scope.
- Design a Linear project structure that supports human planning and eventual T3 agent execution.
- Map canonical GitHub workspaces, plans, PRs and evidence to concise Linear issues.
- Establish a low-duplication issue hierarchy, milestone strategy, status conventions and routing-label policy.
- Populate the Linear project only after the proposed structure and initial backlog are reviewed.

## Non-goals

- Replacing Git-backed conversation workspaces with Linear documents.
- Rewriting product architecture or changing implementation priorities by implication.
- Enabling automatic T3 dispatch as part of organizing the backlog.
- Creating or changing T3 projects, bot profiles, credentials, webhooks or Cloudflare routes.
- Merging code, deploying services, publishing images or running paid workloads.

## Entry points

- [PLAN.md](PLAN.md) — phases, proposed Linear structure and acceptance criteria.
- [PROGRESS.md](PROGRESS.md) — current status, decisions needed and next actions.
- [NEXT_PROMPT](NEXT_PROMPT) — bounded continuation prompt.
- [Linear Diffmagic project](https://linear.app/linear-personal34/project/diffmagic-4febb5f1d321).
- [Reusable Linear/T3 workflow guide](https://github.com/personal34/bots-backup/blob/research/t3-linear-workflows-20261215/shared/guides/linear.md).
- [Diffmagic instrumentation workspace](../docker/diffmagic-instrumentation/README.md).
- [Diffmagic Docker workspace](../docker/diffmagic-docker/README.md).
- [Diffmagic hosted-service workspace](../docker/diffmagic-hosted-service/README.md).
- [Diffmagic GitHub Actions workspace](../engineering/diffmagic-gitflow/README.md).

## Ownership and source of truth

- Product and implementation truth remains in the relevant source repositories, tests, PRs and canonical conversation workspaces.
- This workspace owns the rationale and plan for organizing that work in Linear.
- Linear owns the human-facing project backlog, priorities, dependencies, assignments, routing metadata and activity.
- T3 owns agent execution and runtime/thread state; GitHub owns code review and delivery.

Do not copy long investigations into Linear. Link the canonical source and put only the task brief, scope, acceptance criteria and prerequisites in each issue.
