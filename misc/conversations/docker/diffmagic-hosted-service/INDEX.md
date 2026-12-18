# Workspace index

## Bootstrap
1. [README.md](README.md) — product scope and boundaries.
2. [PROGRESS.md](PROGRESS.md) — current state, gates and next actions.
3. [NEXT_PROMPT](NEXT_PROMPT) — fresh session handoff.

## Task profiles

| Task | Read |
|---|---|
| **A1 security review** | [PROGRESS.md](PROGRESS.md), [EVIDENCE.md](EVIDENCE.md) E-005, [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md), actual A1 branch diff |
| **Anonymous ZIP upload design/implementation** | [ANONYMOUS_ZIP_DESIGN.md](ANONYMOUS_ZIP_DESIGN.md), [docker/API.md](../../../../docker/API.md), [docker/entrypoint.sh](../../../../docker/entrypoint.sh), [scripts/materialize-public-git.py](../../../../scripts/materialize-public-git.py), [scripts/diffmagic-pipeline.sh](../../../../scripts/diffmagic-pipeline.sh) |
| Source audit/history | [AUDIT.md](AUDIT.md), [EVIDENCE.md](EVIDENCE.md) |
| Broader architecture | [ARCHITECTURE.md](ARCHITECTURE.md), [DECISIONS.md](DECISIONS.md) |
| Existing Docker behavior | [../diffmagic-docker/README.md](../diffmagic-docker/README.md) and [docker/API.md](../../../../docker/API.md) |
| Deferred GitHub App/private repository design | [ARCHITECTURE.md](ARCHITECTURE.md) §3–5; [DECISIONS.md](DECISIONS.md) D-005–D-009 |

- Linear tracking: [TRACKING.md](TRACKING.md).
- Conversation workspace playbook: [../../../playbooks/conversations.md](../../../playbooks/conversations.md).

## Canonical ownership
- Purpose and current scope: README.md
- Navigation: INDEX.md
- Current state and gates: PROGRESS.md
- Session handoff: NEXT_PROMPT
- ZIP input contract: ANONYMOUS_ZIP_DESIGN.md
- Accepted decisions/proposals: DECISIONS.md
- Broader future architecture: ARCHITECTURE.md
- Historical Phase A plan: PHASE_A_DESIGN.md
- Source audit: AUDIT.md
- Test/implementation evidence: EVIDENCE.md
- Tracking map: TRACKING.md
- Implementation truth: source code, configuration and tests
