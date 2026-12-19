# Progress

**Snapshot (2026-12-19):** Source audit and Phase A design review are complete. The Phase A security refinements are now recorded in [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md). Linear tracking is created: parent [LIN-20](https://linear.app/linear-personal34/issue/LIN-20/implement-phase-a-public-multi-tenant-hosted-service-mvp), with A1 [LIN-21](https://linear.app/linear-personal34/issue/LIN-21/phase-a1-principal-identity-and-run-ownership), A2 [LIN-22](https://linear.app/linear-personal34/issue/LIN-22/phase-a2-public-repository-admission-and-credential-isolation), and A3 [LIN-23](https://linear.app/linear-personal34/issue/LIN-23/phase-a3-security-integration-and-regression-verification).

## Current state
- Read-only audit: complete. See [AUDIT.md](AUDIT.md) and [EVIDENCE.md](EVIDENCE.md) E-001.
- Phase A1 (LIN-21): **owner-accepted** on `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161`; review base `54175651691e33ecaeedb831a350b38d1443195e`, code HEAD `7d1a7de5edaf1d0e486d557fcb758a7fd8ebe14e`, E-010 evidence, and final documentation snapshot `eca239034d6e2e79d1bccf14de1b60c977f1cba9`. A1 remains unmerged; accepted limitations are recorded in `A1_CUMULATIVE_REVIEW.md`.
- Documentation branch `cursor/hosted-service-audit-606f` unchanged at `a0ce36555e257c071218a658c77fbcec0de627c3`.
- Phase A2 (LIN-22): **owner-accepted 2026-12-19** at documented HEAD `6b3b5043ed26601ab980bb7ec938022355cdb2de`, with both E-013 limitations explicitly retained. Acceptance is recorded in the LIN-22 Linear discussion; it does not claim either limitation is fixed. No PR or merge.
- Phase A3 (LIN-23): verification on `etbrem3/lin-23-phase-a3-security-integration-and-regression` from accepted A2 HEAD `6b3b5043ed26601ab980bb7ec938022355cdb2de`. Integration tests, inventory, E-015–E-018. Owner **disposition 2026-12-19** accepts documented residuals (worker log/pipeline exposure, legacy `files/` test gap, evidence retention limits) to proceed; limitations remain visible for future work. Manual ZIP **blocked**; live GitHub / full pipeline E2E **not claimed**.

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

## Phase A2 (LIN-22) — implementation and validation

- [x] Unauthenticated GitHub metadata admission (enqueue + execute rechecks), sanitized errors, no Authorization on admission HTTP.
- [x] Multi-mode Git isolation: minimal env rebuild, separate `multi-public` cache, local config scrub, credential-helper/SSH/askpass disable, hook disable/scrub, proxy/`NETRC`/`GITHUB_PAT` stripping.
- [x] Source fallback: no server token in `multi`; trusted-host + no-redirect policy for `public_only` fetches.
- [x] Principal-scoped dedupe; local/operator regressions preserved in test suites.
- [x] Executable validation recorded in E-012 (17 script suites; real `git` subprocess tests in `test-git-security.py`).
- [x] Independent cumulative A2 security review completed; two residual limitations recorded in E-013 and the design constraints.
- [x] Explicit owner acceptance recorded 2026-12-19, acknowledging both E-013 limitations without claiming remediation.

## Phase A3 (LIN-23) — planning and verification
- [x] Owner accepted A2 with both E-013 limitations retained.
- [x] Dedicated A3 branch created from accepted A2 HEAD; A2 history remains unchanged.
- [x] Initial requirement-to-test matrix and staged verification plan recorded in `A3_TEST_PLAN.md`.
- [x] Serving-layer inventory recorded (`A3_INVENTORY.md`); manual upload confirmed absent (blocked).
- [x] Initial A3 REST/MCP, legacy/orphan, cache-backed `get_source`, public POST→queue (mocked), failure-path, local/operator, E-013 characterization and hook sentinel tests.
- [x] Cumulative A1/A2 scripts + `test-a3-integration.py` executed (E-015).
- [x] Same-session self-assessment (`A3_CUMULATIVE_REVIEW.md`).
- [ ] Live GitHub admission/fetch and full pipeline E2E (explicitly not claimed).
- [ ] Manual ZIP criterion (blocked pending owner scope).
- [x] Independent cumulative security review — agent `bc-6f88fab6-b9f9-5fa5-9102-01b47a18cc89` at HEAD `2effe74a8188d98eb288acf4f888926067f3a7b0` (E-017); full report not archived in-repo.
- [x] Owner disposition — accepts documented A3 residuals for next phase (E-018); not treated as resolved.
- [ ] Optional future work: pipeline log redaction, legacy `files/` HTTP regression, live GitHub / E2E / manual ZIP (blocked or open per plan).

## Next actions (post-disposition)
1. Next product phase per owner; LIN-23 serving-layer verification branch is evidence-complete within accepted limitations.
2. Future remediation (if prioritized): worker log sanitization on pipeline responses; optional legacy `.../files/...` test; E-013 hardening if threat model requires.
3. Do not claim live GitHub, full pipeline E2E, or manual ZIP without new authorized work.

## Gates
- No cross-principal run/result/source/artifact/MCP disclosure.
- Authorization precedes queue lookup, discovery, and filesystem artifact access.
- Legacy/orphan data is not exposed to anonymous principals in multi mode.
- Existing local/operator behavior remains compatible.
- Public admission and no ambient credentials in multi mode are A2 gates.
- End-to-end REST/MCP and anonymous public path are A3 gates.
