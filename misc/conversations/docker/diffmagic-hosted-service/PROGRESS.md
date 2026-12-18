# Progress

**Snapshot (2026-12-19):** Source audit and Phase A design review are complete. The Phase A security refinements are now recorded in [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md). Linear tracking is created: parent [LIN-20](https://linear.app/linear-personal34/issue/LIN-20/implement-phase-a-public-multi-tenant-hosted-service-mvp), with A1 [LIN-21](https://linear.app/linear-personal34/issue/LIN-21/phase-a1-principal-identity-and-run-ownership), A2 [LIN-22](https://linear.app/linear-personal34/issue/LIN-22/phase-a2-public-repository-admission-and-credential-isolation), and A3 [LIN-23](https://linear.app/linear-personal34/issue/LIN-23/phase-a3-security-integration-and-regression-verification).

## Current state
- Read-only audit: complete. See [AUDIT.md](AUDIT.md) and [EVIDENCE.md](EVIDENCE.md) E-001.
- Phase A1 (LIN-21): **owner-accepted** on `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161`; review base `54175651691e33ecaeedb831a350b38d1443195e`, code HEAD `7d1a7de5edaf1d0e486d557fcb758a7fd8ebe14e`, E-010 evidence, and final documentation snapshot `eca239034d6e2e79d1bccf14de1b60c977f1cba9`. A1 remains unmerged; accepted limitations are recorded in `A1_CUMULATIVE_REVIEW.md`.
- Documentation branch `cursor/hosted-service-audit-606f` unchanged at `a0ce36555e257c071218a658c77fbcec0de627c3`.
- Phase A2 (LIN-22): started on fresh branch `cursor/lin-22-phase-a2-public-repository-admission-and-credential-isolation`, created from the accepted A1 tip `eca239034d6e2e79d1bccf14de1b60c977f1cba9` so A1 interfaces are present without merging to `main`. Initial A2 implementation is committed through `705e6168b92aa8df85eafcc9c0bc1fe1f073c614`; admission gates, Git environment isolation, and focused tests are added. Static review and executable test verification remain outstanding.
- A3 (LIN-23): not started.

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
- [x] **Owner acceptance** — explicitly approved by the owner in this conversation on 2026-12-19; acceptance applies to the reviewed A1 scope and documented limitations. No PR or merge is implied.

## Phase A2 initial implementation (not yet validated)

- [x] Added unauthenticated GitHub metadata admission with redirect rejection, bounded response size, timeout, strict public visibility classification, and sanitized failure reasons.
- [x] Enforced admission before enqueue; worker checks again before SHA resolution and immediately before pipeline launch.
- [x] Added generic client-facing denial and reason-only structured server diagnostics.
- [x] Disabled ambient GitHub token headers in multi-mode source fallback.
- [x] Added multi-mode Git environment isolation, a separate public cache, local Git config scrubbing (credential helpers, includes, URL rewrites, extra headers, credential-bearing remotes), and pipeline/materializer environment sanitization.
- [x] Added focused admission and Git isolation tests, including a configured credential-helper sentinel test, local config/remote credential scrubbing, explicit public-only source fallback, principal-scoped dedupe, and local/operator preservation checks.
- [ ] Execute tests and independently review all Git transport/configuration paths. No test pass is claimed yet.

## Next actions
1. Independently review the cumulative A2 diff, especially Git config precedence, cache isolation, source fallback, and every subprocess path.
2. Run the new admission/Git isolation tests plus existing source, queue, API, multi-tenant, and MCP suites in a local checkout; fix all failures and record exact evidence.
3. Complete missing compatibility/dedupe and redirect/rate-limit coverage. A3 remains a separate phase.

## Gates
- No cross-principal run/result/source/artifact/MCP disclosure.
- Authorization precedes queue lookup, discovery, and filesystem artifact access.
- Legacy/orphan data is not exposed to anonymous principals in multi mode.
- Existing local/operator behavior remains compatible.
- Public admission and no ambient credentials in multi mode are A2 gates.
- End-to-end REST/MCP and anonymous public path are A3 gates.
