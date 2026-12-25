# Workspace index

## Bootstrap
1. [README.md](README.md) — purpose, scope, non-goals.
2. [PROGRESS.md](PROGRESS.md) — current snapshot, next actions, gates.
3. [NEXT_PROMPT](NEXT_PROMPT) — bounded task for the next session.

## Task profiles

| Task | Read |
|---|---|
| Reorganize directories (first task) | PROGRESS, DECISIONS D-005, [DESIGN.md § Target repository layout](DESIGN.md#target-repository-layout) |
| Build the image and `run` CLI | DESIGN (Toolchain, Hard constraints, Input preparation, Artifact layout, Proposed design) |
| Serve the viewer locally | DESIGN (Viewer local mode, Proposed design: serve) |
| Investigate or replace changed-file materialization | [MATERIALIZATION.md](MATERIALIZATION.md), then inspect the current materializer and tests |
| Review decisions | DECISIONS |
| Understand the paused App/gitflow POC | [../../engineering/diffmagic-gitflow/README.md](../../engineering/diffmagic-gitflow/README.md) |
| Explore future hosted multi-user support | [../diffmagic-hosted-service/README.md](../diffmagic-hosted-service/README.md), then its INDEX/ARCHITECTURE |

## Canonical ownership

- Purpose, scope, non-goals: [README.md](README.md)
- Current state, next actions, gates: [PROGRESS.md](PROGRESS.md)
- Accepted and proposed decisions: [DECISIONS.md](DECISIONS.md)
- Changed-file materialization investigation and proposal: [MATERIALIZATION.md](MATERIALIZATION.md)
- Technical findings, reference code, design, phases, open questions: [DESIGN.md](DESIGN.md)
