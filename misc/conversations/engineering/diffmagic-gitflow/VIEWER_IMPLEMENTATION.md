# Minimal Report Viewer POC

## Status

Implementation is on branch `viewer/minimal-report` in the source tree under `proof/`. It is not deployed to the GitHub Pages branch. The consumer-repository browser OAuth acceptance test remains unverified.

## Design decisions

- Preserve the existing GitHub App OAuth authorization-code + PKCE flow and exchange-only Cloudflare Worker.
- Keep the user access token in JavaScript memory only. The callback stores only the OAuth state and PKCE verifier in session storage, removes callback query parameters, verifies `/user`, then passes the token directly to the viewer.
- Let the user enter an owner/repository and exact Actions run ID, then select an artifact belonging to that run. No central-repository fixture is required.
- Keep the current consumer workflow and artifact format unchanged. The current artifact does not contain `report.json`; the viewer creates a bounded, in-memory projection from verified schema-v2 outputs instead of introducing a producer-side mapper.
- Retrieve selected source files through the authenticated GitHub Contents API at immutable base/head SHAs.
- Render all artifact-derived strings as text. Artifact content is never interpreted as HTML or script.

## Artifact validation

Before parsing report outputs, the viewer checks:

1. ZIP byte length and, when GitHub supplies it, the artifact SHA-256 digest.
2. Artifact ID, name, repository ID, workflow run ID and workflow head SHA against the selected GitHub repository/run.
3. Manifest schema version, artifact name, repository identity, before/after revisions and source revision identity.
4. Exact correspondence between payload entries and manifest checksum entries.
5. Every listed payload SHA-256 checksum.
6. The manifest input-diff identity against the verified patch checksum.

Only then does it parse `outputs/diff_components.json`, `outputs/diff_nodes.json` and `outputs/precomputed_diffs.json`.

## Semantic mapping

- `diff_components.json` supplies component identity, display name, classification and semantic relationships.
- `diff_nodes.json` supplies component-associated AST nodes and source ranges.
- `precomputed_diffs.json` supplies changed-file paths and line-level diff hunks.
- The legacy viewer's side rule is retained: a `Removal` change belongs to the before side; an `Addition` belongs to the after side. `from` and `to` are graph endpoints, not an unconditional before/after pair.
- Textual diff lines outside all component ranges remain visible as miscellaneous/unassigned changes.

The verified `tmptest` artifact demonstrates why this matters: it has an added `isReady` method component, while the `version()` literal change also appears in the textual diff but is not represented by that component.

## Files

- `proof/index.html`: landing page.
- `proof/auth/index.html`: PKCE sign-in entry.
- `proof/auth/callback/index.html`: token exchange and viewer handoff.
- `proof/viewer.js`: repository/run/artifact selection, GitHub API access and UI.
- `proof/viewer-core.mjs`: manifest/checksum validation and semantic projection.
- `proof/viewer.css`: responsive report layout.
- `proof/test-auth-static.mjs`: static security/structure checks.
- `proof/test-viewer-core.mjs`: regression test against the downloaded real consumer artifact.

## Tests

Run from this directory:

```sh
node test-auth-static.mjs
DIFFMAGIC_ARTIFACT_DIR=/path/to/extracted-artifact \
DIFFMAGIC_ARTIFACT_ZIP=/path/to/artifact.zip \
  node test-viewer-core.mjs
```

The second test uses the actual `tmptest` artifact metadata and asserts ZIP digest, manifest identity, all nine payload checksums, component mapping, source ranges and miscellaneous-line classification.

Browser OAuth access to the consumer artifact must still be exercised from the deployed Pages origin. A successful central-repository fixture test does not establish consumer-repository access. No GitHub App permissions were broadened, and no workflow or producer changes are included.
