# Workspace index

## Bootstrap
1. [README.md](README.md) — purpose, scope and constraints.
2. [PROGRESS.md](PROGRESS.md) — current status, next actions and gates.
3. [NEXT_PROMPT](NEXT_PROMPT) — bounded next-session task.

## Task profiles
| Task | Read |
|---|---|
| Existing timing output | [INVESTIGATION.md § Existing timing](INVESTIGATION.md#1-existing-timing) |
| Trace upstream execution | [INVESTIGATION.md § Pipeline boundaries](INVESTIGATION.md#2-pipeline-boundaries) |
| Java/JDT instrumentation | [INVESTIGATION.md § Java/JDT](INVESTIGATION.md#3-java-jdt-instrumentation) |
| Difftastic instrumentation | [INVESTIGATION.md § Difftastic](INVESTIGATION.md#4-difftastic-instrumentation) |
| Python instrumentation | [INVESTIGATION.md § Python post-processing](INVESTIGATION.md#5-python-post-processing) |
| Patch overlay | [INVESTIGATION.md § Patch-overlay design](INVESTIGATION.md#7-patch-overlay-design) |
| Validation | [INVESTIGATION.md § Validation](INVESTIGATION.md#8-validation-plan) |
| Risks and open questions | [INVESTIGATION.md § Open questions](INVESTIGATION.md#9-open-questions) |

## Canonical ownership
- Purpose and constraints: README.md
- Current status and task ownership: PROGRESS.md
- Next-session instructions: NEXT_PROMPT
- Technical findings, metrics and implementation design: INVESTIGATION.md

## Related workspaces
- [Docker runtime and pipeline workspace](../diffmagic-docker/README.md) — authoritative Docker/runtime design and implementation context.
- [Engineering Gitflow workspace](../../engineering/diffmagic-gitflow/README.md) — earlier GitHub Actions execution design and source-level pipeline audit.
