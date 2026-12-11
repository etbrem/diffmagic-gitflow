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


## Viewer authentication and GitHub App permission boundary

The least-privilege permissions above apply to the pipeline analysis job and its GITHUB_TOKEN. They are not the permission set for the interactive viewer. The deployed viewer currently performs both reads and writes:

- Actions workflow discovery, run/job/artifact listing and ZIP download.
- Workflow dispatch.
- Repository setup/install through Git Data refs, blobs, trees and commits.
- Workflow file creation/update through Contents.
- Pull-request creation.

The current viewer therefore requires the corresponding GitHub App user-token permissions: Actions write, Contents write, Pull requests write, Workflows write and Metadata read. Verify the actual registered App permissions before staging; UI declarations are not proof of the registration. Future product work may make write capabilities optional and reduce permissions, but the initial BFF migration preserves them.

The viewer uses a GitHub App user access token, not a broad installation token. Effective repository access remains constrained by both the user's own GitHub access and the App's granted permissions. Do not increase the pipeline job's GITHUB_TOKEN permissions to satisfy viewer operations.

The BFF implementation is in draft PR #23 and is not deployed. Its security boundary is:

- Worker-hosted same-origin application under the selected workers.dev namespace; GitHub Pages remains the static origin behind a fixed-path proxy.
- Access and refresh tokens remain server-side in AES-256-GCM encrypted Durable Object records; no bearer token is returned to browser JavaScript.
- Persistent host-only Secure/HttpOnly/SameSite=Lax session cookie, 30-day idle expiry and 180-day absolute expiry, capped by GitHub refresh-token expiry.
- Normal logout revokes only the local BFF session. GitHub App grant revocation is a separate future disconnect action.
- Typed GitHub API allowlist; writes require same-origin Fetch Metadata, exact Origin, synchronizer CSRF and durable idempotency.
- Artifact ZIP redirects are validated and streamed by the Worker; GitHub Authorization is never forwarded to the storage host.
- Static Pages proxy strips browser credentials and Pages cookies, rejects arbitrary upstreams and applies bounded cache behavior.

No production Worker, GitHub App callback/permission, Cloudflare Access or Pages configuration changes have been made by PR #23. Staging and production cutover require separate approval.
