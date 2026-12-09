# Progress

**As of 2026-12-09:** deployed Worker and frontend inspected; API contract and BFF specification drafted. User has selected the `workers.dev` hosting direction, persistent login as the preferred behavior, preservation of current write features, and GitHub Pages as the static origin behind the Worker. Exact session lifetimes and logout/disconnect behavior remain open. No implementation or infrastructure changes made.

## Repository and PR state

- PR #22 latest head after the user-decision update: `9fe05ff69d5ac45aefde85cf6eca9d361c7d27b6` (10 changed files; documentation only).

- Repository: `etbrem/diffmagic-gitflow`.
- Documentation PR: [#22](https://github.com/etbrem/diffmagic-gitflow/pull/22), OPEN, DRAFT, unmerged and mergeable on the latest recheck. Branch: `docs/auth-session-architecture`; latest head recorded below. This update is documentation-only.
- Interim alternative: [#21](https://github.com/etbrem/diffmagic-gitflow/pull/21), OPEN, DRAFT, unmerged, mergeable when checked. Base `gh-pages`; head `17e9ef422858745a139bdb7da388ed287ea24ef0`. Do not merge, close or deploy.
- Production Pages: `https://etbrem.github.io/diffmagic-gitflow/`; PR #21 base SHA records `gh-pages` at `6f0be001e3c966eba7b13c5492b898370f4b6fed`.
- Parent workspace: `misc/conversations/engineering/diffmagic-gitflow/`.

## Verified current frontend behavior

The deployed `gh-pages` source was inspected, including `auth/index.html`, `auth/callback/index.html`, `auth/auth-config.js`, `viewer.js`, `viewer-github.mjs`, `viewer-run.mjs`, `viewer-artifact.mjs`, `viewer-install-apply.mjs`, `viewer-install-inventory.mjs`, `viewer-setup.mjs`, `viewer-revision.mjs` and `viewer-load-flow.mjs`.

- OAuth state/verifier are generated in browser `sessionStorage`; callback validates them client-side and exchanges code + verifier.
- Callback receives access and refresh token fields from Worker, uses access token to call `GET /user`, and initializes viewer. It does not persist the access token.
- Browser GitHub client attaches bearer token to GitHub API requests and follows redirects.
- The viewer performs repository discovery, workflow/run polling, artifact metadata/download, immutable-SHA Contents reads and source rendering.
- Deployed UI also has workflow dispatch and setup/install functions that create refs, blobs, trees, commits, Contents files and pull requests. Parent `GITHUB_PAGES.md`'s read-only description is stale relative to this source. Actual GitHub App registration permissions were not inspected.

See [API_CONTRACT.md](API_CONTRACT.md) for the complete method/path inventory.

## Verified deployed exchange Worker

Live Cloudflare inspection of `diffmagic-exchange-poc` found:

- `workers.dev` host `diffmagic-exchange-poc.etbrem3.workers.dev`; deployed via Wrangler.
- Module Worker, compatibility date `2025-01-01`, no custom routes, no assets, no DO bindings.
- Bindings: fixed allowed-origin and redirect-URI text settings plus client-ID/client-secret secret bindings. Secret values were not retrieved.
- Source allows POST/OPTIONS on `/` and `/exchange`; exact Origin equality check; JSON body limited to `code` and `code_verifier`; 2,048-character limit; fixed GitHub token endpoint/client/callback.
- CORS permits POST/OPTIONS and Content-Type for `https://etbrem.github.io`; responses are `Cache-Control: no-store`.
- Successful response includes access token, expiry and refresh-token fields. It is not a BFF and does not validate/consume state server-side, keep sessions, refresh tokens or proxy APIs.
- Cloudflare Access app for the Worker host has a bypass-everyone policy; no Access human login is required.
- No application logging in the source; Logpush false, no tail consumers and observability settings unset in the inspected Worker metadata.
- Worker has no custom domain. Connected Cloudflare account has zero active zones and zero Worker custom domains. The existing `etbrem3` workers.dev subdomain is available; user selected this namespace for the new same-origin viewer/BFF hostname, following the existing `vps1.etbrem3.workers.dev` and `omb.etbrem3.workers.dev` pattern. This does not require a custom domain or zone.

No secrets, secret values, account identifiers or Access policy identifiers are included here.

## PR #21 interim assessment

PR #21 stores access token + expiry in tab-scoped `sessionStorage`, validates with `GET /user` on startup, clears invalid/expired tokens and retains the session on transient network errors. It does not store refresh tokens. The patch reports eight local session checks and syntax checks passing; live OAuth/reload and visual testing remain outstanding.

It fixes reload in the same tab but leaves the GitHub bearer token readable by same-origin JavaScript/XSS. It is not a browser-restart persistence solution. Do not merge, close or deploy.

## Architecture findings

- Leading recommendation remains a same-origin Cloudflare BFF with opaque HttpOnly session cookie, server-held tokens, AES-GCM envelopes and DO coordination.
- DPoP-like proof is not justified for the first version; baseline cookie/CSRF/Origin/session controls plus durable callback consume and mutation idempotency are proportionate.
- Refresh rotation has an unavoidable provider/storage crash window. If GitHub may have consumed the old refresh token and the new pair was not durably committed, mark session reauth_required; never retry old token.
- Artifact ZIP requires BFF-side manual 302 validation, fetch without GitHub Authorization and bounded streaming; do not expose signed URL.
- API contract includes writes currently present in viewer. User confirmed these features must remain in the initial BFF; future work may make them optional and reduce requested permissions, but that is outside the initial migration.
- Hosting direction selected: a dedicated Worker hostname under `etbrem3.workers.dev` will be the browser origin. The Worker will handle `/auth/*` and `/api/*`, and reverse-proxy static requests to the GitHub Pages origin. GitHub pushes remain the static publishing mechanism. The exact Worker hostname/name and Pages path rewrite still need implementation-time verification.

## Next actions

1. Confirm exact idle and absolute session lifetimes; current direction is persistent login across browser restarts, using server-held refresh tokens and a persistent HttpOnly cookie.
2. Confirm normal logout semantics (local BFF session only is recommended; GitHub App disconnect should be a separate explicit action).
3. Confirm whether a separate staging GitHub App is acceptable if the existing callback configuration cannot safely support staging.
4. At implementation time, choose/check a non-conflicting Worker script hostname under `etbrem3.workers.dev` and verify the Pages-origin path/asset rewriting strategy.
5. Only after explicit implementation approval, create an isolated staging Worker/DO and test GitHub callback configuration; do not overwrite the current exchange Worker.
6. Execute [SECURITY_TESTS.md](SECURITY_TESTS.md) before any production cutover.

## Not authorized

No code, Worker/DO, DNS, custom domain, route, Cloudflare Access, GitHub App registration or deployment changes. No PR #21/#22 merge/close. No production changes without explicit approval.
