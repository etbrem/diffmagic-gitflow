# Progress

**Snapshot (2026-12-18):** The near-term product scope is now anonymous sessions plus two input modes: existing public Git revision comparisons and manual LHS/RHS source ZIP uploads. GitHub login/private-repository authentication is deferred. See [ANONYMOUS_ZIP_DESIGN.md](ANONYMOUS_ZIP_DESIGN.md).

## Current state

- Read-only source audit and initial hosted-service design: complete; see [AUDIT.md](AUDIT.md) and [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md).
- A1 / LIN-21 anonymous principal and run ownership: implementation branch `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161`, latest reported commit `f1cb0a42a9acf162885d5d339d0e0da2af3a48ae`. E-005 records the second-pass security fixes and reported tests.
- **A1 status: awaiting human security review and acceptance.** Do not call it accepted, open a PR, merge, or start A2 until the owner explicitly approves it.
- Anonymous ZIP input: product direction accepted; design documented; no code or API/UI implementation yet.
- Documentation-only planning branch: `cursor/anonymous-session-zip-upload-plan-20261218`, based on A1 commit `f1cb0a42a9acf162885d5d339d0e0da2af3a48ae`.
- A2/A3: not started. GitHub OAuth/App/private-repository support: deferred.

## Accepted near-term scope

1. Anonymous principal/session identity owns each visitor's runs. This is not login and does not authenticate to GitHub.
2. Existing public Git repository + before/after revision workflow remains supported.
3. Add manual upload of two source ZIPs (LHS and RHS).
4. Both inputs use the same serialized queue, shared `FILES_DIR/lhs` + `FILES_DIR/rhs` layout, existing Diffmagic pipeline, artifact packaging and run ownership/access policy.
5. Add only the browser controls needed to select and submit the two input modes.
6. Keep the deployment self-contained; no external identity/database dependency.

## Explicit boundaries

- No GitHub OAuth, GitHub App, private-repository access, user accounts or per-user GitHub credentials in this workstream.
- No A2 public-repository admission / ambient Git credential isolation until separately reconsidered.
- Preserve the serialized queue; request-identity concurrency tests do not authorize parallel pipeline workers.
- No Diffmagic engine, Java/JDT, Difftastic, semantic pipeline, report schema, or viewer redesign.
- No Docker deployment redesign, deployment or release work.
- No external Supabase/hosted database. Do not introduce SQLite absent a demonstrated need.

## Next actions and gates

1. **Human security review of A1:** inspect the complete cumulative diff against `main` and E-005, including the latest real REST + HTTP MCP proof. Resolve any remaining findings. A1 must be explicitly accepted by the owner before proceeding.
2. **Finalize ZIP implementation contract:** inspect current upload/request handling, queue worker invocation and pipeline integration. Resolve archive-root semantics, configurable size/entry/expansion limits, staging atomicity, cleanup/retry behavior and provenance.
3. Create a dedicated Linear issue under LIN-20 for ZIP pair upload after the contract is settled; do not repurpose LIN-22 (A2).
4. Implement backend ZIP ingestion/materializer and actual HTTP/security tests.
5. Integrate the browser LHS/RHS upload UI and reuse existing run/result/download flow.
6. Conduct adversarial archive, cross-principal, Git regression, cleanup/restart and full-diff review.

## Existing A1 evidence

- [EVIDENCE.md](EVIDENCE.md) E-003/E-004/E-005 records the implementation and reported tests.
- E-005 reports Python 3.12.3 and `mcp==1.30.0`, actual REST + Streamable HTTP MCP via `/mcp`, malformed credential handling, strict ownership metadata, and security tests. This is reported implementation evidence, not human acceptance.

## Gates

- No cross-principal run/result/source/upload/artifact/MCP disclosure.
- Authorization precedes queue lookup, filesystem discovery and artifact/upload reads.
- Invalid/malformed/expired supplied session credentials never silently mint a replacement.
- Both ZIPs validate and stage atomically before a runnable job is queued.
- ZIP extraction cannot escape its run workspace and is bounded against archive bombs.
- Git and ZIP inputs converge on the existing pipeline layout and artifact lifecycle.
- Existing local/operator behavior and Git submission remain compatible.
- Serialized queue and Docker deployment architecture remain unchanged.
