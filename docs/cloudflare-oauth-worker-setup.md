# Cloudflare OAuth exchange setup

Diffmagic is hosted as a static GitHub Pages application. The browser starts the GitHub App authorization-code flow with PKCE, but the GitHub App client secret must not be placed in browser code. This Worker performs the server-to-server authorization-code exchange and returns the resulting user access token to the browser.

The Worker is deliberately narrow: it accepts only a POST from the configured Pages origin, exchanges the supplied one-time authorization code and PKCE verifier, and does not store or log tokens.

## 1. Create or configure a GitHub App

In GitHub **Settings → Developer settings → GitHub Apps**, create a GitHub App for the viewer or open its existing settings.

Configure:

- **Callback URL:** the deployed app's callback page, in the form `https://<owner>.github.io/<repository>/auth/callback`.
- **User authorization:** enable the user authorization / OAuth flow for the app.
- **Permissions:** grant only the read access the viewer needs. The current viewer uses Actions, Contents, and repository metadata; do not grant write permissions.
- **Client ID:** copy this value for the public browser configuration and Worker configuration.
- **Client secret:** generate a secret and store it only as a Cloudflare Worker secret.

The callback URL must exactly match the `REDIRECT_URI` configured by the static app. For a custom domain or a user/organization Pages site, use that site's actual callback URL instead.

## 2. Create the Worker

Install and authenticate Wrangler using the official Cloudflare instructions. From the repository root:

```sh
cd cloudflare
cp wrangler.toml.example wrangler.toml
```

Edit `wrangler.toml`:

- Set `GITHUB_CLIENT_ID` to the GitHub App's Client ID.
- Set `ALLOWED_ORIGIN` to the exact origin of the deployed Pages site, including scheme and host but no path. For a project site, this is normally `https://<owner>.github.io`.

Do not commit the populated `wrangler.toml`. The repository's ignore rules should exclude it; if they do not, keep the local file out of commits and add it to `.gitignore`.

Set the client secret as an encrypted Worker secret (never as a `[vars]` value):

```sh
npx wrangler secret put GITHUB_CLIENT_SECRET
```

Paste the GitHub App client secret when prompted. Deploy:

```sh
npx wrangler deploy
```

Wrangler prints the deployed Worker URL. The app expects the exchange endpoint at that URL with `/exchange`. If you bind a custom route or domain, use its corresponding endpoint instead.

## 3. Configure the static app

Edit `auth/auth-config.js` in the Pages deployment branch:

```js
export const CLIENT_ID = "REPLACE_WITH_GITHUB_APP_CLIENT_ID";
export const REDIRECT_URI = "https://<owner>.github.io/<repository>/auth/callback";
export const EXCHANGE_URL = "https://<worker-subdomain>.<account-subdomain>.workers.dev/exchange";
export const AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
```

These are public browser settings. The Client ID, redirect URI, and Worker URL are not secrets. **Never put the GitHub App client secret in this file or any other static asset.**

Publish the updated Pages branch. The callback URL in the GitHub App settings, `REDIRECT_URI`, and deployed callback page must agree.

## 4. Verify the deployment

1. Open the deployed sign-in page and start GitHub sign-in.
2. Confirm GitHub redirects to the configured callback page.
3. Confirm the callback reaches the Worker and the viewer loads the authenticated account.
4. In browser developer tools, verify that the exchange request is sent to the Worker and that its response is not cached.
5. Confirm a request from an unrelated origin is rejected and that GET requests are not accepted.

The Worker intentionally returns generic exchange errors rather than forwarding GitHub's raw response. Do not add request-body, authorization-code, client-secret, or access-token logging.

## Security and operational notes

- The Worker is a small credential boundary, not an artifact proxy. GitHub Actions artifact ZIP downloads still occur in the browser and remain subject to browser CORS and redirected-storage behavior.
- CORS origin checking is a browser-origin restriction, not user authentication. Keep the GitHub App permissions read-only and narrow.
- Rotate the GitHub App client secret in GitHub and update the Cloudflare Worker secret if it is exposed.
- The browser receives the user access token because it calls GitHub APIs directly. The current callback flow keeps it in page memory; do not add local-storage or persistent token storage without a separate security review.
- Do not commit populated configuration files, secrets, personal access tokens, or account-specific identifiers.
