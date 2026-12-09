# Viewer report projection schema

**Status:** Proposed version 1.0.0 contract, refined after read-only inspection of representative output shapes. This is a design artifact only; no producer, mapper, pipeline or workflow changes were made. Nothing here was run against a live artifact.

## Purpose and separation

The existing execution artifact is an engineering/debugging artifact, not a safe viewer payload. It currently contains seven raw pipeline outputs under `outputs/`, `input-diff.patch`, `provenance.txt` and `manifest.json`. Raw JSON may contain source-derived content and identifiers.

The viewer should read exactly one separate file, `report.json`, from the artifact. Do not render raw pipeline outputs or copy them to Pages. The projection is an allowlist, not a redacted copy of the raw files. **Do not copy raw fields by default.**

## Versioning and validation

- `schema_version` is a string using `MAJOR.MINOR.PATCH`; the first proposal is `1.0.0`.
- The viewer must reject unknown major versions and unknown fields. Minor/patch compatibility rules must be explicit in the validator.
- All objects use `additionalProperties: false` in the eventual JSON Schema.
- Require UTF-8 JSON; reject duplicate object keys, non-finite numbers and malformed timestamps.
- Reject a report whose repository ID, PR number, run ID, attempt, base/head SHAs or artifact name do not match the GitHub metadata and viewer locator.
- Treat every field as untrusted data. Render strings as text, never HTML.
- Run canary tests: known source identifiers, literals, symbol names, edge-label tokens and raw `java_id` values from the sample fixtures must not appear anywhere in the serialized `report.json`.

## Raw shape audit (read-only samples)

The audit used the representative shapes in `.scratch/shapes/`: `funcRename`, `classRename`, `intersectingChanges`, `0-kafka` and `complexArgument`. These files are not committed. Observed top-level shape:

```text
{ "diff_components": [ { "component_id": 1, "component_name": "...", "component_kind": "rename", "changes": [ ... ] } ] }
```

Each `changes[]` entry has `from` and `to` objects, a `kind`, and two edge labels. Each `from`/`to` object has `java_id`, `type`, `content`, `position` and `file`.

| Raw field | Observed content | Risk | Projection action |
|---|---|---|---|
| `component_id` | Small integer assigned per component. | Internal sequence; not stable across pipeline changes. | **Exclude raw value.** Assign a report-local `ref` such as `cmp-000001` in a deterministic order. |
| `component_name` | Free-form sentence with symbol names, old/new names, fully-qualified imports and enclosing symbols, e.g. "Method renamed from foo to foo2 in Prog", "Import kafka.log.LogManager removed in ...". | **Direct source text / source-derived identifiers.** | **Exclude entirely.** Only derive a bounded `kind` from a fixed leading-keyword map; discard the remainder. Never serialize the sentence. |
| `component_kind` | One of `add`, `delete`, `rename` in the samples. | Safe pipeline category. | **Transform** with a strict map: `add`→`added`, `delete`→`removed`, `rename`→`modified`, anything else→`unclassified`. |
| `changes[]` | List of raw edge changes. | Can be very large. | **Transform** into bounded `changes[]` with mapped kind and integer locations. Never copy raw. |
| `changes[].kind` | `Addition` or `Removal` in the samples. | Safe pipeline category. | **Transform**: `Addition`→`added`, `Removal`→`removed`, anything else→`unclassified`. |
| `changes[].from`, `.to` | Side objects. | Container for source-derived fields. | **Transform** into `base_location` / `head_location`; include only `path`, `start_line`, `end_line`, `start_column`, `end_column`. |
| `.java_id` | Large integers such as `238357312`. | Internal JDT node identifier; source-derived and opaque. | **Exclude.** |
| `.type` | JDT node type such as `SimpleName (atom)` or `VariableDeclarationFragment (list)`. | Structural AST metadata; not user source text, but reveals internal structure and can be correlated. | **Exclude raw.** Do not copy; a future bounded structural enum would require a separate review. |
| `.content` | Raw source text, identifiers and literals: `foo`, `foo2`, `Car`, `Bike`, `int`, `LogManager`. | **Direct source text.** | **Exclude always.** |
| `.position` | String `line:col-col`, e.g. `3:8-11`, `19:0-28`. | Source location; navigation metadata. | **Parse** into bounded integers. Never copy the string. |
| `.file` | Relative repository path such as `Prog.java` or `MirrorMetadataManager.java`. | Navigation metadata; can disclose repository structure. | **Keep** as a validated relative path, only behind the user's GitHub authorization. Not source text. |
| `edge_label` | `NameRes:SimpleName:foo@75`. | Contains symbol names, node types and internal numeric IDs. | **Exclude.** |
| `edge_label_full` | `NameRes:SimpleName:foo@75 -> NameRes:SimpleName:foo@115`. | Same risk, plus cross-node identifiers. | **Exclude.** |

