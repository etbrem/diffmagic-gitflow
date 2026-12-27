# Diffmagic Docker (CLI + local web host)

## Purpose

Package the existing Diffmagic pipeline as a Docker image that runs locally as a CLI (`run`) and can optionally serve the report viewer as a local web host (`serve`). Phase 1 targets **public repositories only**, so no GitHub login or credentials are needed.

This is the current focus. The GitHub App / OAuth / gh-pages viewer / reusable-gitflow POC is **kept and paused**, not removed ([D-001](DECISIONS.md#d-001--docker-is-the-current-focus-the-appgitflow-poc-is-kept-and-paused)).

## Scope (phase 1)

- A multi-stage image containing the pinned compiled tools and runtime scripts.
- `docker run ... run <repo> <before> <after> --out DIR`: clone a public repo, stage only the changed files, run the pipeline, write the same artifact folder/ZIP the Action produces.
- `docker run ... serve`: serve the viewer and a list of local results from a data volume.
- A viewer local mode that needs no GitHub sign-in.
- First task: reorganize the repository into `docker/`, `app/`, `scripts/` ([D-005](DECISIONS.md#d-005--repository-directory-layout)).

## Non-goals (now)

- Removing or rewriting the GitHub App, OAuth, gh-pages site or reusable workflows.
- Private repositories, GitHub login or stored credentials.
- A hosted website, REST API or MCP server (future, [D-004](DECISIONS.md#d-004--future-self-hosted-website-rest-api-and-mcp-server-deferred)).
- Changing Diffmagic's semantic algorithm, or publishing an image to a registry.

## Entry links

- [PROGRESS.md](PROGRESS.md) — current snapshot, next actions, gates.
- [NEXT_PROMPT](NEXT_PROMPT) — bootstrap for the cloud coding agent starting phase 1.
- [DECISIONS.md](DECISIONS.md) — accepted decisions and proposals.
- [DESIGN.md](DESIGN.md) — investigation findings, reference code, proposed design, phases, open questions.
- Playbook: [../../../playbooks/conversations.md](../../../playbooks/conversations.md).
- Earlier POC workspace (kept): [../../engineering/diffmagic-gitflow/README.md](../../engineering/diffmagic-gitflow/README.md).
- Future hosted multi-user service design: [../diffmagic-hosted-service/README.md](../diffmagic-hosted-service/README.md). This design preserves anonymous public-repository use while adding optional authenticated private-repository access.
- Hosting provider and cost investigation: [../diffmagic-hosting-costs/README.md](../diffmagic-hosting-costs/README.md). This documents the single-host OVH/AWS comparison; no deployment is performed there.
