# Workspace index

## Bootstrap

1. [README.md](README.md) — objective, scope and non-goals.
2. [PROGRESS.md](PROGRESS.md) — current state, gates and next actions.
3. [NEXT_PROMPT](NEXT_PROMPT) — bounded next-session task.

## Task profiles

| Task | Read |
|---|---|
| Understand the complete design | README, ARCHITECTURE, DECISIONS |
| Implement issue-comment POC | POC, SECURITY, ARCHITECTURE |
| Reproduce the user-run local validation | LOCAL_VALIDATION, INSTALLATION, EVIDENCE |
| Build the runtime image | INSTALLATION, SECURITY, EVIDENCE |
| Fix upstream Diffmagic execution | EVIDENCE, INSTALLATION, then inspect current source at pinned commits |
| Design reusable adoption | ARCHITECTURE, POC, INSTALLATION |
| Review safety | SECURITY, POC |
| Continue project planning | PLAN, PROGRESS, DECISIONS |

## Canonical ownership

- Overall objective and scope: [README.md](README.md)
- System boundaries and data flow: [ARCHITECTURE.md](ARCHITECTURE.md)
- Accepted choices and open decisions: [DECISIONS.md](DECISIONS.md)
- POC command and execution contract: [POC.md](POC.md)
- Image build/install design: [INSTALLATION.md](INSTALLATION.md)
- Trigger and execution security: [SECURITY.md](SECURITY.md)
- Stages and acceptance criteria: [PLAN.md](PLAN.md)
- Audited source facts and limitations: [EVIDENCE.md](EVIDENCE.md)
- User-run installation/execution transcript and follow-ups: [LOCAL_VALIDATION.md](LOCAL_VALIDATION.md)
- Current status: [PROGRESS.md](PROGRESS.md)

The repository's shared working conventions are in [../../../playbooks/conversations.md](../../../playbooks/conversations.md) and [../../../playbooks/plan.md](../../../playbooks/plan.md).
