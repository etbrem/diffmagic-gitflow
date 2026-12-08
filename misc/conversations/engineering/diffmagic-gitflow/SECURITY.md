# Security model

## Threat model

The issue-comment body, issue metadata, source repository, selected commits, filenames, source contents and generated artifacts are untrusted input. A trusted author association is a trigger authorization signal, not proof that the source code is safe.

## Trigger hardening

- Match one exact command grammar; do not use loose substring matching.
- Require the issue to be open and, for the first POC, not a pull request.
- Restrict trigger authors to repository owners/members/collaborators; an explicit actor allowlist is stronger where feasible.
- Validate source repository against an allowlist or a trusted repository variable. Do not allow arbitrary repository names by default.
- Validate full commit SHA syntax and verify the commits exist in the configured repository.
- Resolve and pass exact SHAs; never use branch names after validation.
- Apply concurrency controls and reasonable job timeouts to prevent accidental run storms.
- Never interpolate comment text directly into shell code. Pass validated values through environment variables or typed reusable-workflow inputs.

## Permissions and credentials

- Start with `contents: read` only.
- Do not expose package-publish or cross-repository read credentials to the run job.
- Source installation uses public repositories only and must not require a PAT, GitHub App token or other GitHub credential.
- If publishing to GHCR requires authentication, keep the package-publish credential confined to the trusted image-publishing job. It must never be needed to clone source repositories or be exposed to runtime execution.
- Do not place any credentials in clone URLs, Docker build args, image layers, logs or image metadata.
- Do not execute comment-controlled scripts, workflow files or arbitrary code with a repository-read token.
- Use `persist-credentials: false` for checkout unless a narrowly scoped write is explicitly required.
- If artifact reporting needs issue write access, isolate it in a separate job.

## Source execution isolation

The Diffmagic pipeline necessarily parses and processes source files from the selected commits. Treat this as execution of potentially hostile input:
- run on a fresh GitHub-hosted VM;
- no repository write token, package credentials or unrelated secrets in the analysis job;
- no persistent self-hosted runner state;
- bounded timeout and resource use;
- no privileged Docker socket or host mounts beyond the required workspace;
- pin third-party Actions to immutable commit SHAs for hardened production use;
- pin the runtime image by digest.

## Path and file safety

- Use Git-derived paths, not comment-provided paths.
- Preserve repository-relative paths and validate before writing.
- Do not follow symlinks while materializing inputs.
- Reject submodule gitlinks and special files until explicitly supported.
- Prevent path traversal and collisions; do not flatten paths.
- Set file-count and total-size limits to protect runner capacity.
- Avoid logging source contents.
- Sanitize artifact names and never let user input select arbitrary output paths.

## Artifact hygiene

Upload only pipeline outputs, a manifest and sanitized diagnostics. Do not upload:
- full source checkouts or Git object databases;
- tokens, credentials or environment dumps;
- unrelated runner files;
- build caches or toolchain sources.

Use a bounded artifact retention period. Make partial/failure artifacts distinguishable from complete successful outputs.
