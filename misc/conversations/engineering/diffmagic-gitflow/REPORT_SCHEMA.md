# Viewer report projection schema

**Status:** Proposed version 1.0.0 contract. This is a design artifact only; no producer or pipeline changes were made.

## Purpose and separation

The existing execution artifact is an engineering/debugging artifact, not a safe viewer payload. It currently contains seven raw pipeline outputs under `outputs/`, `input-diff.patch`, `provenance.txt` and `manifest.json`. Raw JSON may contain source-derived content and identifiers.

The viewer should read exactly one separate file, `report.json`, from the artifact. Do not render raw pipeline outputs or copy them to Pages. The projection is an allowlist, not a redacted copy of the raw files.

## Versioning and validation

- `schema_version` is a string using `MAJOR.MINOR.PATCH`; the first proposal is `1.0.0`.
- The viewer must reject unknown major versions and unknown fields. Minor/patch compatibility rules must be explicit in the validator.
- All objects use `additionalProperties: false` in the eventual JSON Schema.
- Require UTF-8 JSON; reject duplicate object keys, non-finite numbers and malformed timestamps.
- Suggested bounds: maximum `report.json` size 2 MiB; 5,000 file entries; 20,000 component entries; 1,024 characters per path; 256 characters per URL; nonnegative integer counts; valid 40-character lowercase hexadecimal commit SHAs.
- Reject a report whose repository ID, PR number, run ID, attempt, base/head SHAs or artifact name do not match the GitHub metadata and viewer locator.
- Treat every field as untrusted data. Render strings as text, never HTML.

## Proposed JSON shape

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
  "generated_at": "2026-12-08T12:00:00Z",
  "summary": {
    "outcome": "success",
    "files_changed": 3,
    "components": {
      "added": 2,
      "removed": 1,
      "modified": 4,
      "unchanged": 8,
      "unclassified": 0
    }
  },
  "files": [
    {
      "path": "src/example/Example.java",
      "change": "modified",
      "base_location": { "start_line": 10, "end_line": 28 },
      "head_location": { "start_line": 10, "end_line": 31 }
    }
  ],
  "components": [
    {
      "ref": "cmp-000001",
      "parent_ref": null,
      "kind": "method",
      "change": "modified",
      "base_location": {
        "path": "src/example/Example.java",
        "start_line": 12,
        "end_line": 18,
        "start_column": null,
        "end_column": null
      },
      "head_location": {
        "path": "src/example/Example.java",
        "start_line": 12,
        "end_line": 21,
        "start_column": null,
        "end_column": null
      }
    }
  ]
}
```

The values above are illustrative placeholders, not data from a real run. The schema is a target contract; the current raw outputs have not yet been mapped to it.

## Field allowlist

| Field | Purpose | Policy |
|---|---|---|
| `schema_version` | Projection compatibility | Required |
| `repository.id`, `full_name` | Prevent cross-repository confusion | Required; validate against API |
| `pull_request.number`, `url` | PR navigation | Required |
| `workflow_run.id`, `attempt`, `url` | Exact run and rerun identity | Required |
| `workflow_ref`, `reusable_workflow_sha` | Provenance of workflow code | Required |
| `artifact.name` | Join projection to uploaded artifact | Required |
| `revisions.base_sha`, `head_sha` | Immutable source retrieval | Required |
| `generated_at` | Report creation time | Required |
| `summary` | Compact status/count display | Required |
| `files[]` | File navigation | Relative path, change enum and line ranges only |
| `components[]` | Component-level change navigation | Report-local reference, enumerated kind/change, optional parent ref and source locations |

### Artifact identity supplied by GitHub, not embedded in report.json

GitHub assigns `artifact_id`, `created_at`, `expires_at`, `digest` and `size_in_bytes` after the workflow uploads the artifact. The projection cannot reliably contain its own artifact ID because the ID does not exist when the file is created. The viewer therefore combines the validated report with the artifact metadata returned by GitHub's Actions API. The outer resolved report model contains those artifact fields and the exact artifact ID.

The workflow run ID and attempt remain inside `report.json`; `artifact.name` includes the PR number and run attempt (for example `pr-42-a2-...`) so reruns are distinguishable. The viewer lists artifacts for the exact run and selects the exact name, never the newest artifact across the repository.

## Explicitly forbidden fields

Do not include:
- Source code, snippets, diff hunks, literals, comments or source text.
- Symbol/class/method/field names or signatures.
- Raw `lhs.json`, `rhs.json`, `result.txt`, `log.txt`, `diff_components.json`, `diff_nodes.json` or `precomputed_diffs.json` content.
- Raw AST/Difftastic IDs, internal node hashes, source-derived unique IDs or opaque hashes of source content.
- Full input diff, logs, stack traces, absolute runner paths or environment variables.
- Access tokens, installation identifiers used as credentials, signed artifact URLs or other secrets.

Relative file paths and line/column locations are permitted only as navigation metadata. Paths can reveal repository structure, so they remain accessible only after the user's GitHub authorization succeeds. Do not use a path as a substitute for source authorization.

## Source context retrieval

When the user selects a file/component, the viewer calls GitHub directly with the user's user access token and `Contents: read`, requesting the file at `base_sha` or `head_sha` through `GET /repos/{owner}/{repo}/contents/{path}?ref={full_sha}`. The viewer loads only the needed files and line ranges, in browser memory. It must not request a mutable branch ref or embed source in the report. GitHub documents the Contents API's `ref` parameter and fine-grained `Contents: read` permission: [REST API: repository contents](https://docs.github.com/en/rest/repos/contents).

## Mapping from current pipeline outputs

The current seven raw output files are candidate *inputs* to a future projection builder, not viewer inputs. The source-to-schema mapping is deliberately not asserted yet:
- `lhs.json` / `rhs.json`: potential structural input only; do not copy.
- `result.txt`: potential change classification input; do not copy raw lines.
- `diff_components.json` / `diff_nodes.json`: potential component classification/location input; exact fields require a read-only schema audit.
- `precomputed_diffs.json`: not included in the projection.
- `log.txt`, `input-diff.patch`, `provenance.txt`: never included in the projection.

Before implementation, inspect representative output files and define a deterministic, allowlisted mapper. Add schema validation, size/path limits and canary tests using known source identifiers/literals to prove they cannot appear in the projection. This is a separate report-projection task, not permission to change the semantic pipeline.
