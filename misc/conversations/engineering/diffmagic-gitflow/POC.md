# Issue-comment POC

## Purpose

Prove the end-to-end path: issue comment -> validation -> two exact commits -> changed-file staging -> Diffmagic runtime -> downloadable Actions artifact.

## Proposed command

Proposed syntax (not yet implemented):

```text
/run-diffmagic <base-sha> <head-sha>
```

The initial POC compares commits in the repository receiving the issue comment (derive this from `github.repository`). A consumer trigger installed in another repository passes that caller repository to the reusable workflow. Keep the source repository out of the comment command initially; if cross-repository comparisons are needed later, add a trusted allowlisted configuration rather than accepting arbitrary repositories from comments. Do not accept a free-form shell fragment or arbitrary path from the comment.

The command should be a single exact line. Reject extra arguments, malformed SHA values, multiline payloads and unsupported syntax. A run is bound to the immutable SHA values parsed from that comment.

## Event and validation

Use `issue_comment` with `types: [created]`. The listener must be present on the default branch of the repository receiving comments.

Before any checkout or execution:
1. Require an open issue (not a PR for the first POC, unless explicitly enabled later).
2. Require the exact command grammar.
3. Require `author_association` in `OWNER`, `MEMBER`, `COLLABORATOR`; consider a stronger explicit actor allowlist if the repository's collaborator model warrants it.
4. Validate both inputs as full 40-character hexadecimal commit SHAs.
5. Query the source repository and confirm both commits exist and are reachable/allowed for the intended comparison.
6. Check out the workflow implementation from its trusted default branch; do not check out source-repository content as workflow code.
7. Emit validated inputs as step/job outputs; use those pinned outputs downstream.

The precedent in `personal34/ws-xmix/.github/workflows/xmix-cpu.yml` uses exact command matching, trusted author associations, an open issue/PR check, read-only permissions and a validation job that pins the target SHA. The Diffmagic POC should reuse these principles, not its xMix-specific PR/head selection or private-submodule logic.

## Job outline

- `validate-comment`: validate event, actor, command and SHAs; resolve source repository; output immutable inputs.
- `prepare-inputs`: fetch the two commits, compute changed paths, materialize `lhs/` and `rhs/`, create empty counterparts for absent paths, and write a manifest.
- `run-diffmagic`: run the immutable runtime image without any source-read credential.
- `upload-results`: upload outputs, manifest and sanitized logs with a bounded retention period.
- `report` (optional): post a concise success/failure comment or reaction. This requires `issues: write`; omit from the first iteration unless it materially helps.

Use least-privilege job permissions. The default should be `contents: read`; grant `issues: write` only to a separate reporting job if needed. Avoid `pull-requests: write`, package write and broad repository permissions.

## Changed paths

Use the equivalent of:

```bash
git diff --name-only --no-renames "$BASE_SHA" "$HEAD_SHA"
```

For each returned path, populate both sides as described in [ARCHITECTURE.md](ARCHITECTURE.md). Rename detection is disabled deliberately so rename pairs are handled as delete + add until Diffmagic's missing-file behavior is fixed.

Keep staging deterministic:
- sort and deduplicate the path list;
- preserve relative directory structure;
- do not flatten basenames;
- do not stage unchanged files;
- record empty-side synthesis in the manifest;
- reject gitlinks/submodules and unsupported special files until a policy is implemented.

## Artifact

Suggested name: `diffmagic-<short-base>-<short-head>`.

Include:
- verified pipeline outputs;
- `manifest.json`;
- tool and image digest provenance;
- stdout/stderr and sanitized run logs.

Do not include the complete source checkout or credentials. Set a bounded retention period. Artifact upload should run on success and, where useful, failure so diagnostics are not lost; mark partial outputs clearly.

## POC acceptance criteria

- Only an authorized, exact comment command triggers the workflow.
- Invalid commands, unauthorized actors, closed issues, malformed SHAs and missing commits fail before runtime execution.
- Modified, added, deleted and renamed paths are staged with correct relative paths; missing sides contain empty files.
- Only changed files are passed to Diffmagic.
- The pipeline runs headlessly on a fresh GitHub-hosted VM using the prebuilt image.
- Required outputs are present and non-empty/valid according to their format.
- Artifact contains outputs and provenance, not source checkouts or secrets.
- Failures produce a failing workflow status and actionable sanitized diagnostics.
