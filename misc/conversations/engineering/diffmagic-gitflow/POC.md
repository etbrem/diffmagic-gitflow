# Issue-comment POC

## Purpose

Eventually prove the end-to-end path: issue comment -> input validation -> source preparation -> Diffmagic runtime -> downloadable Actions artifact.

**Implementation is deferred.** The current project stage is limited to public installation, headless runtime preparation and validation.

## Proposed command inputs

The future command must support exactly one of two input modes:

**Directory mode** — compare two explicitly supplied GitHub directory URLs. This is intended to run the checked-in example fixtures without needing a commit comparison. Example URL shapes:

```text
https://github.com/Bitroix1/change_viewer/tree/e726e9a64ebe5a889d9015d28ce3e6665394c279/diff-files/0-kafka/lhs
https://github.com/Bitroix1/change_viewer/tree/e726e9a64ebe5a889d9015d28ce3e6665394c279/diff-files/0-kafka/rhs
```

Resolve each URL to repository, immutable commit SHA and directory path. Retrieve only the selected subtrees and their file contents; do not clone/download the full repository or initialize submodules. Preserve relative paths and record a manifest of retrieved files. The exact command syntax and whether the two URLs may identify different repositories remain open.

**Commit mode** — compare two commits in the repository receiving the command. The command supplies a before SHA and an after SHA. Compute the changed path set with rename detection disabled, retrieve only those paths from both revisions, and create empty counterpart files for paths absent on one side.

A candidate grammar (not finalized or implemented) is:

```text
/run-diffmagic --lhs <github-directory-url> --rhs <github-directory-url>
/run-diffmagic --before <full-sha> --after <full-sha>
```

Do not accept free-form shell fragments, arbitrary local paths or extra unvalidated arguments. Directory URLs must be parsed as data, not interpolated into shell commands. Resolve branch/tag refs to immutable SHAs before retrieval.

## Efficient input preparation

- Directory mode: enumerate only the selected directory subtree using a scoped GitHub Contents/tree traversal or filtered sparse checkout; fetch blobs only for files beneath that path.
- Commit mode: use a partial/filtered fetch or equivalent Git tree/blob API. Compute `git diff --name-only --no-renames BEFORE AFTER`, then materialize only those changed paths from both commits. Avoid checking out or copying the complete source tree.
- Preserve repository-relative paths; sort and deduplicate paths deterministically.
- Record source URLs/repository, resolved commits, selected paths, file modes and any synthesized empty counterparts in `manifest.json`.
- Reject or separately handle submodules/gitlinks, symlinks, binary/special files and unsafe paths until their policies are explicit.
- Do not flatten directory trees. The current Java pipeline indexes syntax by basename, so duplicate basenames are a known compatibility constraint requiring resolution before generic use.

## Future event and validation

When implementation is authorized, use `issue_comment` with `types: [created]`. The listener must be present on the default branch of the repository receiving comments.

Before any checkout or execution:
1. Require an open issue (not a PR for the first POC, unless explicitly enabled later).
2. Require the exact command grammar and exactly one input mode.
3. Require `author_association` in `OWNER`, `MEMBER`, `COLLABORATOR`; consider a stronger explicit actor allowlist if the repository's collaborator model warrants it.
4. Validate full 40-character hexadecimal SHAs in commit mode.
5. Validate GitHub directory URLs against an explicit host/path grammar; resolve refs to immutable SHAs.
6. Confirm repositories, commits and paths exist and are allowed for the intended comparison.
7. Check out workflow implementation from its trusted default branch; do not check out source-repository content as workflow code.
8. Emit validated inputs as step/job outputs; use those pinned outputs downstream.

The existing xMix workflow is a future precedent for exact command matching, trusted author associations, open issue checks, read-only permissions and pinned SHAs. Reuse generic principles, not xMix-specific PR/head selection or private-submodule logic.

## Future job outline

- `validate-comment`: validate event, actor, command and input mode.
- `prepare-inputs`: resolve refs, enumerate changed/selected paths, materialize `lhs/` and `rhs/`, and write a manifest.
- `run-diffmagic`: run the immutable runtime image without source-read credentials.
- `upload-results`: upload outputs, manifest and sanitized logs with bounded retention.
- `report` (optional): post a concise success/failure comment or reaction. This requires `issues: write`; omit from the first iteration unless materially useful.

Use least-privilege job permissions. Default to `contents: read`; grant `issues: write` only to a separate reporting job if needed. Avoid `pull-requests: write`, package write and broad repository permissions.

## Artifact

Suggested name: `diffmagic-<short-before>-<short-after>` for commit mode, or a bounded deterministic name for directory mode.

Include:
- verified pipeline outputs;
- `manifest.json`;
- tool and image digest provenance;
- stdout/stderr and sanitized run logs.

Do not include complete source checkouts or credentials. Set a bounded retention period. Artifact upload should run on success and, where useful, failure so diagnostics are not lost; mark partial outputs clearly.

## POC acceptance criteria

- Only an authorized, exact command triggers the workflow.
- Exactly one input mode is accepted.
- Invalid commands, unauthorized actors, closed issues, malformed SHAs, invalid directory URLs and missing commits/paths fail before runtime execution.
- Directory mode retrieves only the two selected subtrees.
- Commit mode stages only modified/added/deleted paths with correct relative paths; missing sides contain empty files.
- The pipeline runs headlessly on a fresh GitHub-hosted VM using the prebuilt image.
- Required outputs are present and valid according to their formats.
- Artifact contains outputs and provenance, not source checkouts or secrets.
- Failures produce a failing workflow status and actionable sanitized diagnostics.
