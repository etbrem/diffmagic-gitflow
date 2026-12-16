# Implementation evidence and source audit

**Inspection baseline:** repository etbrem/diffmagic-gitflow at `3473853` (gitflow `main`) and docs branch `0bc8d98`; producer repositories `personal34/diffmagic2` at main (Java producer + `novel_components.py`, `precompute_diffs.py`) and `personal34/difftastic_for_diffmagic`. Sections 1–7 were written from design-time inspection; section 8 onward is the producer/schema audit requested by the continuation prompt and was verified on 2026-12-11 against the producer code and 17 real archived runs. **§17–19** were verified at **`3dfcd89f`** on `main` (post PRs #28–#31). Re-check all files and tests at current HEAD before implementation; these observations are not a guarantee that later commits have not changed them.

## 1. MCP server

Source: [docker/mcp_server.py](../../../../docker/mcp_server.py).

Observed tools (at **`3dfcd89f`**):
- start_run, get_run, wait_for_run, list_runs, get_results, get_file
- get_pipeline
- get_briefing, list_components, get_component, get_source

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

## 8. Producer chain and artifact provenance (verified)

The semantic artifacts are produced by two repositories, neither of which is this one.

1. **JDT producer** — `diffmagic2/diffmagicmaven/src/main/java/{Main,SyntaxVisitor,EdgeAdder}.java`.
   - `SyntaxVisitor` builds the per-file syntax tree (`node_kind` `atom`/`list`, `uniqueId` = JDT `hashCode()`, `nodeClass`, `position`/`open_position`/`close_position`).
   - `EdgeAdder` emits name-resolution and parallel edges as id strings such as `NameRes:SimpleName:foo@1234`, `ImportDeclaration:a.b.C@99`, `ArgToParam:Param:x@42`.
   - `Main` writes `lhs.json` / `rhs.json` (`assignDFSIds` renumbers ids per side and writes `uniqueId`; a random positive long is only a fallback when `uniqueId` is absent).
2. **Matcher** — `difftastic` (pinned `c83b1885…`) writes `result.txt` with `-----<file>-----` sections and `<javaId>: Novel` / `<javaId>: Unchanged(ID: <other>)` lines.
3. **Semantic post-processing** — `diffmagic2/novel_components.py` produces both semantic files:
   - `create_diff_components(...)` (:831) unions LHS/RHS connected components via `unify_comps` and writes `diff_components.json` (:989).
   - `create_diff_nodes(...)` (:553) writes `diff_nodes.json` (:644) with `compute_node_reachability(...)` (:467) scores.
4. **Textual diff** — `diffmagic2/precompute_diffs.py` writes `precomputed_diffs.json` (`compute_diff_for_file` :260). `text` is the **after** file content for New/Modified and **empty** for Deleted (:263–283).

The gitflow repo only consumes these four JSON files plus `manifest.json`; it does not compute semantics.

## 9. Persisted schemas (exact, as observed)

`diff_components.json`:

```json
{"diff_components": [{
  "component_id": 1,
  "component_name": "Variable renamed from isAllSubscriptionsEqual to allSubscriptionsEqual in ... in AbstractStickyAssignor",
  "component_kind": "rename",            // only add | delete | rename (get_kind, novel_components.py:922)
  "changes": [{
    "from": {"java_id": 174144011, "type": "SimpleName (atom)", "content": "isAllSubscriptions", "position": "137:16-39", "file": "AbstractStickyAssignor.java"},
    "to":   {"java_id": ..., "type": ..., "content": ..., "position": ..., "file": ...},
    "edge_label": "NameRes:SimpleName:isAllSubscriptionsEqual@5786",
    "edge_label_full": "NameRes:SimpleName:...@5786 -> NameRes:SimpleName:...@17914",
    "kind": "Removal"                    // Removal (LHS) | Addition (RHS)
  }]
}]}
```

`diff_nodes.json`:

```json
{"diff_components": [{"component_id": 1, "nodes": [{
  "java_id": 174144011, "type": "SimpleName (atom)", "content": "isAllSubscriptions",
  "position": "137:16-39", "file": "AbstractStickyAssignor.java",
  "reachable_by": 2,                     // causality score: ancestors in the collapsed per-side graph
  "kind": "Removal"                      // Removal | Addition
}]}]}
```

`precomputed_diffs.json`: object keyed by `<Status>+<repo-relative path>` (`New+`, `Modified+`, `Deleted+`) with `{kind: "Text", text, hunks, maxLineNumber, hasHiddenBidiChars}`; each hunk has `header{oldStartLine,oldLineCount,newStartLine,newLineCount}`, `lines[{text,type,originalLineNumber,oldLineNumber,newLineNumber,noTrailingNewLine}]`, `unifiedDiffStart`, `unifiedDiffEnd`, `expansionType`. `type` is `Hunk|Context|Add|Delete`. `maxLineNumber` is the max line number **seen inside hunks**, not the file length.

`manifest.json` (`schema_version` 2) carries `input_references{source_repository, before_sha, after_sha, mode, statistics{changed_paths, lhs_files, rhs_files}}` and `source_revisions{java_source_sha, difftastic_source_sha, gitflow_commit}`. These are the only trusted revision facts; nothing else in the artifact is revision-pinned.

## 10. Invariants verified over 17 real archived runs

Corpus: every run under `/srv/podman/diffmagic/data/*/diffmagic-*/outputs` (17 runs, 11 repositories, `schema_version` 2). 234 components total (`add` 211, `delete` 20, `rename` 3), 2494 changed textual lines.

- `component_id` sets and ordering are **identical** in `diff_components.json` and `diff_nodes.json` in all 17 runs, so the two files join on `component_id`. Remaining risk: the id is an insertion index (union-find root discovery order), so it is run-local and must not be a public id.
- `diff_nodes` `kind` values are only `Removal`/`Addition`; `diff_components` change kinds are only `Removal`/`Addition`.
- Within one component, nodes are sorted by `-reachable_by, java_id` **per side** (all 17 runs, no exceptions). The LHS block is emitted before the RHS block.
- A component's `nodes` are *not* its change endpoints: endpoints are collapsed to their largest novel ancestor for scoring. Endpoint→node coverage varies per run (e.g. 104 endpoint references → 59 distinct endpoints → 27 nodes for `diffmagic-ae0d7d445a19c464`). Do not treat `nodes` as the member list or `changes` as the scored list.
- No `java_id` appears in two components in any run (`nodes` partition the scored nodes).
- Component `file` values are **basenames only** in all 17 runs (`"AbstractStickyAssignor.java"`), while `precomputed_diffs` keys carry full relative paths. The join is a unique-suffix match; no run in the corpus has an ambiguous basename, but the ambiguity is possible and must fail closed.
- Position strings match `^(\d+):(\d+)-(?:(\d+):)?(\d+)$` for **every** endpoint and node in all runs (0 malformed). Line numbers are 1-based, columns 0-based, end exclusive, verified by slicing the pinned revisions: `137:16-39` → `isAllSubscriptionsEqual`, `141:16-37` → `allSubscriptionsEqual`, `199:4-217:5` → a method declaration across lines 199–217. Producer: `SyntaxVisitor.getPositionString` :182, `getSpanPositionString` :200.
- 17 distinct edge-relation families appear in real output: `NameRes:*`, `ArgToParam:*`, `TypeToDecl:*`, `FragmentToField:*`, `FragmentToStmt:*`, `Assignment:*`, `MethodInvocInit:*`, `MethodInvocAssign:*`, `OverrideMethod:*`, `FieldAssignment:*`, `CastingTypeToType:*`, `VarInit:*`, `SimpleTypeToName:*`, `ReturnVarType:*`, plus `ImportDeclaration` and `RecoveredNode` targets. This vocabulary is producer string-literal text, not a documented closed enum; expose it verbatim, do not curate it.
- `component_name` is generated free text and is **not unique**: 0–6 duplicate sentences per run (e.g. two "Method getRetryDecision added in TestSCMHAUtils"). It must not be an identifier.
- Files in `precomputed_diffs` that carry no semantic component exist in 6 of 17 runs (11 of 62 file entries), including non-Java paths (`.robot`, `.xml`, `.vm`) that JDT never analyzes, and Java test files. "No component" is never "no change".
- Textual-vs-semantic coverage (line overlap between `Add`/`Delete` hunk lines with a valid line number and the union of AST spans of a component's endpoints and nodes): 1202 / 2494 changed lines ≈ **48 %** corpus-wide, ranging 13 % (`apache/camel`, 32/159) to 77 % (`apache/kafka`, 73/95). The remainder is the Miscellaneous category and is large. No hunk line in the corpus has a missing line number.
- Deleted files always have `text: ""`; New/Modified carry the after text. There is no before-side file text in the artifact.

## 11. What is genuinely available to an agent today

Available and directly persisted (no reimplementation):

1. **Change batches** — one `diff_components` record is the paper's final merged batch (cross-side union applied). Caveat: an LHS-only or RHS-only component is `delete`/`add`; there is no `modify`/`substitution` category, so "batch" and "component" can be equated only for this producer version, and the kind set is `add|delete|rename`.
2. **Per-node causality score** — `reachable_by` = number of nodes that can reach the node in that component's collapsed LHS or RHS graph. It is a real persisted number, but it is **per side**: LHS and RHS scores are computed on separate graphs and are not comparable. It is not a probability, not "impact", and not comparable across components.
3. **Likely source** — *derivable, not emitted*. The maximum `reachable_by` node of a side is the node the producer itself uses for add/delete naming (`get_top_reachability_node_id`, :814) — but that function breaks ties by graph iteration order, while `diff_nodes` breaks ties by `java_id`, and rename naming uses the `unify_comps` sink pair instead of the score. Therefore an API may expose "highest-scoring node(s)" per side and name a single likely source **only when the maximum is unique**; otherwise it must return the tie set. No likely-source field exists in any artifact.
4. **Relationships** — the `changes[]` records *are* the retained causality-graph edges (novel-to-novel name-resolution edges plus the paper's parallel edges). Each record has direction (`from`→`to`), endpoints with file/position/content/AST type, and the producer's edge label. Relation family is recoverable verbatim from the label prefix. Direction is not uniformly "use→definition": `EdgeAdder` also emits import→usage (:85–106) and usage→import (:143–199) edges, so an "old symbol / new symbol" or "declaration / reference" role must **not** be inferred from direction or node type.
5. **Precise before/after ranges** — side is the change `kind` (`Removal`→before, `Addition`→after); AST ranges are real and verified. They are AST node spans, not diff hunks.
6. **Coverage inputs** — `precomputed_diffs` provides the trustworthy textual inventory (per-file status, hunks, per-line old/new numbers) needed to compute assigned vs unassigned lines, and `diff_nodes`/`diff_components` provide the semantic side. Empty analysis is distinguishable: artifact present + empty `diff_components` array vs artifact missing.

## 12. What is NOT available (must not be claimed)

- **No cross-component graph.** Only edges whose both ends are novel are kept, and the graph itself is not persisted; per-component edges are all that remains. "These two batches are related" is not derivable.
- **No persisted `unify_comps` pairs.** The rename pairing the producer used for naming is lost; old/new symbol pairing can only be taken as *producer-generated label text*, never as typed data.
- **No relationship/impact/causality between components, no confidence, no behavioral claims.** `reachable_by` is reachability, not causality strength.
- **No explicit unassigned/miscellaneous records.** Miscellaneous must be computed by reconciling `precomputed_diffs` against semantic spans; it is a derived, approximate set (a semantic AST span may cover lines that were not edited).
- **No `modify` component kind**, no per-component summary field, no severity.
- **No analysis-failure channel inside the semantic files.** Failure signals live in `log.txt` and the absence of artifacts; `result.txt` carries the Novel/Unchanged pairs.
- **No before-side source text** in the artifact for Deleted files or deleted regions.

## 13. Source-context feasibility (verified)

- `ApiService.git_show_file(repository, rev, rel_path)` (`docker/api_service.py:402`) is safe-by-construction: repository slug regex, `validate_sha_label`, `safe_repo_relative_path`, requires `<cache>/<owner>/<repo>/.git`, and returns `None` (never falls back to the working tree) when the revision or path is absent.
- Both `before_sha` and `after_sha` are present in the local repo cache for **all 17** archived runs, and `git show <sha>:<path>` returned the exact bytes matching verified AST ranges in the Kafka run. Cache absence is still the failure mode to report explicitly, not to work around.
- Consequently a bounded `get_source_context(run_id, side, path, start_line, end_line)` is implementable on the existing service without new pipeline code; the after side can additionally be served from `precomputed_diffs.text` (and must be, for builds where the cache is unavailable and the file is New/Modified).
- Alternative (documented, not chosen): reconstructing the before side from `input-diff.patch`.

## 14. Cost

The projection needs only `diff_components.json`, `diff_nodes.json` and `precomputed_diffs.json`; in this corpus they are 8 KB / 3 KB / ≤ 553 KB, while the full `outputs/` bundle is up to 189 MB (dominated by `lhs.json`/`rhs.json`). Loading the three files takes milliseconds, so **on-demand projection is sufficient for the first increment**; caching is a later, separately justified step.

## 15. Open questions

- Does `component_id` ordering stay aligned if a future producer changes union-find traversal? Join on id but detect and report a mismatch instead of joining silently.
- Delimiter positions from `SyntaxVisitor.findCharacterPosition` (:217) subtract 1 from the JDT line number, i.e. that path is 0-based while `getPositionString` is 1-based. It is only used for `Block` open/close positions and no `Block` node appears in the 17-run corpus; a `Block` becoming an endpoint or a largest novel ancestor would surface a mixed-basis position. Verify before trusting delimiter positions.
- Rename batches never expose the sink pair; if agents need `old → new` typed pairs, that requires a producer change (out of scope) or a parity-tested reconstruction.

## 16. First implementation slice (branch `feat/agent-interface-semantic-report`)

- `docker/semantic_report.py` — deterministic projection over the three small JSON artifacts. Stdlib only; no pipeline change; no network; reads with size caps; never raises for partial data, it reports `availability`/`warnings` instead.
- `ApiService.get_semantic_briefing / list_semantic_components / get_semantic_component` — same failure modes as `get_results` (400 invalid id, 404 unknown/absent artifact, 409 run not complete). REST does **not** expose them yet; MCP and any future REST route share this service.
- `docker/mcp_server.py` — `get_briefing`, `list_components`, `get_component` as thin wrappers, plus updated server instructions that point agents at `get_briefing` first.
- Coverage uses the same rule as the viewer projection (`collectComponentLines`): a changed `Add`/`Delete` line is covered when its old/new line number falls inside a semantic span on that side. Verified identical totals on the audit corpus (1202/2494).
- `scripts/audit-semantic-artifacts.py` reproduces the §10 invariants and the coverage table over archived artifacts; `scripts/test-semantic-report.py` covers ties, ambiguous basenames, malformed positions, missing artifacts, empty analysis, id mismatch, unknown line numbers and a real run gated by `DIFFMAGIC_DATA`.
- Not verified in this slice: MCP tool registration end to end (the `mcp` package is not installed on vps-1, so `build_mcp` was not instantiated; `test-serve-viewer-routes.py` and `test-mcp-integration.py` already fail here for the same reason), Docker build, and any cloud run. `get_source_context` and REST routes were deliberately not added.

## 17. Runtime check: MCP over streamable HTTP on vps-1 (2026-12-12)

Deployed locally (`python mcp_server.py --http --port 8099`, `PYTHONPATH=docker`, `DIFFMAGIC_DATA=/srv/podman/diffmagic/data`, `DIFFMAGIC_REPO_CACHE=/srv/podman/diffmagic/cache`, `mcp==1.30.0` in a throwaway venv — the box has no `mcp` package and no Docker, only podman without images). Raw JSON-RPC via `curl`: `initialize` → `tools/list` → `tools/call`. Stateless HTTP: no `mcp-session-id` header, `Accept: application/json, text/event-stream`.

- Registered tools: `start_run, get_run, wait_for_run, list_runs, get_results, get_file, get_briefing, list_components, get_component`.
- Sizes over all 17 archived runs: `get_briefing` 2.1–13.7 KB (mean ≈ 7.4 KB); `get_component` 5.6–42.6 KB (mean ≈ 10 KB, max hadoop `cmp-000002`); all 234 details ≈ 2.3 MB if fetched exhaustively. Raw artifacts for the same runs: `diff_components.json` 8–118 KB, `diff_nodes.json` 3–34 KB, `result.txt` 373 KB–1.6 MB, `lhs.json`/`rhs.json` 6–25 MB.
- `get_file('outputs/result.txt')` already returns 413 `File exceeds cap (1632615 > 1048576)` on the 2-file kafka run, so the legacy path cannot show the textual diff at all for a small run: the bounded semantic path is the only one that fits.
- Label quality: 234 batches = 211 add, 20 delete, 3 rename; 64 of them (27 %) are bare `Import … added` rows, and one is `CompilationUnit added in …` (whole new file). Highlights are returned in producer order, not by size or importance, so a truncated briefing shows the first N, and the kafka rename label repeats the new name (`… to allSubscriptionsEqual in allSubscriptionsEqual in …`) because the producer's `component_name` contains the enclosing method, which equals the renamed method.
- Errors seen on the wire: `ApiError` → `{"error": …, "code": …}` text content with `isError: false`; pydantic argument validation → `isError: true` with a plain string. Inconsistent for clients that branch on `isError`.
- Verbosity: 25 % of a 42.6 KB `get_component` payload is the same `path`/`file` string repeated (131 occurrences); dropping the basename field or hoisting a `files` table would cut roughly a third.
- **Security defect found and fixed (commit `6ecdd30`)**: `DIFFMAGIC_API_KEY` / `DIFFMAGIC_GET_REQUIRES_API_KEY` were ignored on the MCP transport — `tools/list` and `get_briefing` answered 200 with no token and with a wrong token, while `docker/MCP.md` already documented a Bearer requirement. Tools now call `ApiService.check_auth` with the request's `Authorization` header (`mcp_server._authorize`); stdio stays a local trust boundary. Re-tested: no token and `Bearer nope` → `{"error": "Unauthorized", "code": 401}`, correct token → data. `scripts/test-mcp-api.py` covers missing/wrong/valid token and stdio.
- Not verified here: container deployment (no image on the box; CI `docker-build-smoke` covers build + stdio smoke) and `start_run` (pipeline needs the image; locally `DIFFMAGIC_ALLOW_POST_RUNS=0` returns 403, and with the flag on it would only enqueue).
- Remaining gap for agents: there is no MCP source-context tool. `get_component` gives paths and 1-based line ranges but no code, and `ApiService.git_show_file` (REST `/api/git/show`, `serve.py:260`) is not exposed over MCP; the alternative is `get_file('outputs/precomputed_diffs.json')` (106–553 KB) which carries the whole after-side text plus hunks.

## §18 Usability pass over the MCP path (schema 0.2.0)

Findings 2–5 of §17 are now implemented on `feat/agent-interface-semantic-report`; the projection
stays deterministic and artifact-only, and the pipeline, viewer and REST routes are untouched.

1. **Source context — new `get_source` tool.** `ApiService.get_source_context(run_id, path,
   start_line=0, end_line=0, side="after", max_lines=400)` reads the file from
   `<DIFFMAGIC_REPO_CACHE>/<owner>/<repo>` at the run's pinned `before_sha`/`after_sha` through the
   existing `git_show_file` (the same git cache the viewer uses), not from `lhs.json`/`rhs.json`.
   Returns `{run_id, repository, revision, side, path, total_lines, start_line, end_line,
   returned, truncated_before, truncated_after, lines:[{line,text}]}`; 404 when the repository or
   revision is not cached, 400 for a bad path/side/range. Verified on kafka `9e9dc4282433`
   `cmp-000001`: `get_source(path, 137, 145)` → 1306 bytes, 9 numbered lines from
   `AbstractStickyAssignor.java` (`if (subscriptions.isEmpty()) {` …), `total_lines` 1508.
2. **Dedup.** `get_component` now sends each resolved path once as a `files` table; every location
   carries `path_index` (+ the producer basename `file`) instead of the full `path`, and coverage
   spans use `path_index` too. Measured over all 234 batches in the 17 archived runs: details
   total 1.53 MB (was 2.31 MB, −34 %), max 34.8 KB (was 41.6 KB), mean 9.0 KB (was 10 KB).
   Kafka `cmp-000001`: 17.1 KB → 13.3 KB.
3. **Ranking + import noise.** Highlights are ordered by `change_count`, then `node_count`, then
   ref, and import-only batches (producer label starts with `Import `) are excluded unless
   `include_imports=true`; `counts.import_batches` and `counts.highlight_candidates` still report
   the truth, and `highlights_limit` shows the clamp (0 → 1). Corpus: 64/234 import-only batches
   are now hidden by default (e.g. ozone 15 of 28, langchain4j 17 of 26).
4. **Text form.** `get_briefing(format="text")` renders the same facts as compact plain text
   (`render_briefing_text`): over the 17 runs, JSON is 111.6 KB total / mean 6.6 KB, text 42.8 KB
   total / mean 2.5 KB (≈38 %), with refs, paths and line numbers verbatim so drill-down still
   works. Kafka: 3026 B JSON → 872 B text, same 2 highlights.
5. **Consistency.** Tool errors are now raised as `ToolError(json.dumps({"error","code"}))`, so
   `isError: true` matches pydantic validation failures (verified for 400 unknown ref, 400 bad
   kind/path, 404 unknown run; the SDK prefixes the message with `Error executing tool <name>:`).
   `clean_label()` collapses the producer's repeated enclosing-member name
   (`… to allSubscriptionsEqual in allSubscriptionsEqual in AbstractStickyAssignor` → `… to
   allSubscriptionsEqual in AbstractStickyAssignor`); only adjacent duplicate `in NAME in NAME`
   runs are touched.
6. Schema is now `0.2.0` (breaking for `get_component`: `path` → `path_index` into `files`;
   `evidence.files` → `evidence.artifacts`). Tests: `scripts/test-semantic-report.py` gained
   label cleanup, ranking/import filter/clamping, text renderer and `get_source` cases (temp git
   repo, cache root monkeypatched), plus the real-run invariants; `scripts/test-mcp-integration.py`
   asserts `get_source` is registered. All offline suites pass locally (no Docker build, no cloud
   run, no deploy).

## 19. MCP token-efficiency audit ledger (2026-12-12, `3dfcd89f`)

**Method:** Re-read `docker/mcp_server.py`, `docker/semantic_report.py`, `docker/api_service.py`, `docker/MCP.md`, and `repo_git.py` / `run_queue.py` input rules at `main`; reconcile corpus byte tables from §17–18; structured gap analysis in workspace [MCP_TOKEN_AUDIT.md](MCP_TOKEN_AUDIT.md) and [MCP_IMPROVEMENT_ROADMAP.md](MCP_IMPROVEMENT_ROADMAP.md). **Not re-run:** live MCP `tools/call` on vps-1 for this entry (§17–18 measurements reused).

**Verified tool count:** 11 MCP tools + 2 resources (`mcp_server.build_mcp`).

**Verified semantic defaults:**
- `get_briefing`: `include_imports=False`, `format` json|text|markdown.
- `list_components`: `include_imports=True` (misaligned with briefing).
- `get_component`: no format/detail/pagination params.
- `get_source`: `side` before|after only; `MAX_SOURCE_LINES=400`; 404 on cache miss without `precomputed_diffs` fallback.

**Verified coverage projection:** `Projection.coverage()` builds `files[]` per-path stats; `briefing()` omits `files` from the returned `coverage` object (keys only: status, changed/covered/unassigned lines, method, files_without_components).

**Status:** Gaps documented; improvements are **PROPOSAL** until implemented and re-measured here.


## 20. MCP token-efficiency implementation pass (2026-12-12; PR #32)

**Starting code baseline:** `main` at `3dfcd89f2919ad4f3ce5c60c81e7668b9716f129`. **Implementation branch:** `cursor/mcp-token-audit-docs-06eb`; the interrupted helper commit `8232b136` was reintroduced at PR head `9b88e3d2` after a revert, then completed and wired in this pass.

**Implemented surface (code and tests added; CI pending at time of writing):**

- `docker/mcp_views.py`: compact copies of component/briefing payloads and deterministic text renderers. Default component views remove repeated location metadata, member evidence, explanatory boilerplate, and `nodes.items`; explicit options restore them.
- `docker/semantic_report.py`: real member pagination over the source change list (bounded to 250 per page), path-prefix/glob and label/member-content filters applied before pagination, `list_files`, and bounded changed-line excerpts in `get_coverage`.
- `docker/api_service.py`: exposes the projection operations through the existing service boundary; no MCP-only semantic algorithm.
- `docker/mcp_server.py`: wires compact detail/briefing options, text formats, `list_files`, and `get_coverage` as thin wrappers.
- `scripts/test-semantic-report.py`: tests member paging, compact/full/summary views, briefing verbosity, file inventory, unassigned and unknown-line excerpts, and service wrappers.
- `scripts/test-mcp-integration.py`: exercises registration and calls for compact briefing/component, list/files/coverage, and text listing.
- `docker/MCP.md`: documents the resulting public tool contract.

**Preserved decisions:** `list_components(include_imports=true)` remains the inventory default. Import-only batches are not silently hidden. `get_coverage` defaults to unassigned Add/Delete lines; unknown line numbers are not reclassified as unassigned and appear as `coverage="unknown"` only when `only_unassigned=false`. Pagination is deterministic over sorted diff entries and hunk order. No producer, matching, batching, viewer, or REST route changes.

**Not measured yet:** the 17-run corpus is not accessible through the GitHub connector session, and no before/after serialized-byte measurements are claimed. CI must be checked against the final pushed SHA; local test execution was unavailable in this chat environment. Record the exact CI run and any corpus measurements here after verification.

**Deferred:** `start_run(wait=true)`, semantic `viewer_url`, `get_source` artifact fallback/batch mode, and generic semantic `max_bytes` are not part of this implementation pass.


**Verified implementation head:** `39552afc7f875e69132c0f185e900310ff75572e`. GitHub Actions Docker image CI **run #37** (`49009157233`) completed successfully for this exact SHA on 2026-12-12. The Docker image built, MCP SDK installation completed, and the `Smoke test` step passed. That smoke script runs the offline test suites, including `scripts/test-semantic-report.py` and `scripts/test-mcp-integration.py`; these tests therefore passed in CI. No local execution was performed in this chat. The 17-run corpus is not accessible in this connector session, so post-change byte measurements remain unclaimed. PR #32 remains open and unmerged.
