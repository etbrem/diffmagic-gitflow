# GitHub Pages viewer architecture

**Status:** Preferred hosting direction for the static viewer; browser authorization and private-artifact retrieval remain proof gates. No Pages site or authentication service has been deployed.

## Decision direction

Use GitHub Pages as the first hosting candidate for the Diffmagic viewer. The viewer is a static application (HTML, CSS, JavaScript and static assets); it does not need a server merely to render a report.

This can remove the need for an externally hosted frontend and any report-serving backend. It does **not** remove GitHub authentication or turn Pages into an authorization mechanism.

## What Pages provides—and what it does not

Pages provides static hosting for the viewer application. It does not:
- Authenticate a viewer to a private source repository.
- Grant the browser access to Actions artifacts.
- Proxy or authorize GitHub REST API calls.
- Make a private artifact public or extend its retention.
- Provide a secret place to store a GitHub App client secret or private key.

GitHub Pages sites are publicly accessible on the internet, including sites whose source repository is private when the account plan supports private Pages. Treat every deployed site asset as public. Never deploy repository source, report JSON, input diffs, logs, tokens, or per-repository metadata as part of the Pages bundle.

For the first release, a public Pages site containing only the generic viewer application is acceptable and likely simplest. A separate public viewer repository may be used if the Gitflow repository remains private. Private Pages availability/visibility is plan-dependent and must not be mistaken for per-user authorization of the application itself.

References:
- [GitHub Pages overview and availability](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [Creating a Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
- [Publishing source configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Browser-side data flow

Proposed flow:

1. User opens a generic Pages URL containing only non-secret identifiers (repository owner/name or numeric ID, PR number, base/head SHA, workflow run ID/attempt). Do not put tokens, signed artifact URLs, source text or report data in the URL.
2. The static application starts GitHub user authorization.
3. The application obtains a user access token with only the GitHub App permissions needed for repository contents and Actions artifact reads.
4. Browser calls GitHub REST APIs directly:
   - Verify repository/PR/run identity.
   - Find the exact artifact associated with the exact run.
   - Download the artifact ZIP.
   - Fetch immutable source files at the exact base/head SHAs.
5. Browser validates the report schema, report identity, bounds and checksums before rendering.
6. Browser renders the report locally. Source/report bytes are not sent to Pages hosting or another application server.

The authenticated user token must represent the person opening the viewer. A repository installation token alone is not sufficient as the product's user-level access check.

GitHub documents artifact metadata/download endpoints and fine-grained GitHub App user tokens with Actions: read. See [REST API: Actions artifacts](https://docs.github.com/en/rest/actions/artifacts).

## Authentication and the remaining backend question

The preferred identity mechanism remains one GitHub App, consistent with the existing viewer exploration.

### Web authorization flow

GitHub App web authorization supports state and PKCE S256. However, exchanging the callback authorization code for a user access token requires the App client secret. A static Pages application cannot keep that secret confidential.

Therefore, if we use the normal web authorization flow, the likely minimum non-static component is an auth-only callback (for example, a small Worker):
- Receives the short-lived authorization code and state.
- Validates the flow and exchanges the code using the App client secret and PKCE verifier.
- Returns the resulting user token through a carefully designed secure handoff, or establishes a short-lived session.
- Never receives or proxies source/report payloads.
- Does not store report data or act as a general GitHub API proxy.

The callback URL necessarily carries GitHub's one-time authorization code as part of the protocol. Treat that as a narrow exception: do not log it, do not put access/refresh tokens in URLs, and do not allow third-party analytics/scripts to capture callback query strings.

### Device flow alternative

GitHub App Device Flow can exchange a device code using the client ID and device code without the web callback/client-secret exchange. However, GitHub recommends Device Flow for constrained/headless clients and cautions against enabling it for ordinary websites because of phishing/impersonation risks.

It is therefore not the default recommendation for a browser-based Pages viewer. It remains an option to evaluate only if eliminating the auth callback is more important than the UX/security trade-offs.

References:
- [GitHub App user access tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app)
- [GitHub App security best practices](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/best-practices-for-creating-a-github-app)

## Private artifact retrieval: hard browser proof

GitHub's REST API allows a repository reader to retrieve artifact metadata and download an artifact. Fine-grained GitHub App user tokens need Actions: read. The download endpoint redirects to a short-lived download URL.

This API permission does not prove that a browser app hosted on a Pages origin can complete the operation directly. Before committing to a no-backend design, test:
- CORS for artifact metadata and download API calls from the Pages origin.
- Browser behavior across the API's redirect to the temporary artifact URL.
- Whether Authorization headers are correctly scoped and not forwarded to the storage host.
- ZIP download and in-browser extraction.
- Private repository access by two different authorized users.
- Correct denial for an unauthorized user.
- Artifact expiration/deletion and repository permission revocation.
- Direct retrieval of source files from immutable base/head SHAs.

Do not introduce a proxy just to avoid running this proof. If the browser can retrieve and parse artifacts directly, Pages plus direct GitHub API access is the cleanest design. If it cannot, document the precise blocker and evaluate the smallest possible alternative.

## Browser token handling

- Never embed the App client secret or private key in the Pages bundle.
- Do not persist long-lived refresh tokens in localStorage.
- Prefer in-memory access-token handling; if session persistence is required, explicitly threat-model XSS, browser storage, logout and token revocation.
- Do not send tokens to telemetry, analytics, error reporting, or URL query parameters.
- Clear in-memory credentials on logout and provide a clear authorization failure state.
- Do not assume the Pages origin is a trusted secret-bearing environment.

## Static site deployment

GitHub Pages can publish static files from a branch/folder or via a GitHub Actions Pages deployment workflow. The site build must be deterministic and contain only generic frontend assets. A custom domain is optional and not needed for the first proof.

If the viewer is built in a separate public repository, pin its dependencies and avoid injecting secrets into the frontend build. Build-time environment variables are public once embedded in static assets.

## Report URL contract

The URL may contain non-secret lookup identifiers, for example:
- Repository owner/name or numeric repository ID.
- Pull request number.
- Base SHA and head SHA.
- Workflow run ID and run attempt.

Prefer an opaque but non-secret report locator only if it can be derived without maintaining a report database. The viewer must still verify the retrieved artifact's manifest against every identifier. Never treat the URL itself as authorization.

## Decision gates

1. **Pages hosting:** accepted as the preferred static frontend host.
2. **No external frontend hosting:** target; no reason to host the UI elsewhere unless Pages proves unsuitable.
3. **No report/data backend:** target; browser talks directly to GitHub.
4. **Authentication callback:** unresolved. Likely required for the standard GitHub App web flow because client secret must remain server-side.
5. **Direct private artifact download from browser:** unresolved and mandatory proof.
6. **Pages deployment visibility:** public assets only. Never publish private report/source data through Pages.
7. **CORS/redirect/ZIP behavior:** unverified; do not claim direct browser retrieval works until tested.

## Non-goals

- A backend that stores, indexes or serves reports.
- A source-code proxy.
- A public artifact mirror.
- Storing report JSON in the Pages repository.
- Exposing source or report data in URL parameters.
- Using Device Flow by default solely to avoid the callback.
