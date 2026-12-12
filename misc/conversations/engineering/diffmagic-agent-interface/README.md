# Diffmagic Agent Interface

## Purpose

Design and implement an agent-oriented interface for Diffmagic Gitflow. Agents should receive concise, trustworthy explanations of semantic changes, precise before/after source locations, and useful navigation/evidence directly through MCP, instead of downloading and independently parsing raw pipeline artifacts.

This workspace covers the local Diffmagic Gitflow MCP/REST interface and semantic-report projection. It is separate from, but related to, the broader Gitflow execution, distribution and static-viewer work documented in [the parent workspace](../diffmagic-gitflow/README.md).

## Desired outcome

After a run completes, an agent should be able to:
1. Get a compact briefing describing the important change batches.
2. List and filter semantic components/change batches.
3. Inspect one batch with its likely source, causality ordering, related changed nodes and all relevant source ranges.
4. Retrieve bounded source context for a location.
5. Understand the complete textual diff, including miscellaneous/unbatched changes.
6. Know what analysis did not cover, what failed, and which changes remain unexplained.
7. Drill down to original Diffmagic artifacts when needed, without parsing them for routine work.

## Scope

- Inspect and reuse existing outputs and viewer projection behavior.
- Design a deterministic semantic report model.
- Expose it through the existing shared ApiService used by REST and MCP.
- Keep MCP tool descriptions and responses concise, bounded and discoverable.
- Preserve provenance and the ability to inspect original evidence.
- Add tests against representative real output fixtures and edge cases.

## Non-goals

- Reimplementing or changing Diffmagic's semantic matching, batching, name-resolution or causality algorithm.
- Replacing Difftastic, JDT or the existing Python post-processing.
- Making the local MCP interface identical to the source-free GitHub Pages viewer report. They have different trust and data-exposure boundaries.
- Claiming behavioral impact, correctness, API breakage or runtime effects from structural evidence alone.
- Making LLM calls mandatory for summaries.
- Broad redesign of GitHub Actions, distribution or the static viewer.

## Core design principle

Build a deterministic semantic-report projection over existing pipeline outputs and expose it through the current ApiService. The projection is an interpretation/navigation layer, not a second semantic diff engine. Keep raw artifacts accessible as evidence, but make them unnecessary for ordinary agent use.

## Status

Semantic MCP tools and projection schema **0.2.0** are on `main` (baseline `3dfcd89f`). PR #32 now carries the token-efficiency implementation and tests: compact component views, member pagination, text formats, file inventory, path/query filters, and unassigned coverage excerpts. CI and corpus byte measurements remain explicit verification gates; see [PROGRESS.md](PROGRESS.md), [EVIDENCE.md](EVIDENCE.md), [MCP_TOKEN_AUDIT.md](MCP_TOKEN_AUDIT.md), and [MCP_IMPROVEMENT_ROADMAP.md](MCP_IMPROVEMENT_ROADMAP.md).
