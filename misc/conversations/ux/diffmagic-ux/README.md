# Diffmagic UX (web app + MCP)

## Purpose

Design the product UX for Diffmagic when delivered as (1) a Docker-hosted web application and (2) an MCP server for coding agents. Ground designs in the original [Bitroix1/change_viewer](https://github.com/Bitroix1/change_viewer) Electron viewer, upstream [Bitroix1/diffmagic](https://github.com/Bitroix1/diffmagic) outputs, and the current `app/` + `docker/` stack on `main` (API + MCP).

## Scope

- Research and UX specifications only (no production implementation in this workspace).
- Clickable static HTML prototype under `prototype/` using public Kafka fixture shapes from `change_viewer`.
- Phased roadmap sized for small PRs.

## Non-goals

- Changing pipeline algorithms, viewer security model for GitHub OAuth POC, or publishing Docker images.
- Replacing the paused GitHub App / gh-pages workstream ([docker workspace D-001](../../docker/diffmagic-docker/DECISIONS.md#d-001--docker-is-the-current-focus-the-appgitflow-poc-is-kept-and-paused)).

## Status

**OPEN** — design draft on branch `cursor/diffmagic-ux-design-27c0`, DRAFT PR.

## Entry links

| Document | Role |
|---|---|
| [INDEX.md](INDEX.md) | Navigation and loading profiles |
| [PROGRESS.md](PROGRESS.md) | Snapshot, gates, next actions |
| [NEXT_PROMPT](NEXT_PROMPT) | Session bootstrap |
| [DECISIONS.md](DECISIONS.md) | UX design decisions |
| [RESEARCH.md](RESEARCH.md) | change_viewer + Diffmagic intended usage |
| [UX_APP.md](UX_APP.md) | Web application UX |
| [UX_MCP.md](UX_MCP.md) | MCP agent UX |
| [ROADMAP.md](ROADMAP.md) | Implementation phases |
| [prototype/](prototype/) | Static HTML mockups |

Playbook: [../../../playbooks/conversations.md](../../../playbooks/conversations.md).