# Workspace index

## Bootstrap

1. [README.md](README.md) — purpose, ownership boundary and product requirements.
2. [PROGRESS.md](PROGRESS.md) — current status, tasks, gates and next action.
3. [NEXT_PROMPT](NEXT_PROMPT) — bounded source-audit assignment.

## Task profiles

| Task | Read |
|---|---|
| Quick start | README, PROGRESS, NEXT_PROMPT |
| Audit current implementation | ../diffmagic-docker/README.md, ../diffmagic-docker/PROGRESS.md, then inspect source; use ARCHITECTURE for target comparison |
| Job lifecycle and worker design | ARCHITECTURE §8; inspect queue/service source and tests |
| Anonymous public access | ARCHITECTURE §2; DECISIONS D-001–D-004 |
| Private repository authorization | ARCHITECTURE §3–5; DECISIONS D-005–D-008, D-012 |
| Tenant/run/artifact isolation | ARCHITECTURE §6–9 |
| Deployment and operations | README, PROGRESS, then inspect Dockerfile, compose/deployment files, configuration and runbooks |
| Materialization tradeoffs | ../diffmagic-docker/MATERIALIZATION.md and GitHub issue #36 |
| Historical GitHub App/browser POC | ../../engineering/diffmagic-gitflow/README.md; open its SECURITY/GITHUB_PAGES only for a specific reuse question |

## Canonical ownership

- Product scope and ownership boundary: README.md
- Navigation and loading profiles: INDEX.md
- Current status, tasks and gates: PROGRESS.md
- Current session instructions: NEXT_PROMPT
- Multi-user target architecture: ARCHITECTURE.md
- Requirements, decisions and proposals: DECISIONS.md
- Existing Docker/API/MCP implementation status: ../diffmagic-docker/README.md and ../diffmagic-docker/PROGRESS.md; verify against source
- Materializer investigation: ../diffmagic-docker/MATERIALIZATION.md
- Implementation truth: source code, configuration and tests

Do not duplicate the Docker workspace's implementation chronology here. This workspace owns the hosted-serving target and the gap between the current service and that target.
