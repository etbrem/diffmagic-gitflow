import {
  APP_ID,
  APP_SLUG,
  INSTALL_NEW_URL,
  checkSetup,
  explainInstallError,
  settingsLinks,
  INSTALLATIONS_URL,
  findAppInstallation,
  isGithubHttpsUrl,
  missingPermissions
} from './viewer-setup.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const ALL_GOOD_PERMISSIONS = { actions: 'write', contents: 'write', pull_requests: 'write', workflows: 'write', metadata: 'read' };
const APP_INSTALLATION = {
  id: 4242,
  app_id: APP_ID,
  app_slug: APP_SLUG,
  html_url: 'https://github.com/settings/installations/4242',
  repository_selection: 'selected',
  permissions: ALL_GOOD_PERMISSIONS
};

// --- missingPermissions ---
const partial = missingPermissions({ actions: 'write', contents: 'read', pull_requests: 'read', workflows: 'none', metadata: 'read' });
check(
  JSON.stringify(partial.map(item => item.name)) === JSON.stringify(['contents', 'pull_requests', 'workflows']),
  'missing-permissions-partial',
  'detects lower granted levels per permission'
);
check(
  partial.every(item => item.required === 'write') && partial.find(item => item.name === 'workflows').granted === 'none',
  'missing-permissions-shape',
  'entries carry name, required and granted'
);

const allMissing = missingPermissions({});
check(allMissing.length === 5 && allMissing.every(item => item.granted === 'none'), 'missing-permissions-empty', 'no grants means everything missing');
check(missingPermissions(undefined).length === 5, 'missing-permissions-undefined', 'undefined grants means everything missing');
const admin = missingPermissions({ actions: 'admin', contents: 'admin', pull_requests: 'admin', workflows: 'admin', metadata: 'admin' });
check(admin.length === 0, 'missing-permissions-admin', 'admin satisfies write requirements');
check(missingPermissions(ALL_GOOD_PERMISSIONS).length === 0, 'missing-permissions-none', 'exact required levels pass');

// --- findAppInstallation ---
check(findAppInstallation([{ app_id: 999 }, { app_id: APP_ID }])?.app_id === APP_ID, 'find-installation-app-id', 'matches by app_id');
check(findAppInstallation([{ app_slug: APP_SLUG }])?.app_slug === APP_SLUG, 'find-installation-app-slug', 'matches by app_slug');
check(findAppInstallation([{ app_id: 1, app_slug: 'other-app' }]) === null, 'find-installation-other', 'other apps do not match');
check(findAppInstallation([]) === null && findAppInstallation(undefined) === null, 'find-installation-empty', 'missing listing returns null');

// --- checkSetup: no installation ---
{
  const client = { apiJson: async () => ({ installations: [{ id: 1, app_id: 999, app_slug: 'other-app' }] }) };
  const result = await checkSetup(client, 'etbrem/tmptest');
  check(result.ok === false && result.step === 'install' && result.installUrl === INSTALL_NEW_URL, 'setup-no-install', 'absent installation reports the install step with the install URL');
  check(result.problems.length === 1 && result.problems[0].code === 'install' && result.problems[0].url === INSTALL_NEW_URL, 'setup-no-install-problem', 'install problem links to the new-install page');
  check(typeof result.tokenHint === 'string' && result.tokenHint.startsWith('After accepting changes'), 'setup-no-install-hint', 'token refresh hint is included');
}

// --- checkSetup: missing permissions (pull_requests read) ---
{
  const client = {
    apiJson: async path => {
      if (path === '/user/installations?per_page=100') {
        return { installations: [{ ...APP_INSTALLATION, permissions: { ...ALL_GOOD_PERMISSIONS, pull_requests: 'read' } }] };
      }
      throw new Error(`Unexpected path: ${path}`);
    }
  };
  const result = await checkSetup(client, null);
  const problem = result.problems.find(item => item.code === 'permissions');
  check(result.ok === false && result.problems.length === 1 && problem, 'setup-permissions-problem', 'lower permission level yields one permissions problem');
  check(problem.message === 'Review and accept the permission update', 'setup-permissions-message', 'permissions problem uses the review message');
  check(problem.url === APP_INSTALLATION.html_url, 'setup-permissions-url', 'permissions problem links to the installation page');
  check(result.installation.id === 4242 && result.installation.repository_selection === 'selected', 'setup-installation-echo', 'result echoes installation id and repository selection');
}

