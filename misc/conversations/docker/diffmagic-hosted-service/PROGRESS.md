# Progress

**Snapshot (2026-12-18):** Source audit and Phase A design review are complete. The Phase A security refinements are now recorded in [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md). Linear tracking is created: parent [LIN-20](https://linear.app/linear-personal34/issue/LIN-20/implement-phase-a-public-multi-tenant-hosted-service-mvp), with A1 [LIN-21](https://linear.app/linear-personal34/issue/LIN-21/phase-a1-principal-identity-and-run-ownership), A2 [LIN-22](https://linear.app/linear-personal34/issue/LIN-22/phase-a2-public-repository-admission-and-credential-isolation), and A3 [LIN-23](https://linear.app/linear-personal34/issue/LIN-23/phase-a3-security-integration-and-regression-verification).

## Current state
- Read-only audit: complete. See [AUDIT.md](AUDIT.md) and [EVIDENCE.md](EVIDENCE.md) E-001.
- Phase A1 (LIN-21): on `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` from `main` @ `54175651691e33ecaeedb831a350b38d1443195e`. Evidence: E-003–**E-010** (F-01/F-02 credential follow-ups). **Awaiting owner acceptance — not complete / not merged.**
- Documentation branch `cursor/hosted-service-audit-606f` unchanged at `a0ce36555e257c071218a658c77fbcec0de627c3`.
- A2/A3: not started.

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

## Phase A1 (LIN-21)
- [x] Auth modes `local` / `operator` / `multi` with unset→operator-when-key inference.
- [x] Signed principal token lifecycle (`docker/principal_token.py`, documented in `docker/API.md`).
- [x] Central `access_policy` choke point; run authorization before queue/filesystem reads.
- [x] Principal ownership persisted on jobs; principal-scoped dedupe in `multi`.
- [x] REST zip/source routes and HTTP MCP tools + both resources enforce ownership.
- [x] Legacy/orphan runs operator-only in `multi`.
- [x] Security remediation (request-scoped principals, credential conflicts, list/source ordering) — E-004.
- [x] Second-pass corrections (malformed auth vs mint, job id binding, strict base64url, MCP/proxy tests) — E-005.
- [x] Third-pass queue load/list binding + exact MCP `404` evidence — E-006.
- [x] MCP helper/fixture hardening (no synthetic 404; owner path per tool) — E-007.
- [x] Final review gate (strict resource error parsing, E-007 suite re-run, cumulative matrix) — E-008.
- [x] Owner review F-01 — duplicate principal cookie + API-key-as-cookie fail-closed; E-009 transcript — **not acceptance**.
- [x] Owner review F-02 — multi `Cookie` header fields + expired-token regressions; E-010 transcript — **not acceptance**.
- [ ] **Owner acceptance** (no PR opened; **do not start A2/ZIP** until explicit sign-off).

## Next actions
1. Owner review: branch `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161`, diff from `54175651691e33ecaeedb831a350b38d1443195e`, [A1_CUMULATIVE_REVIEW.md](A1_CUMULATIVE_REVIEW.md), [EVIDENCE.md](EVIDENCE.md) E-010 + [E010-test-transcript.txt](E010-test-transcript.txt).
2. Explicit approval required before A2; no merge assumed.

## Gates
- No cross-principal run/result/source/artifact/MCP disclosure.
- Authorization precedes queue lookup, discovery, and filesystem artifact access.
- Legacy/orphan data is not exposed to anonymous principals in multi mode.
- Existing local/operator behavior remains compatible.
- Public admission and no ambient credentials in multi mode are A2 gates.
- End-to-end REST/MCP and anonymous public path are A3 gates.
