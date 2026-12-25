# LIN-11 workspace index

## Quick start

Read, in order:

1. [README.md](README.md) — purpose and boundaries.
2. [PROGRESS.md](PROGRESS.md) — current state, gates and next actions.
3. [NEXT_PROMPT](NEXT_PROMPT) — bounded next task.

## Task profiles

| Task | Read |
|---|---|
| Implement upload backend | [CONTRACT.md](CONTRACT.md) §§ API, lifecycle, limits, ZIP security; [PLAN.md](PLAN.md) backend phase; inspect current `docker/serve.py`, `docker/api_service.py`, `docker/run_queue.py` |
| Integrate pipeline | [CONTRACT.md](CONTRACT.md) §§ run isolation and pipeline; [PLAN.md](PLAN.md) integration phase; inspect `scripts/materialize.py`, `scripts/diffmagic-pipeline.sh`, CLI implementation |
| Implement UI | [PLAN.md](PLAN.md) UI phase; existing [UX_APP.md](../../ux/diffmagic-ux/UX_APP.md); distinguish source upload from report ZIP loading |
| Security review | [CONTRACT.md](CONTRACT.md) § ZIP security and acceptance; [PLAN.md](PLAN.md) security test matrix |
| Regression review | [CONTRACT.md](CONTRACT.md) § compatibility; existing hosted-service [EVIDENCE.md](../diffmagic-hosted-service/EVIDENCE.md) |
| Historical foundation | Merged [PR #24](https://github.com/etbrem/diffmagic-gitflow/pull/24), [PR #25](https://github.com/etbrem/diffmagic-gitflow/pull/25), [PR #26](https://github.com/etbrem/diffmagic-gitflow/pull/26), for context only |

## Ownership map

- Requirements and boundaries: [README.md](README.md)
- Stable upload and execution contract: [CONTRACT.md](CONTRACT.md)
- Accepted choices and rationale: [DECISIONS.md](DECISIONS.md)
- Phases and test plan: [PLAN.md](PLAN.md)
- Current status and handoff: [PROGRESS.md](PROGRESS.md), [NEXT_PROMPT](NEXT_PROMPT)
- Implementation truth: repository source and tests.
- Verification truth: CI/test artifacts and later evidence entries in [EVIDENCE.md](EVIDENCE.md).

## Status vocabulary

**VERIFIED** means independently reproduced from source/tests/CI. **REPORTED** means observed in a tool or prior review but not independently reproduced in this task. **PROPOSED** means a design choice pending implementation proof. **OPEN** means unresolved.