The `summary.json` samples also contain `example`, `status`, `diff_component_count`, `novel_count`, `golden_output_components_count` and `notes`.

| Raw summary field | Projection action |
|---|---|
| `example` | **Exclude.** Fixture label, not viewer data. |
| `notes` | **Exclude.** Free text can contain source-derived detail. |
| `status` | **Transform** `PASS`→`pass`, `FAIL`→`fail`, anything else→`unknown` into `summary.pipeline_status`. |
| `diff_component_count` | Do not copy blindly; recompute from projected components. |
| `novel_count` | Optional count only (`summary.novel_markers`), bounded nonnegative integer. Never copy marker text. |
| `golden_output_components_count` | **Exclude.** Test-harness metadata. |

`manifest.json` is also not a viewer payload. Only its already-trusted identity fields (artifact name, base/head revisions) may be cross-checked; do not copy `input_references`, checksums or free-form provenance into the projection.

## Trusted changed-file metadata (independent of the analysis)

An empty `diff_components` array is an **analysis** result, not evidence that the input diff had no changed files. The `complexArgument` sample is exactly this case: `result.txt` contains `Novel` lines while `diff_components` is `[]`.

Therefore changed-file metadata must be derived independently from trusted input metadata, never from `components` or `files` inferred from components. The workflow that materializes `base_sha` and `head_sha` should record the authoritative changed-file list, for example the output of `git diff --name-status <base_sha> <head_sha>` (or an equivalent trusted manifest field captured from the same immutable inputs). The projection builder then:

1. Reads the trusted name-status list and maps each status (`A`, `D`, `M`, `R`, `C`, `T`, ...) to a bounded `files[].change` enum.
2. Sets `summary.changed_files` to that list's length and `summary.input_diff_status` to `present` (nonzero) or `empty` (zero).
3. If the trusted list is missing or cannot be verified against the recorded SHAs, sets `summary.input_diff_status` to `unknown`, `summary.changed_files` to `null`, and does not emit a false zero. It may still emit component-derived `files[]` entries with `change: "unknown"`, but must not claim the repository had zero changed files.

Component paths never determine the changed-file set. A path may appear in both the trusted list and the components; the trusted list is authoritative for `files[].change` and `summary.changed_files`.

## Field allowlist

