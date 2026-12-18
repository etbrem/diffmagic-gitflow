# Linear tracking

Phase A is tracked in the Diffmagic project in the Linear-personal34 team.

- Parent: [LIN-20 — Implement Phase A: public multi-tenant hosted-service MVP](https://linear.app/linear-personal34/issue/LIN-20/implement-phase-a-public-multi-tenant-hosted-service-mvp)
- A1: [LIN-21 — Principal identity and run ownership](https://linear.app/linear-personal34/issue/LIN-21/phase-a1-principal-identity-and-run-ownership)
- A2: [LIN-22 — Public repository admission and credential isolation](https://linear.app/linear-personal34/issue/LIN-22/phase-a2-public-repository-admission-and-credential-isolation)
- A3: [LIN-23 — Security integration and regression verification](https://linear.app/linear-personal34/issue/LIN-23/phase-a3-security-integration-and-regression-verification)

Dependency graph: A1 → A2 → A3 (A3 also depends directly on A1). All phase issues are children of LIN-20.

## Canonical supporting material
- [Phase A design](PHASE_A_DESIGN.md)
- [Source audit](AUDIT.md)
- [Evidence ledger](EVIDENCE.md)
- [Architecture](ARCHITECTURE.md)
- [Conversation workspace playbook](../../../playbooks/conversations.md)

Linear issue descriptions contain the detailed scope, acceptance criteria, boundaries, and relevant GitHub links. Keep this file as the compact navigation map; do not duplicate issue descriptions here.


## Near-term scope update (2026-12-18)

The immediate next feature is anonymous manual LHS/RHS ZIP input, not GitHub authentication. A1 / LIN-21 remains subject to human security review and explicit acceptance. LIN-22 / A2 (public repository admission and credential isolation) is deferred and must not be treated as the next automatic task. Create a separate ZIP-upload issue under LIN-20 after the archive/API/worker contract is finalized; do not repurpose LIN-22. See [ANONYMOUS_ZIP_DESIGN.md](ANONYMOUS_ZIP_DESIGN.md).
