# Workspace index

## Bootstrap
1. [README.md](README.md) — purpose, boundaries and desired outcome.
2. [PROGRESS.md](PROGRESS.md) — current status, next actions and gates.
3. [NEXT_PROMPT](NEXT_PROMPT) — short task handoff.

## Task profiles

| Task | Read |
|---|---|
| Understand the feature proposal | DESIGN.md |
| Understand the research basis | PAPER_REVIEW.md |
| Verify repository behavior and data shapes | EVIDENCE.md; then inspect linked source files at current HEAD |
| Design report fields and API response examples | DESIGN.md, EVIDENCE.md, parent workspace REPORT_SCHEMA.md |
| Implement the first increment | DESIGN.md sections 3–9, EVIDENCE.md, then current source/tests |
| Review security/privacy boundaries | DESIGN.md section 8 and parent workspace REPORT_SCHEMA.md |
| Validate semantics and source mapping | EVIDENCE.md and the real fixtures; inspect the full pipeline output shape |
| MCP token-efficiency audit (current gaps) | MCP_TOKEN_AUDIT.md |
| Plan MCP payload and tool improvements | MCP_IMPROVEMENT_ROADMAP.md; then MCP_TOKEN_AUDIT.md §2 |
| Implement Tier 1–2 roadmap items | MCP_IMPROVEMENT_ROADMAP.md, DESIGN.md, EVIDENCE.md §19+, current `docker/mcp_server.py` / `semantic_report.py` |

## Canonical ownership

- Objective and scope: [README.md](README.md)
- Feature/API design and priorities: [DESIGN.md](DESIGN.md)
- Paper concepts and design implications: [PAPER_REVIEW.md](PAPER_REVIEW.md)
- Verified implementation facts and open questions: [EVIDENCE.md](EVIDENCE.md)
- MCP token audit and measurements: [MCP_TOKEN_AUDIT.md](MCP_TOKEN_AUDIT.md)
- Prioritized MCP improvements (proposal): [MCP_IMPROVEMENT_ROADMAP.md](MCP_IMPROVEMENT_ROADMAP.md)
- Current task/gates: [PROGRESS.md](PROGRESS.md)
- Session handoff: [NEXT_PROMPT](NEXT_PROMPT)

## Related workspace

The parent [Diffmagic Gitflow workspace](../diffmagic-gitflow/README.md) owns execution, artifact lifecycle, GitHub Pages distribution and the separate source-free viewer projection. Read its [REPORT_SCHEMA.md](../diffmagic-gitflow/REPORT_SCHEMA.md) before changing anything involving the static viewer or public artifact payloads.

## Context-loading rule

Do not preload the parent workspace. Open only relevant linked sections when needed. Inspect current source and tests before treating recorded implementation facts as current.
