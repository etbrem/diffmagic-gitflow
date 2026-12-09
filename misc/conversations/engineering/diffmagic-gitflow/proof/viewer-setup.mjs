export const APP_ID = 6125402;
export const APP_SLUG = 'diffmagic-viewer-poc';
export const INSTALL_NEW_URL = 'https://github.com/apps/diffmagic-viewer-poc/installations/new';
export const INSTALLATIONS_URL = 'https://github.com/settings/installations';

export const REQUIRED_PERMISSIONS = {
  actions: 'write',
  contents: 'write',
  pull_requests: 'write',
  workflows: 'write',
  metadata: 'read'
};

const PERMISSION_LEVELS = { none: 0, read: 1, write: 2, admin: 3 };
const INSTALLATION_REPO_PAGES_MAX = 10;

const TOKEN_HINT =
  'After accepting changes on GitHub, click Re-check. If it still shows missing, sign out and back in so your token refreshes.';

function permissionLevel(value) {
  return PERMISSION_LEVELS[String(value ?? 'none').toLowerCase()] ?? 0;
}

export function missingPermissions(granted) {
  const missing = [];
  for (const [name, required] of Object.entries(REQUIRED_PERMISSIONS)) {
    const grantedValue = granted?.[name] ?? 'none';
    if (permissionLevel(grantedValue) < permissionLevel(required)) {
      missing.push({ name, required, granted: grantedValue });
    }
  }
  return missing;
}

export function findAppInstallation(installations) {
  for (const installation of installations || []) {
    if (installation.app_id === APP_ID || installation.app_slug === APP_SLUG) return installation;
  }
  return null;
}

export function isGithubHttpsUrl(value) {
  return /^https:\/\/github\.com\//.test(String(value || ''));
}

/**
 * Links for fixing app permissions or repository access. Prefer the installation's own
 * html_url from the API; when it is absent, fall back to the app's install page (GitHub
 * redirects to the configure page when already installed) and the account's installations list.
 */
export function settingsLinks(installation) {
  if (isGithubHttpsUrl(installation?.html_url)) {
    return [
      { url: installation.html_url, text: 'Open the app installation settings' },
      { url: INSTALLATIONS_URL, text: 'All your installed GitHub Apps' }
    ];
  }
  return [
    { url: INSTALL_NEW_URL, text: 'Open the app page (opens configure if already installed)' },
    { url: INSTALLATIONS_URL, text: 'All your installed GitHub Apps' }
  ];
}

export async function checkSetup(client, repoFullName) {
  const listing = await client.apiJson('/user/installations?per_page=100');
  const installation = findAppInstallation(listing.installations || []);
  if (!installation) {
    return {
      ok: false,
      step: 'install',
      installUrl: INSTALL_NEW_URL,
      problems: [{
        code: 'install',
        message: 'The Diffmagic viewer GitHub App is not installed on your account.',
        url: INSTALL_NEW_URL,
        linkText: 'Install the Diffmagic viewer App',
        links: [{ url: INSTALL_NEW_URL, text: 'Install the Diffmagic viewer App' }]
      }],
      tokenHint: TOKEN_HINT
    };
  }

  const problems = [];
  if (missingPermissions(installation.permissions).length) {
    problems.push({
      code: 'permissions',
      message: 'Review and accept the permission update',
      url: settingsLinks(installation)[0].url,
      linkText: 'Review app permissions',
      missing: missingPermissions(installation.permissions),
      links: settingsLinks(installation)
    });
  }

  if (repoFullName && !(await installationHasRepository(client, installation, repoFullName))) {
    problems.push({
      code: 'repository',
      message: `Add ${repoFullName} under Repository access`,
      url: settingsLinks(installation)[0].url,
      linkText: 'Open app settings',
      links: settingsLinks(installation)
    });
  }

  return {
    ok: problems.length === 0,
    installation: {
      id: installation.id,
      html_url: installation.html_url,
      repository_selection: installation.repository_selection
    },
    problems,
    tokenHint: TOKEN_HINT
  };
}

async function installationHasRepository(client, installation, repoFullName) {
  const target = String(repoFullName).toLowerCase();
  for (let page = 1; page <= INSTALLATION_REPO_PAGES_MAX; page += 1) {
    const payload = await client.apiJson(`/user/installations/${installation.id}/repositories?per_page=100&page=${page}`);
    const repositories = payload.repositories || [];
    if (repositories.some(repo => String(repo.full_name || '').toLowerCase() === target)) return true;
    if (repositories.length < 100) return false;
  }
  return false;
}

const NOT_ACCESSIBLE_RE = /not accessible by integration/i;

export function explainInstallError(error) {
  const message = String(error?.message || '');
  const status = error?.httpStatus;
  if (NOT_ACCESSIBLE_RE.test(message)) {
    return `GitHub${status ? ` returned ${status}` : ' refused the request'}: ${message}. The Diffmagic viewer App is missing a permission or is not installed on this repository. Open the Setup tab to accept the app's permission update and add the repository under Repository access.`;
  }
  if (!status) return message;
  if ([403, 404, 422].includes(status)) {
    return `GitHub returned ${status}: ${message}. Open the Setup tab to check app permissions and repository access.`;
  }
  return `${message} Open the Setup tab to check app setup.`;
}
