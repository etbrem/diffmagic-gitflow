# Diffmagic Hosted Service: Anonymous Sessions and Manual ZIP Inputs

## Purpose
Build a self-contained hosted Diffmagic service where visitors can compare public Git revisions or upload two source snapshots (LHS and RHS ZIPs), without creating accounts or logging in.

The service assigns each visitor an anonymous principal/session for run ownership. This session credential is not a GitHub identity and does not grant access to private repositories.

## Accepted near-term scope
- Anonymous session identity and per-principal run/result/artifact/source/MCP ownership.
- Preserve the existing public Git repository + revision input.
- Add manual LHS + RHS source ZIP upload as a second input mode.
- Route both input modes through the same serialized queue, existing materialization layout, Diffmagic pipeline and result/artifact lifecycle.
- Add the minimum browser UI needed to choose and submit either input mode.
- Keep the service self-contained; no external auth/database service.

## Deferred
- GitHub OAuth, GitHub App, private repository access and user-account authentication.
- Public repository admission / ambient Git credential isolation work currently described as A2. Revisit separately if public-Git hosting remains in the near-term product scope.
- External identity/database services, distributed workers, multi-worker execution, Docker deployment redesign, engine/pipeline/report/viewer redesign.

## Canonical documents
- [INDEX.md](INDEX.md) — navigation and task profiles.
- [PROGRESS.md](PROGRESS.md) — current state and gates.
- [NEXT_PROMPT](NEXT_PROMPT) — fresh session handoff.
- [ANONYMOUS_ZIP_DESIGN.md](ANONYMOUS_ZIP_DESIGN.md) — current ZIP input design and acceptance criteria.
- [DECISIONS.md](DECISIONS.md) — accepted decisions and proposals.
- [ARCHITECTURE.md](ARCHITECTURE.md) — broader target architecture; private-repository sections are deferred.
- [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md) — historical Phase A plan; not the immediate roadmap.
- [AUDIT.md](AUDIT.md) and [EVIDENCE.md](EVIDENCE.md) — source audit and implementation evidence.
- [TRACKING.md](TRACKING.md) — existing Linear phase map.
- [Conversation workspace playbook](../../../playbooks/conversations.md).

## Current status
A1 anonymous principal/run ownership is implemented on `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` through `f1cb0a42a9acf162885d5d339d0e0da2af3a48ae`, with E-005 evidence. It is **awaiting human security review and acceptance**; do not mark it complete, merge it, or start A2 without explicit approval.

Manual LHS/RHS ZIP input is a newly accepted product direction and is documented in [ANONYMOUS_ZIP_DESIGN.md](ANONYMOUS_ZIP_DESIGN.md). It is **not implemented**. The design intentionally treats ZIP upload as an alternate materializer feeding the existing `FILES_DIR/lhs` and `FILES_DIR/rhs` pipeline contract.