| Field | Type | Limits | Derivation / policy |
|---|---|---|---|
| `schema_version` | string | Exact `1.0.0` | Required. |
| `repository.id` | integer | Positive | Validate against GitHub API; required. |
| `repository.full_name` | string | 1–140 chars, `OWNER/REPO` | Validate against GitHub API; required. |
| `pull_request.number` | integer | Positive | Required. |
| `pull_request.url` | string | ≤256 chars, `https://github.com/...` | Required; never a token or signed URL. |
| `workflow_run.id` | integer | Positive | Required. |
| `workflow_run.attempt` | integer | ≥1 | Required. |
| `workflow_run.url` | string | ≤256 chars | Required. |
| `workflow_run.workflow_ref` | string | ≤512 chars | Provenance; no credentials. |
| `workflow_run.reusable_workflow_sha` | string | 40 lowercase hex | Immutable release pin. |
| `artifact.name` | string | 1–128 chars, `[a-z0-9][a-z0-9-]*` | Join key; must match discovered artifact exactly. |
| `revisions.base_sha`, `head_sha` | string | 40 lowercase hex | Immutable source retrieval. |
| `generated_at` | string | RFC 3339 UTC | Report creation time. |
| `summary.outcome` | enum | `success`, `empty_analysis`, `empty_input`, `failed`, `unknown` | `empty_analysis` when the trusted input diff had changes but analysis produced zero components; `empty_input` only when the trusted input diff had zero changed files; `success` when components were produced. Never infer either empty case from `components.length` alone. |
| `summary.pipeline_status` | enum | `pass`, `fail`, `unknown` | Transformed from `summary.json` status; never copy notes. |
| `summary.input_diff_status` | enum | `present`, `empty`, `unknown` | Whether trusted changed-file metadata was available and, if so, whether it had any changed files. `unknown` when the workflow did not record it. |
| `summary.changed_files` | integer or null | 0–5,000, or null | Count of changed files from **trusted input diff metadata** (for example `git diff --name-status <base_sha> <head_sha>` recorded by the workflow), never from `components.length`. `null` (never `0`) when the metadata is unavailable. |
| `summary.components` | object | Counts 0–20,000 each | Counts by component `change` from the analysis result. |
| `summary.changes` | object | Counts 0–50,000 each | Counts by change `kind` from the analysis result. |
| `summary.novel_markers` | integer | 0–1,000,000 | Optional count only. |
| `files[].path` | string | 1–1,024 chars, relative | Navigation only; reject absolute, `.`/`..`, backslash, NUL. |
| `files[].change` | enum | `added`, `removed`, `modified`, `renamed`, `unclassified`, `unknown` | Derived from trusted input diff status (`A`, `D`, `M`, `R`, ...), not from components. Use `unknown` if the trusted status is unavailable. |
| `files[].previous_path` | string or null | 1–1,024 chars, relative, or null | Old path for a rename from trusted diff metadata; null otherwise. |
| `files[].base_location`, `.head_location` | object or null | Same location bounds as below | Component-derived bounding box for that file, or null when no component touches it. |
| `components[].ref` | string | `cmp-[0-9]{6}` | Report-local, assigned in deterministic order. |
| `components[].parent_ref` | string or null | `cmp-[0-9]{6}` or null | Raw outputs have no reliable parent; use null unless a future mapper proves it. |
| `components[].kind` | enum | `import`, `type`, `method`, `constructor`, `field`, `variable`, `parameter`, `unknown` | Derived only from a fixed leading-keyword map; never serialize the sentence. |
| `components[].change` | enum | `added`, `removed`, `modified`, `unchanged`, `unclassified` | Mapped from `component_kind`. |
| `components[].change_count` | integer | 0–2,000 | Must equal `changes.length`. |
| `components[].base_location`, `.head_location` | object or null | See location bounds | Bounding box of the component's changes. |
| `components[].changes[]` | array | ≤2,000 per component; ≤50,000 total | Bounded per-change projection. |
| `components[].changes[].kind` | enum | `added`, `removed`, `unchanged`, `unclassified` | Mapped from raw `kind`. |
| `components[].changes[].base_location`, `.head_location` | object or null | See location bounds | From `from` / `to`; see mapping caveat. |

### Location object bounds

| Field | Type | Limits |
|---|---|---|
| `path` | string | 1–1,024 chars, validated relative path |
| `start_line`, `end_line` | integer | 1–2,000,000; `end_line >= start_line` |
| `start_column`, `end_column` | integer or null | 0–1,000,000; `end_column > start_column` when both present |

Raw `position` is `line:col-col`. Interpret the line as 1-based, columns as 0-based JDT offsets, and the end column as exclusive. For single-line positions set `start_line = end_line` and both columns. If a future position spans lines, set `start_line`/`end_line` and set both columns to null. The mapper must validate the slice against a known structural token before relying on columns.

### Global bounds

- Maximum `report.json` size: 2 MiB.
- Maximum `files`: 5,000.
- Maximum `components`: 20,000.
- Maximum `changes` per component: 2,000.
- Maximum total `changes`: 50,000.
- Reject duplicate `files[].path`, duplicate `components[].ref`, duplicate/unknown object keys, non-finite numbers and malformed timestamps.
- Reject any string that fails its length/pattern rule rather than truncating silently.

## Deterministic mapping