// --- checkSetup: repository not selected ---
{
  const client = {
    apiJson: async path => {
      if (path === '/user/installations?per_page=100') return { installations: [APP_INSTALLATION] };
      if (path.startsWith('/user/installations/4242/repositories')) return { repositories: [{ full_name: 'other/repo' }] };
      throw new Error(`Unexpected path: ${path}`);
    }
  };
  const result = await checkSetup(client, 'etbrem/tmptest');
  const problem = result.problems.find(item => item.code === 'repository');
  check(result.ok === false && result.problems.length === 1 && problem, 'setup-repo-missing', 'unselected repository yields one repository problem');
  check(problem.message === 'Add etbrem/tmptest under Repository access', 'setup-repo-message', 'repository problem names the repository');
  check(problem.url === APP_INSTALLATION.html_url, 'setup-repo-url', 'repository problem links to the installation page');
}

// --- checkSetup: all good (case-insensitive match) ---
{
  const client = {
    apiJson: async path => {
      if (path === '/user/installations?per_page=100') return { installations: [APP_INSTALLATION] };
      if (path.startsWith('/user/installations/4242/repositories')) return { repositories: [{ full_name: 'ETBREM/TMPTEST' }] };
      throw new Error(`Unexpected path: ${path}`);
    }
  };
  const result = await checkSetup(client, 'etbrem/tmptest');
  check(result.ok === true && result.problems.length === 0, 'setup-all-good', 'matching repository and permissions pass the check');
  check(typeof result.tokenHint === 'string' && result.tokenHint.length > 0, 'setup-all-good-hint', 'token hint is still provided on success');
}

// --- checkSetup: pagination ---
{
  const paths = [];
  const client = {
    apiJson: async path => {
      paths.push(path);
      if (path === '/user/installations?per_page=100') return { installations: [APP_INSTALLATION] };
      if (path.includes('page=2')) return { repositories: [{ full_name: 'etbrem/tmptest' }] };
      return { repositories: Array.from({ length: 100 }, (_, index) => ({ full_name: `own/repo-${index}` })) };
    }
  };
  const result = await checkSetup(client, 'etbrem/tmptest');
  const repoCalls = paths.filter(path => path.includes('/repositories')).length;
  check(result.ok === true && repoCalls === 2, 'setup-pagination-found', 'listing follows pages until the repository is found');
  check(paths[1].includes('page=1'), 'setup-pagination-first-page', 'repository listing starts at page 1');
}
{
  const paths = [];
  const client = {
    apiJson: async path => {
      paths.push(path);
      if (path === '/user/installations?per_page=100') return { installations: [APP_INSTALLATION] };
      if (path.includes('page=2')) return { repositories: [{ full_name: 'own/last' }] };
      return { repositories: Array.from({ length: 100 }, (_, index) => ({ full_name: `own/repo-${index}` })) };
    }
  };
  const result = await checkSetup(client, 'etbrem/tmptest');
  const repoCalls = paths.filter(path => path.includes('/repositories')).length;
  check(result.ok === false && repoCalls === 2, 'setup-pagination-stops', 'listing stops after a short page');
}
{
  const paths = [];
  const client = {
    apiJson: async path => {
      paths.push(path);
      if (path === '/user/installations?per_page=100') return { installations: [APP_INSTALLATION] };
      return { repositories: Array.from({ length: 100 }, (_, index) => ({ full_name: `own/repo-${index}` })) };
    }
  };
  const result = await checkSetup(client, 'etbrem/tmptest');
  const repoCalls = paths.filter(path => path.includes('/repositories')).length;
  check(repoCalls === 10 && result.ok === false, 'setup-pagination-cap', 'listing caps at 10 pages');
}

