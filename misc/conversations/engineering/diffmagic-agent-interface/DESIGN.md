# Agent-oriented semantic diff interface

**Status:** Proposed design. Not an accepted implementation contract. Verify every field against current raw outputs before implementation.

## 1. Problem

The existing MCP API exposes run lifecycle and artifact retrieval, but leaves the agent to interpret artifact files. The desired experience is that a completed run yields a concise explanation of what changed, where it changed, how changes relate, and what remains unexplained.

The API should answer the agent's first questions without requiring it to download/unzip artifacts, understand internal JSON layouts, correlate component and node records, parse position strings, map semantic records to textual diff hunks, or infer likely causes from raw edges.

## 2. Architecture

Keep the current shared service boundary:

    Diffmagic pipeline outputs
      diff_components.json / diff_nodes.json / precomputed_diffs.json
      result.txt / manifest / trusted input metadata
                    |
                    v
        deterministic semantic report projector
                    |
                    v
            ApiService methods
               /        \
             REST       MCP

- Add one projection/service layer used by REST and MCP.
- Do not put parsing/aggregation logic independently in MCP decorators.
- Do not change JDT, Difftastic, Python semantic post-processing or pipeline output generation in the first increment.
- Prefer generating/caching the report once per completed run, but first determine artifact immutability and cache invalidation/versioning. On-demand deterministic projection is acceptable for an MVP if performance is measured.
- Preserve access to original outputs for audit/debugging.

## 3. Priority features

### P0 — concise run briefing

A first call after wait_for_run should return repository and immutable before/after revisions, a short structured description, counts by actual categories, a bounded list of important batches, source ranges, coverage warnings and pointers to detailed evidence.

The briefing should be bounded (for example, top 5–10 highlights) and must not return every raw component.

Descriptions should be deterministic templates over verified structured facts. Existing component_name is free text containing source-derived symbols; it may be useful as a bounded display label in local MCP, but it is not a normalized semantic schema. Prefer typed fields and templates. Never make an LLM call mandatory.

### P0 — semantic component / change-batch inventory

Provide paginated component listing with filters where the raw model supports them:
- category/kind (rename, addition, deletion, modification, other);
- file/path;
- symbol or declaration kind, only if reliably derived;
- before/after side;
- mapped/unmapped/miscellaneous status.

Each item should be compact: report-local ref, category, summary, participating files, range summary, member count, and root/source metadata if actually present.

Validate whether each diff_components item is exactly the paper's change batch. Do not use "component" and "batch" interchangeably until confirmed against implementation and fixtures.

### P0 — component detail and evidence

For one component/batch, return deterministic summary/category, all participating change records, source locations with explicit revision side, relationship details only where the actual schema establishes them, likely source and causal ordering only if supported, and original artifact paths/record references.

Keep raw identifiers/edge labels in a clearly marked evidence/debug section where appropriate. Do not present opaque internal IDs as stable public IDs. Assign report-local references and retain a mapping to raw artifact index/ID internally.

### P0 — precise locations and source context

Normalize positions to structured fields:
- repository-relative path;
- side: before or after;
- start/end line;
- start/end column;
- coordinate convention (verify);
- location role, if derivable (declaration, use/reference, AST endpoint, diff hunk);
- raw evidence pointer.

Keep AST/node ranges distinct from textual diff hunk ranges. A semantic AST endpoint and a Git diff hunk are different coordinate objects.

For source context:
- retrieve the correct immutable revision (before/after SHA);
- use safe relative-path validation;
- return a bounded excerpt with numbered lines and exact selected range;
- make cache absence, missing file, binary/oversize content and invalid ranges explicit;
- never fall back silently to current branch or working tree.

ApiService.git_show_file() is a possible building block, but it requires an existing local repository cache and is not currently exposed as an MCP tool. Verify cache population, both SHAs, symlink/path safety, and binary/large-file behavior before exposing it.

### P0 — coverage and miscellaneous changes

The paper's interface includes a Miscellaneous category for diff hunks not assigned to a change batch. The viewer also distinguishes component lines from other changed lines. This is essential: an agent must not mistake "no component" for "no change".

Expose, when supported:
- authoritative changed-file count/list;
- number of semantic components/batches;
- textual diff hunks/changed lines;
- assigned versus unassigned/miscellaneous hunks or lines;
- parse/analyzer failures and missing outputs;
- invalid/unmapped source positions;
- files with no semantic component;
- whether counts are exact, estimated or unavailable.

Do not claim complete coverage unless a trusted textual-diff inventory is reconciled with semantic mapping.

### P1 — relationship and impact navigation

Potential queries include which uses/references are grouped with a definition change, which files contain effects of a batch, which batches touch the same file/declaration, and what declaration/use endpoints are related.

Separate directly represented relationships, graph-derived relationships and hypotheses/potential impact. Do not claim behavioral impact, API compatibility effects or runtime behavior from structural evidence alone.

### P1 — ordering and likely source

The paper describes a causality score per node/hunk based on reachability in the causality graph. The top-scoring change is the likely source, with explicit tie handling. This is valuable because it distinguishes a probable root from downstream edits.

First inspect implementation and outputs:
- If score, likely-source marker and ordered batch members are emitted, expose them with exact semantics and provenance.
- If not emitted but faithfully derivable from persisted graph/edges, evaluate a separate deterministic projection with parity tests against the original algorithm.
- If not recoverable, expose no score/source claim. Do not approximate using component order, reference count, component-name parsing or arbitrary graph connectivity.