1. Parse `diff_components.json` and reject any unexpected top-level or child field. Do not pass unknown fields through.
2. For each component, map `component_kind` to `change`; map the leading keyword of `component_name` to `kind` through a fixed allowlist; discard the rest of the string.
3. For each change, map `kind`; transform `from` into `base_location` and `to` into `head_location`. This from/to ↔ base/head assumption matches the rename and add samples but must be validated by the mapper tests, especially for edges that are not simple renames.
4. Compute component and file bounding boxes from the transformed locations.
5. Sort components deterministically (for example by `path`, `start_line`, `start_column`, then raw `component_id`) and assign `cmp-NNNNNN` refs. Do not reuse raw `component_id` values.
6. Build `files[]` from the trusted changed-file metadata (name-status between the recorded `base_sha` and `head_sha`), not from component paths. Set each `change` from the trusted status and `previous_path` from a rename record. If the metadata is unavailable, set `summary.input_diff_status: "unknown"`, `summary.changed_files: null` and do not claim zero files.
7. Attach component-derived `base_location`/`head_location` bounding boxes to matching files; leave them null for changed files with no components. Compute analysis summary counts from the transformed component/change arrays; optionally read only the `status` enum and `novel_count` integer from `summary.json`.
8. Set `summary.outcome` from the trusted input status and the analysis result: `empty_input` only for a verified zero-file input diff, `empty_analysis` when the input had changes but analysis produced no components, `success` when components exist, otherwise `failed`/`unknown`.
9. Serialize with the fixed allowlist and validate against the schema and bounds. Run the canary checks before upload.

## Empty analysis result vs empty input diff

These are different states and must never collapse into each other.

**Empty analysis result.** The trusted input diff had one or more changed files, but analysis produced zero components. The `complexArgument` sample is exactly this: `{"diff_components": []}` while `result.txt` contains `Novel` lines and its summary reports `FAIL` and three novel markers. Represent it explicitly:

- `components`: `[]`
- `summary.outcome`: `empty_analysis`
- `summary.input_diff_status`: `present`
- `summary.changed_files`: the trusted changed-file count (for example `1`), never derived from `components.length`
- `files`: the trusted changed files with their `change` from name-status; locations are `null` because no component touches them
- `summary.pipeline_status`: transformed from the pipeline summary (`fail` for this sample, or `unknown` if absent)
- all `summary.components` and `summary.changes` counts: `0`
- optional `summary.novel_markers`: the count only (for example `3`); never copy marker text or `notes`

**Empty input diff.** The trusted input metadata verified zero changed files:

- `components`: `[]`
- `files`: `[]`
- `summary.outcome`: `empty_input`
- `summary.input_diff_status`: `empty`
- `summary.changed_files`: `0`
- all `summary.components` and `summary.changes` counts: `0`

**Unknown input metadata.** The trusted changed-file list is unavailable or cannot be verified:

- `summary.input_diff_status`: `unknown`
- `summary.changed_files`: `null` (never `0`)
- `files`: either `[]` or component-derived paths marked `change: "unknown"`; the viewer must not say "0 files changed"

An empty component list is valid report data, not a schema error. The viewer must show "no components produced" without inferring source text from the summary, and must show "input changed-file metadata unavailable" when `changed_files` is null.

## Example projected JSON (derived from `funcRename`, source-free)

The `funcRename` sample has one `rename` component named after a method, with two raw changes (a removal and an addition) whose `from` positions are on line 3 and `to` positions on line 6. The projection below keeps only the mapped category, integer locations and the relative path. It contains no symbol names, source text, literals, node types, edge labels or `java_id` values. The path `Prog.java` is retained solely as navigation metadata and remains behind the same authorization boundary as source.

