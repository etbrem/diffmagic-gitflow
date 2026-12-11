# Decisions and constraints

This file records constraints established for this work. Feature designs remain proposals until explicitly accepted.

## Established constraints

- Preserve the existing Diffmagic semantic algorithm. This is an agent-facing projection/interface improvement, not a semantic-engine rewrite.
- Reuse the shared ApiService. MCP and REST must not develop separate semantic interpretation logic.
- Keep raw artifact access. New high-level tools supplement rather than replace get_file and existing resources.
- Descriptions must be evidence-backed. Do not invent old/new symbol mappings, causal roots, impact, behavioral effects or completeness.
- Keep miscellaneous changes visible. A missing semantic component is not proof that no meaningful textual change occurred.
- Keep the public viewer data boundary separate. The parent workspace's source-free report schema remains distinct from any richer local MCP payload.
- No deployment or merge is implied by this workspace or its handoff prompt.

## Proposals, not yet accepted

- Add get_briefing, list_components, get_component, get_source_context and get_coverage.
- Introduce a versioned semantic report artifact.
- Expose causality scores and likely source if the current implementation emits or can faithfully reconstruct them.
- Cache the semantic projection once per run.
- Reuse viewer projection logic by moving it to a shared backend implementation.

Each proposal requires source/schema review and tests before implementation.
