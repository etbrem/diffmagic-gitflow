# Minimal Report Viewer POC

## Status

Implementation is on branch `viewer/minimal-report` under `proof/`, with a reusable consumer template at `templates/consumer-diffmagic.yml`. It is not deployed to the GitHub Pages branch. Live workflow dispatch, installer writes, and consumer-repo OAuth acceptance remain unverified without explicit approval and App `actions: write`.

## Modes

1. **Run Diffmagic** — lists configured consumer repositories the user can access, resolves base/head branches or SHAs, dispatches `workflow_dispatch` with a unique `request_id`, polls for the exact run (never latest-on-branch), and loads the artifact whose name starts with `req-<request_id>`. Browser refresh resumes polling via `sessionStorage` (request id and dispatch timestamp only).
2. **Install to repo** — classifies the recommended `.github/workflows/diffmagic.yml` as current, missing, or conflicting; shows exact file contents; does not overwrite conflicts or push without Contents write approval.
3. **Load report** — existing GitHub run/artifact path plus manual local ZIP validation (`verifyArtifactOffline`).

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

## Java / generic discovery blockers

Recursive `materialize.py` staging (including changed-only commit pairs) does **not** prove the Java/JDT → Difftastic → Python pipeline handles arbitrary layouts: `EVIDENCE.md` records empty-side Java failures, RHS-only Difftastic gaps, and weak subprocess error propagation. The reusable workflow lists staged `lhs`/`rhs` files generically; consumer repos should not copy tmptest-style `src/**/*.java` push path filters when a generic workflow is required.

## Files

- `templates/consumer-diffmagic.yml` (repo root): thin `workflow_dispatch` + optional PR caller (no Kafka path filters).
- `proof/index.html`: landing page.
- `proof/auth/index.html`: PKCE sign-in entry.
- `proof/auth/callback/index.html`: token exchange and viewer handoff.
- `proof/viewer.js`: three-mode shell and orchestration.
- `proof/viewer-config.mjs`, `viewer-github.mjs`, `viewer-revision.mjs`, `viewer-run.mjs`, `viewer-install.mjs`, `viewer-artifact.mjs`, `viewer-report.mjs`: run/install/load support modules.
- `proof/viewer-core.mjs`: manifest/checksum validation and semantic projection.
- `proof/viewer.css`: responsive report layout.
- `proof/test-auth-static.mjs`: static security/structure checks.
- `proof/test-viewer-core.mjs`: regression test against the downloaded real consumer artifact.

## Tests

Run from this directory:

```sh
node test-auth-static.mjs
node test-viewer-dispatch.mjs
node test-viewer-install.mjs
node test-viewer-revision.mjs
node test-workflow-contract.mjs
node test-java-discovery.mjs
DIFFMAGIC_ARTIFACT_DIR=/path/to/extracted-artifact \
DIFFMAGIC_ARTIFACT_ZIP=/path/to/artifact.zip \
  node test-viewer-core.mjs
```

The second test uses the actual `tmptest` artifact metadata and asserts ZIP digest, manifest identity, all nine payload checksums, component mapping, source ranges and miscellaneous-line classification.

Browser OAuth access to the consumer artifact must still be exercised from the deployed Pages origin. A successful central-repository fixture test does not establish consumer-repository access. No GitHub App permissions were broadened, and no workflow or producer changes are included.