### P2 — optional AI explanation

An optional LLM layer may improve readability or suggest investigation steps. Keep it separate from canonical data, label it as generated interpretation, cite component/range evidence, and never let it overwrite structured facts.

## 4. Proposed MCP surface

Keep existing run-management and raw-artifact tools. Add a small set of high-value tools:

| Proposed tool | Purpose |
|---|---|
| get_briefing(run_id, detail_level?) | Compact overview, highlights and coverage |
| list_components(run_id, filters?, cursor?, limit?) | Paginated batch/component inventory |
| get_component(run_id, component_ref, cursor?, limit?) | Detail and evidence for one component |
| get_source_context(run_id, side, path, start_line, end_line, context_lines?) | Bounded source excerpt from immutable revision |
| get_coverage(run_id) | Analysis completeness and miscellaneous changes |

Potentially fold get_coverage into get_briefing if it remains compact. Avoid a tool explosion. Names are proposals, not final API commitments.

## 5. Response model sketch

Illustrative only; verify each field before implementation.

~~~json
{
  "schema_version": "0.1",
  "run": {
    "id": "run-id",
    "repository": "owner/repo",
    "before": "<immutable-sha>",
    "after": "<immutable-sha>"
  },
  "summary": {
    "description": "The change contains related declaration and use-site updates.",
    "component_count": 12,
    "changed_file_count": 4,
    "unassigned_change_count": null
  },
  "highlights": [
    {
      "ref": "cmp-000001",
      "kind": "rename",
      "summary": "A method was renamed and related uses were updated.",
      "locations": [
        {"side": "before", "path": "src/A.java", "start_line": 20, "end_line": 20},
        {"side": "after", "path": "src/A.java", "start_line": 22, "end_line": 22}
      ],
      "likely_source": null,
      "causality_score": null,
      "evidence": [{"artifact": "outputs/diff_components.json", "record": 0}]
    }
  ],
  "coverage": {
    "status": "unknown",
    "unassigned_hunks": null,
    "unmapped_locations": 0,
    "warnings": []
  }
}
~~~

Nulls are intentional: never fabricate a score, root marker or coverage count. The final schema should define whether unavailable fields are omitted or represented as null.

## 6. Description generation

Use deterministic, typed templates:
- Rename: old symbol → new symbol, enclosing declaration, file.
- Addition/removal: declaration kind and symbol, if safely recoverable.
- Modification: declaration kind and affected location, with a neutral description if no more specific classification exists.
- Miscellaneous: textual hunk/file description without claiming semantic interpretation.

The existing component_name may provide useful human wording (e.g. "Method renamed from ..."), but is free text. Do not parse it with brittle regexes as the sole source of truth. Inspect component generation code. If structured old/new names or declaration nodes exist, derive typed fields from them. Otherwise preserve a bounded display label and mark it as source-derived pipeline text, not a normalized fact.

## 7. Data mapping and correctness rules

- Preserve before/after side explicitly.
- Parse positions strictly and document 1-based lines, column origin and exclusive-end semantics only after verifying producer and tests.
- Keep multiple/disjoint ranges; do not collapse them into a misleading min/max span without preserving original ranges.
- Handle ambiguous basenames. The viewer resolves exact/basename paths only when unique; duplicate basenames become unmapped rather than guessed.
- Keep node positions and diff hunk positions separate.
- A component may contain several endpoints; do not infer one old/new symbol pair from the first two records.
- Distinguish absent artifact, empty array and failed analysis.
- Keep deterministic ordering and report-local refs, but do not imply raw component IDs are stable across runs.
- Include schema version and pagination/truncation metadata.

## 8. Security and privacy boundaries

The local MCP service and public Pages viewer have different trust boundaries.

- The parent workspace REPORT_SCHEMA.md defines a source-free public GitHub Pages projection. It excludes free-form component names, source content, raw AST types and edge labels.
- Local authenticated MCP may need symbol names and bounded source excerpts, subject to its explicit trust boundary and authorization. This is not automatically safe for a public artifact.
- Treat paths, symbols, descriptions, snippets and logs as untrusted content.
- Apply size caps, path traversal checks, revision pinning, output bounds and authorization consistently across REST/MCP.
- Never include credentials, private tokens or raw logs containing secrets.
- If sharing code with the static viewer, keep distinct serializers and allowlists.

## 9. Implementation sequence

1. Audit: trace paper concepts to code and persisted outputs; inspect all raw schemas and tests.
2. Contract: write a versioned report schema and golden fixture expectations.
3. Projection: implement deterministic projection as a shared Python module.
4. Service: expose summary/list/detail methods from ApiService.
5. MCP: add minimal tools and improve instructions so agents naturally call briefing first.
6. REST: expose matching routes only if existing API conventions support them.
7. Source context: add after immutable revision/cache/security behavior is proven.
8. Parity: compare report locations/classification with the viewer on identical fixtures.
9. Validation: test real artifacts, empty/partial/failure cases, large outputs and response limits.

## 10. Acceptance criteria

- An agent understands a completed run from one bounded briefing call.
- It can drill into a batch without parsing raw files.
- Every description and range points to verifiable evidence.
- Likely source and causal order are exposed only when supported.
- Miscellaneous/unassigned changes remain visible.
- Source context is revision-pinned and bounded.
- Existing MCP tools and raw artifact access remain backward compatible.
- Public Pages report remains source-free and independently validated.
