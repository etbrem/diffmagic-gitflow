# Implementation evidence and source audit

**Inspection baseline:** repository etbrem/diffmagic-gitflow, branch main at the time of this audit. Re-check all files and tests at current HEAD before implementation. These observations are not a guarantee that later commits have not changed them.

## 1. MCP server

Source: [docker/mcp_server.py](../../../../docker/mcp_server.py).

Observed tools:
- start_run
- get_run
- wait_for_run
- list_runs
- get_results
- get_file

Observed resources:
- diffmagic://runs/{run_id}/manifest
- diffmagic://runs/{run_id}/artifact.zip (base64 payload)

FastMCP is constructed around an ApiService instance. Tool functions mostly delegate to that service and normalize exceptions. Add service methods and thin MCP wrappers rather than embedding projection logic in MCP decorators.

## 2. ApiService

Source: [docker/api_service.py](../../../../docker/api_service.py).

Observed facts:
- OUTPUT_NAMES includes lhs.json, rhs.json, result.txt, log.txt, diff_components.json, diff_nodes.json and precomputed_diffs.json.
- get_results() reads the manifest and returns byte/item/key summaries for output files, with small text previews.
- get_output_file() allows an allowlisted output and enforces max_output_bytes.
- git_show_file(repository, rev, rel_path) uses git show against DIFFMAGIC_REPO_CACHE only when the local repository cache has a .git directory. It returns bytes or None; it is not currently exposed as an MCP tool in the inspected mcp_server.py.
- Path validation uses safe_repo_relative_path; revision validation uses validate_sha_label.
- The run manifest records immutable before/after revisions in input references.

Source-context caveat: git_show_file() only works if the repository cache exists and contains the requested revision. Verify how/when it is populated, whether both SHAs are fetched, whether paths are safe against symlink escape, and whether binary/large-file behavior is bounded before exposing it.

## 3. Viewer semantic projection

Source: [app/viewer-core.mjs](../../../../app/viewer-core.mjs).

Observed helpers:
- parsePosition(): parses line:column-endColumn or multi-line startLine:startColumn-endLine:endColumn, returns structured start/end line and column, and validates positive lines/nonnegative columns.
- getDiffFiles(): extracts file paths and hunks from precomputed_diffs.
- projectComponents(): maps raw component records and diff_nodes groups by component_id, assigns report-local refs cmp-000001 etc., carries component kind/name, counts changes, and builds locations from change endpoints and node entries.
- collectComponentLines(): maps semantic locations to line sets by file and side.
- classifyDiffLine(): classifies a diff line as context, all, selected, other-component or misc/unassigned based on semantic line membership.

Important limitations:
- projectComponents() includes raw component_name (up to 300 chars) and node type/file/position/kind strings. This is not a normalized, privacy-reviewed MCP contract.
- projectComponents() uses raw component array index to assign refs; refs are report-local and should not be assumed stable across runs unless deterministic sorting is added.
- filePath() resolves exact or basename matches only if unique; duplicate basenames return null rather than guess.
- For each change, the viewer maps Removal to before, Addition to after, and adds both from and to endpoints on that side. It also maps node records similarly. This is useful observed behavior, but validate semantics against producer code and all fixtures before generalizing.
- The viewer's line set classifies changed textual diff lines; semantic AST/node ranges are not textual diff hunks.

## 4. Existing report-schema work is separate

Parent workspace: [REPORT_SCHEMA.md](../diffmagic-gitflow/REPORT_SCHEMA.md).

That proposal is for a source-free, public viewer payload. It excludes free-form component names, source content, AST types and raw edge labels, and uses an allowlist with strict bounds. It must not be treated as the full local MCP schema: local authenticated agents may need symbol names, relationships and source excerpts. Keep separate serializers and allowlists.

## 5. Existing Kafka fixture

Fixture: [kafka-diff_components.json](../../ux/diffmagic-ux/prototype/fixtures/kafka-diff_components.json).

The fixture demonstrates source-derived component descriptions and records such as:
- method rename: partitionFor to partitionIndexForKey;
- variable rename: checkpoints to offsets;
- parameter renames;
- removals involving helper declarations/imports and associated references.

A method-rename component contains multiple Removal and Addition change records. Endpoints carry file, position, content, type and java_id, plus edge_label and edge_label_full. Old-name and new-name records occur at multiple line positions. The component name is a human-readable free-form sentence containing identifiers.

**Correction to the previous chat's illustrative range:** the fixture has old-name endpoints at lines 135 and 172, and a new-name endpoint at line 147, while paired declaration-side endpoints appear at lines 374 and 410. It is inaccurate to say the method declaration simply moved from line 135 to line 410. A report must list actual member endpoints with side/role; declaration and use sites should be distinguished only after validating node/edge semantics.

## 6. Pipeline artifacts and coverage

The pipeline stages seven output files. The parent workspace records precomputed_diffs.json as file-level textual diff data, while diff_components.json and diff_nodes.json contain semantic post-processing. The viewer derives component line membership and classifies changed lines. This is the starting point for coverage reporting.

Do not infer complete unassigned-line/hunk counts from the component array alone. Reconcile semantic locations against precomputed_diffs.json (or a trusted line-diff source) and represent unmatched/malformed data explicitly.

## 7. Open verification questions

- Trace the exact Python producer of diff_components.json and diff_nodes.json; document schema/semantics for every field.
- Verify whether raw records include the paper's causality score, likely-source marker and causal member ordering. The viewer projection inspected here does not expose them explicitly.
- Determine whether diff_nodes records contain enough graph structure to reproduce scores exactly. Do not assume edge_label strings alone suffice.
- Verify whether diff_components grouping matches paper-level change batches.
- Inspect all fixture shapes, not just Kafka.
- Verify parsePosition column origin and end exclusivity against producer code and source slices.
- Verify exact source retrieval revision availability and path-safety.
- Test duplicate basenames, multi-line positions, empty arrays, partial/missing artifacts and output caps.
- Inspect current viewer, API service and MCP tests before adding parallel coverage.
