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

## Accepted implementation (`main`, `3dfcd89f`)

- **MCP semantic tools:** `get_briefing`, `list_components`, `get_component`, `get_source` (plus operational `get_pipeline`). Implemented as thin wrappers over `ApiService` + `docker/semantic_report.py` projection schema **`0.2.0`**.
- **Causality and likely source:** Exposed per [EVIDENCE.md](EVIDENCE.md) §11 — `reachable_by` per side, `likely_source` only when unique; not upgraded to impact or cross-component claims.
- **Versioned projection schema:** `schema_version` in briefing/list/detail payloads; breaking change at 0.2.0 documented in [EVIDENCE.md](EVIDENCE.md) §18.

## Proposals, not yet accepted

See [MCP_IMPROVEMENT_ROADMAP.md](MCP_IMPROVEMENT_ROADMAP.md) (audit: [MCP_TOKEN_AUDIT.md](MCP_TOKEN_AUDIT.md)):

- **`get_coverage`** and unassigned-hunk listing; **`list_files`**; path/query filters on `list_components`; **`find_symbol`**.
- Slim defaults, text formats, `max_bytes` truncation, `get_component` member pagination and `detail` tiers.
- **`start_run(wait=True)`**, **`viewer_url`** on semantic responses, PR/branch/local diff inputs.
- Cache the semantic projection once per run (separately justified).
- Reuse viewer projection logic by moving it to a shared backend implementation (partially superseded by `semantic_report.py`).

Each proposal requires source/schema review, tests and EVIDENCE measurements before implementation.


## MCP token-efficiency implementation decisions (PR #32)

- `list_components` retains `include_imports=true`: it is a complete inventory, unlike size-ranked briefing highlights. Import-only batches remain discoverable unless the caller explicitly filters them.
- `get_coverage` defaults to unassigned Add/Delete hunk excerpts, but unknown line numbers are not treated as unassigned. Callers can request all changed-line excerpts with `only_unassigned=false`, where unknown numbers are explicit.
- `get_component` member pagination is over the underlying ordered change list, not the previously truncated first 250 members. Each page is bounded to 250.
- Compact MCP serializers are a response view over the shared `ApiService`/Projection payload; they do not replace or fork the semantic projection.
