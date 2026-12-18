# Progress

**Snapshot (2026-12-18):** Source audit and Phase A design review are complete. The Phase A security refinements are now recorded in [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md). Linear tracking is created: parent [LIN-20](https://linear.app/linear-personal34/issue/LIN-20/implement-phase-a-public-multi-tenant-hosted-service-mvp), with A1 [LIN-21](https://linear.app/linear-personal34/issue/LIN-21/phase-a1-principal-identity-and-run-ownership), A2 [LIN-22](https://linear.app/linear-personal34/issue/LIN-22/phase-a2-public-repository-admission-and-credential-isolation), and A3 [LIN-23](https://linear.app/linear-personal34/issue/LIN-23/phase-a3-security-integration-and-regression-verification).

## Current state
- Read-only audit: complete; baseline `main` at `e3e5c1526f15ed0a45f4052efada817b0b94fbe4`. See [AUDIT.md](AUDIT.md) and [EVIDENCE.md](EVIDENCE.md).
- Phase A architecture: reviewed and refined; no implementation yet. See [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md).
- Tracking: [TRACKING.md](TRACKING.md) is the canonical Linear issue map.
- Current documentation branch: `cursor/hosted-service-audit-606f`; verify live HEAD before continuing.
- No app/source code has been changed as part of this planning update.

## Accepted constraints
- Public GitHub repositories must work without sign-in, OAuth, GitHub App installation, or a supplied GitHub token.
- Preserve local and single-operator behavior.
- Phase A multi mode is public-repository-only; private GitHub App access is a later, separate phase.
- Serving layer only: existing pipeline is an opaque dependency.
- No engine, Java/JDT, Difftastic, semantic pipeline, report schema/projection, viewer UX redesign, Docker deployment redesign, or concurrency work.
- Keep the serialized queue; no evidence currently justifies multi-worker execution.
- No deployment or release work.

## Phase A delivery
1. **A1 — Principal identity and run ownership** ([LIN-21](https://linear.app/linear-personal34/issue/LIN-21/phase-a1-principal-identity-and-run-ownership)): auth modes, token lifecycle, principal propagation, centralized REST/MCP ownership checks, operator compatibility, legacy/orphan isolation.
2. **A2 — Public repository admission and credential isolation** ([LIN-22](https://linear.app/linear-personal34/issue/LIN-22/phase-a2-public-repository-admission-and-credential-isolation)): enqueue/execute public visibility checks, fail-closed behavior, complete ambient Git credential audit/isolation, principal-scoped dedupe, sanitized diagnostics. Depends on A1.
3. **A3 — Security integration and regression verification** ([LIN-23](https://linear.app/linear-personal34/issue/LIN-23/phase-a3-security-integration-and-regression-verification)): real REST + HTTP MCP tests, migration/legacy/orphan coverage, public anonymous E2E, compatibility and final security review. Depends on A1 and A2.

## Mandatory review refinements
- Invalid/expired supplied principal tokens are rejected, not silently replaced. Document expiry, renewal, loss, stateless revocation limits, and secret-rotation effects.
- Operator API key is an administrative all-runs credential, distinct from anonymous principal tokens.
- Audit Git credential helpers, system/global/repository config, askpass, credential stores, URL credentials, rewrites, and subprocess inheritance—not just environment variables.
- Orphaned artifact data and legacy jobs without trustworthy ownership metadata are operator-only in multi mode.
- MCP tests must run with the declared dependency installed; skipped auth coverage is not a pass.
- Client errors remain generic while server diagnostics retain sanitized reason codes for visibility denial, rate limit, outage, timeout, and malformed response.

## Next actions
1. Start A1 on a fresh implementation branch from the current intended base; verify repository, branch, HEAD, clean/dirty state, remotes, and the latest design.
2. Resolve the A1 token lifecycle contract before touching implementation.
3. Implement only A1; run focused tests including installed MCP dependency; update evidence and docs.
4. Do not start A2 until A1's acceptance criteria pass and the integration owner reviews the diff.

## Gates
- No cross-principal run/result/source/artifact/MCP disclosure.
- Authorization precedes queue lookup, discovery, and filesystem artifact access.
- Legacy/orphan data is not exposed to anonymous principals in multi mode.
- Existing local/operator behavior remains compatible.
- Public admission and no ambient credentials in multi mode are A2 gates.
- End-to-end REST/MCP and anonymous public path are A3 gates.