```json
{
  "schema_version": "1.0.0",
  "repository": {
    "id": 123456789,
    "full_name": "OWNER/REPOSITORY"
  },
  "pull_request": {
    "number": 42,
    "url": "https://github.com/OWNER/REPOSITORY/pull/42"
  },
  "workflow_run": {
    "id": 987654321,
    "attempt": 2,
    "url": "https://github.com/OWNER/REPOSITORY/actions/runs/987654321",
    "workflow_ref": "OWNER/REPOSITORY/.github/workflows/diffmagic.yml@refs/heads/main",
    "reusable_workflow_sha": "0123456789abcdef0123456789abcdef01234567"
  },
  "artifact": {
    "name": "pr-42-a2-0123456789abcdef"
  },
  "revisions": {
    "base_sha": "0123456789abcdef0123456789abcdef01234567",
    "head_sha": "89abcdef0123456789abcdef0123456789abcdef"
  },
  "generated_at": "2026-12-09T00:00:00Z",
  "summary": {
    "outcome": "success",
    "pipeline_status": "unknown",
    "input_diff_status": "present",
    "changed_files": 1,
    "components": {
      "added": 0,
      "removed": 0,
      "modified": 1,
      "unchanged": 0,
      "unclassified": 0
    },
    "changes": {
      "added": 1,
      "removed": 1,
      "unchanged": 0,
      "unclassified": 0
    }
  },
  "files": [
    {
      "path": "Prog.java",
      "change": "modified",
      "previous_path": null,
      "base_location": {
        "path": "Prog.java",
        "start_line": 3,
        "end_line": 3,
        "start_column": 8,
        "end_column": 12
      },
      "head_location": {
        "path": "Prog.java",
        "start_line": 6,
        "end_line": 6,
        "start_column": 23,
        "end_column": 27
      }
    }
  ],
  "components": [
    {
      "ref": "cmp-000001",
      "parent_ref": null,
      "kind": "method",
      "change": "modified",
      "change_count": 2,
      "base_location": {
        "path": "Prog.java",
        "start_line": 3,
        "end_line": 3,
        "start_column": 8,
        "end_column": 12
      },
      "head_location": {
        "path": "Prog.java",
        "start_line": 6,
        "end_line": 6,
        "start_column": 23,
        "end_column": 27
      },
      "changes": [
        {
          "kind": "removed",
          "base_location": {
            "path": "Prog.java",
            "start_line": 3,
            "end_line": 3,
            "start_column": 8,
            "end_column": 11
          },
          "head_location": {
            "path": "Prog.java",
            "start_line": 6,
            "end_line": 6,
            "start_column": 23,
            "end_column": 26
          }
        },
        {
          "kind": "added",
          "base_location": {
            "path": "Prog.java",
            "start_line": 3,
            "end_line": 3,
            "start_column": 8,
            "end_column": 12
          },
          "head_location": {
            "path": "Prog.java",
            "start_line": 6,
            "end_line": 6,
            "start_column": 23,
            "end_column": 27
          }
        }
      ]
    }
  ]
}
```

`pipeline_status` is `unknown` in this example because no `summary.json` was present for `funcRename` in the inspected sample set. `input_diff_status: "present"` and `changed_files: 1` are shown from an assumed trusted `git diff --name-status` record for the same base/head SHAs; if that record were absent the projection must use `"unknown"` and `null`, not `0`. The identity fields are placeholders, not data from a real run.

## Example empty analysis result (`complexArgument` shape, source-free)

The input diff has a changed file and the analysis produced no components. The changed file comes from trusted name-status metadata, not from `components`.

```json
{
  "summary": {
    "outcome": "empty_analysis",
    "pipeline_status": "fail",
    "input_diff_status": "present",
    "changed_files": 1,
    "components": { "added": 0, "removed": 0, "modified": 0, "unchanged": 0, "unclassified": 0 },
    "changes": { "added": 0, "removed": 0, "unchanged": 0, "unclassified": 0 },
    "novel_markers": 3
  },
  "files": [
    {
      "path": "result.txt",
      "change": "modified",
      "previous_path": null,
      "base_location": null,
      "head_location": null
    }
  ],
  "components": []
}
```

## Example empty input diff (verified zero changed files)

Only use this when the trusted input metadata proves the diff changed no files. Do not use it merely because `diff_components` is empty.

```json
{
  "summary": {
    "outcome": "empty_input",
    "pipeline_status": "pass",
    "input_diff_status": "empty",
    "changed_files": 0,
    "components": { "added": 0, "removed": 0, "modified": 0, "unchanged": 0, "unclassified": 0 },
    "changes": { "added": 0, "removed": 0, "unchanged": 0, "unclassified": 0 }
  },
  "files": [],
  "components": []
}
```