// --- checkSetup: API failure rethrown with message intact ---
{
  const client = {
    apiJson: async () => {
      throw new Error('GitHub denied access. Confirm the App is installed on this repository and your account can use it.');
    }
  };
  let rethrown = '';
  try {
    await checkSetup(client, 'etbrem/tmptest');
  } catch (error) {
    rethrown = error.message;
  }
  check(rethrown === 'GitHub denied access. Confirm the App is installed on this repository and your account can use it.', 'setup-api-error-rethrown', 'API failures rethrow with the message intact');
}

// --- explainInstallError ---
check(
  explainInstallError({ httpStatus: 403, message: 'Resource not accessible by integration' }) ===
    'GitHub returned 403: Resource not accessible by integration. The Diffmagic viewer App is missing a permission or is not installed on this repository. Open the Setup tab to accept the app\'s permission update and add the repository under Repository access.',
  'explain-error-403',
  '403 "Resource not accessible by integration" maps to permission/repository guidance'
);
check(explainInstallError({ httpStatus: 404, message: 'Not Found' }).startsWith('GitHub returned 404:'), 'explain-error-404', '404 errors include the status');
check(explainInstallError({ httpStatus: 422, message: 'Validation Failed' }).startsWith('GitHub returned 422:'), 'explain-error-422', '422 errors include the status');
check(
  explainInstallError({ httpStatus: 500, message: 'Server Error' }) === 'Server Error Open the Setup tab to check app setup.',
  'explain-error-other-status',
  'other statuses append the Setup tab hint'
);
check(explainInstallError(new Error('boom')) === 'boom', 'explain-error-no-status', 'errors without httpStatus keep the message unchanged');

check(
  /missing a permission or is not installed/.test(explainInstallError(new Error('Resource not accessible by integration'))),
  'explain-error-integration-no-status',
  'the integration message is recognised even without an httpStatus'
);
check(explainInstallError({ httpStatus: 403, message: 'Forbidden' }).startsWith('GitHub returned 403: Forbidden.'), 'explain-error-403-other', 'other 403 messages keep the generic Setup hint');

// --- settings link fallbacks ---
{
  const noUrl = settingsLinks({ id: 1 });
  check(noUrl[0].url === INSTALL_NEW_URL && noUrl[1].url === INSTALLATIONS_URL, 'links-fallback', 'missing html_url falls back to app install page and installations list');
  const withUrl = settingsLinks({ id: 1, html_url: 'https://github.com/organizations/acme/settings/installations/9' });
  check(withUrl[0].url === 'https://github.com/organizations/acme/settings/installations/9' && withUrl[1].url === INSTALLATIONS_URL, 'links-api-url', 'installation html_url from the API is preferred');
  const badUrl = settingsLinks({ id: 1, html_url: 'http://evil.example/x' });
  check(badUrl[0].url === INSTALL_NEW_URL, 'links-bad-url', 'non-GitHub html_url is ignored');
  const client = {
    async apiJson(path) {
      if (path.startsWith('/user/installations?')) return { installations: [{ id: 7, app_id: 6125402, permissions: { actions: 'write', contents: 'read', pull_requests: 'write', workflows: 'write', metadata: 'read' } }] };
      return { repositories: [] };
    }
  };
  const result = await checkSetup(client, 'etbrem/tmptest2');
  const perm = result.problems.find(p => p.code === 'permissions');
  check(perm && perm.url === INSTALL_NEW_URL && perm.links.length === 2 && perm.missing[0].name === 'contents', 'setup-no-html-url', 'permissions problem uses fallback links and names the missing permission');
  check(result.problems.some(p => p.code === 'repository'), 'setup-no-html-url-repo', 'repository problem still reported');
}

// --- isGithubHttpsUrl ---
check(isGithubHttpsUrl('https://github.com/settings/installations/4242') === true, 'github-url-valid', 'github.com https URLs are accepted');
check(isGithubHttpsUrl(INSTALL_NEW_URL) === true, 'github-url-install-new', 'the install URL is a valid GitHub https URL');
check(!isGithubHttpsUrl('http://github.com/apps/x') && !isGithubHttpsUrl('https://evil.example/github.com/x'), 'github-url-invalid', 'non-https or non-GitHub URLs are rejected');

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;