## Artifact identity supplied by GitHub, not embedded in report.json

GitHub assigns `artifact_id`, `created_at`, `expires_at`, `digest` and `size_in_bytes` after the workflow uploads the artifact. The projection cannot reliably contain its own artifact ID because the ID does not exist when the file is created. The viewer therefore combines the validated report with the artifact metadata returned by GitHub's Actions API. The outer resolved report model contains those artifact fields and the exact artifact ID.

The workflow run ID and attempt remain inside `report.json`; `artifact.name` includes the PR number and run attempt (for example `pr-42-a2-...`) so reruns are distinguishable. The viewer lists artifacts for the exact run and selects the exact name, never the newest artifact across the repository.

## Explicitly forbidden fields

Do not include:

- Source code, snippets, diff hunks, literals, comments or source text, including raw `content`.
- Symbol/class/method/field names or signatures, including `component_name` and the name-bearing parts of `edge_label` / `edge_label_full`.
- Raw `lhs.json`, `rhs.json`, `result.txt`, `log.txt`, `diff_components.json`, `diff_nodes.json` or `precomputed_diffs.json` content.
- Raw AST/Difftastic IDs, internal node hashes, source-derived unique IDs or opaque hashes of source content, including `java_id`.
- Raw node type strings, edge labels, full input diff, logs, stack traces, absolute runner paths or environment variables.
- Access tokens, installation identifiers used as credentials, signed artifact URLs or other secrets.

Relative file paths and line/column locations are permitted only as navigation metadata. Paths can reveal repository structure, so they remain accessible only after the user's GitHub authorization succeeds. Do not use a path as a substitute for source authorization.

## Source context retrieval

When the user selects a file/component, the viewer calls GitHub directly with the user's user access token and `Contents: read`, requesting the file at `base_sha` or `head_sha` through `GET /repos/{owner}/{repo}/contents/{path}?ref={full_sha}`. The viewer loads only the needed files and line ranges, in browser memory. It must not request a mutable branch ref or embed source in the report.

The viewer re-derives text as follows:

1. Take `path` and the location from the validated projection.
2. Fetch that path at the exact `base_sha` (for `base_location`) or `head_sha` (for `head_location`) with the Contents API.
3. Decode the base64 content in memory and split it into lines.
4. Slice from `start_line` to `end_line` (1-based, inclusive) and from `start_column` to `end_column` (0-based, end exclusive) when both columns are present.
5. Render the slice as text, never HTML. Do not persist or transmit it.

GitHub documents the Contents API's `ref` parameter and fine-grained `Contents: read` permission: [REST API: repository contents](https://docs.github.com/en/rest/repos/contents).

## Mapping status and next work

The source-to-schema mapping above is a proposed deterministic algorithm, not implemented code. Before implementation, add:

- a read-only projection builder and JSON Schema with `additionalProperties: false`;
- unit tests for each sample shape, including `complexArgument` empty output;
- canary tests proving known identifiers/literals/edge-label tokens/`java_id` values never appear in `report.json`;
- a fuzz/limits test for oversized components, changes, paths and positions;
- a validation test that a report with any forbidden field or unknown key is rejected.

This is a separate report-projection task. It is not permission to change the semantic pipeline, `materialize.py`, the artifact staging script or any workflow.


## Current minimal viewer POC note (2026-12-09)

This proposal remains a future producer-side report contract. The minimal viewer POC on `viewer/minimal-report` does **not** implement or require `report.json`; it validates the existing schema-v2 ZIP in the browser and projects the verified `diff_components.json`, `diff_nodes.json` and `precomputed_diffs.json` into its UI. Do not treat the proposed schema as the current artifact format.

The real `tmptest` artifact also confirms an important semantic rule: `changes[].from` and `changes[].to` are graph endpoints, not a guaranteed old/new pair. The viewer determines the source side from `changes[].kind` (`Removal` = before, `Addition` = after), consistent with the legacy viewer's behavior. The same rule applies to the node `kind` field. Textual diff lines not covered by semantic ranges remain visible as miscellaneous changes.
