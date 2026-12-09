import { CENTRAL_SLUG, CENTRAL_WORKFLOW_SHA, REUSABLE_WORKFLOW_PATH } from './viewer-config.mjs';
import {
  TARGET_WORKFLOW_PATH,
  buildMatureInstallPlan,
  classifyWorkflowIntegration,
  classifyInstallation,
  consumerWorkflowTemplate,
  discoverIntegrations
} from './viewer-install.mjs';
import {
  analyzeRepositoryInstall,
  listRepositoryWorkflowFiles,
  loadWorkflowContents
} from './viewer-install-inventory.mjs';
import { executeRepositoryInstall } from './viewer-install-apply.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const template = consumerWorkflowTemplate();
const centralUses = `uses: ${CENTRAL_SLUG}/${REUSABLE_WORKFLOW_PATH}@${CENTRAL_WORKFLOW_SHA}`;

const customConfirmed = `name: Company Diffmagic\non: workflow_dispatch\njobs:\n  call:\n    ${centralUses}\n`;
const customPinnedOther = `name: Alt Pin\njobs:\n  call:\n    uses: ${CENTRAL_SLUG}/${REUSABLE_WORKFLOW_PATH}@aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\n`;
const similarNameOnly = 'name: diffmagic-helper\non: push\njobs:\n  noop:\n    runs-on: ubuntu-latest\n';
const ciOnly = 'name: CI\non: push\njobs:\n  test:\n    runs-on: ubuntu-latest\n';

check(classifyWorkflowIntegration('.github/workflows/company-diffmagic.yml', customConfirmed).status === 'confirmed', 'confirmed-custom-path', 'custom workflow with pinned central uses');
check(classifyWorkflowIntegration('.github/workflows/alt-pin.yml', customPinnedOther).status === 'review-required', 'review-required-pin', 'non-pinned central ref is review-required');
check(classifyWorkflowIntegration('.github/workflows/diffmagic-helper.yml', similarNameOnly).status === 'uncertain', 'uncertain-similar-name', 'similar name without central uses');
check(classifyWorkflowIntegration('.github/workflows/ci.yml', ciOnly).status === 'none', 'unrelated-unchanged', 'unrelated workflow not flagged');

const matureContents = {
  '.github/workflows/ci.yml': ciOnly,
  '.github/workflows/nested/runner.yml': 'name: Nested\non: push\njobs:\n  x:\n    runs-on: ubuntu-latest\n'
};
const missingPlan = buildMatureInstallPlan({
  rows: classifyInstallation({}),
  integrations: discoverIntegrations(matureContents)
});
check(missingPlan.action === 'install', 'mature-missing-target', 'initialized mature repo can install missing target');

const integratedPlan = buildMatureInstallPlan({
  rows: classifyInstallation({ [TARGET_WORKFLOW_PATH]: template }),
  integrations: discoverIntegrations({
    ...matureContents,
    '.github/workflows/company-diffmagic.yml': customConfirmed,
    [TARGET_WORKFLOW_PATH]: template
  })
});
check(integratedPlan.reason === 'already-integrated' && integratedPlan.action !== 'install', 'custom-confirmed-blocks-duplicate', integratedPlan.message || integratedPlan.reason);

const duplicateCustomOnly = buildMatureInstallPlan({
  rows: classifyInstallation({}),
  integrations: discoverIntegrations({
    '.github/workflows/company-diffmagic.yml': customConfirmed
  })
});
check(!duplicateCustomOnly.allowed, 'custom-only-blocks-install', duplicateCustomOnly.message || 'blocked');

const conflictPlan = buildMatureInstallPlan({
  rows: classifyInstallation({ [TARGET_WORKFLOW_PATH]: 'not: template\n' }),
  integrations: []
});
check(!conflictPlan.allowed && conflictPlan.reason === 'conflict', 'exact-conflict-blocks', 'target conflict blocks install');

const inventoryClient = {
  calls: [],
  files: {
    '.github/workflows/ci.yml': ciOnly,
    '.github/workflows/company-diffmagic.yml': customConfirmed,
    '.github/workflows/nested/runner.yml': 'name: Nested\non: push\njobs:\n  x:\n    runs-on: ubuntu-latest\n'
  },
  async apiJson(path) {
    this.calls.push(path);
    if (path.endsWith('/repos/acme/mature')) return { default_branch: 'main', full_name: 'acme/mature' };
    if (path.endsWith('/git/ref/heads/main')) return { object: { sha: 'c'.repeat(40) } };
    if (path.endsWith('/contents/.github/workflows')) {
      return [
        { type: 'file', path: '.github/workflows/ci.yml', name: 'ci.yml', sha: '1' },
        { type: 'file', path: '.github/workflows/company-diffmagic.yml', name: 'company-diffmagic.yml', sha: '4' },
        { type: 'dir', path: '.github/workflows/nested', name: 'nested', sha: '2' }
      ];
    }
    if (path.endsWith('/contents/.github/workflows/nested')) {
      return [{ type: 'file', path: '.github/workflows/nested/runner.yml', name: 'runner.yml', sha: '3' }];
    }
    if (path.includes('/contents/.github/workflows/')) {
      const tail = decodeURIComponent(path.split('/contents/')[1]);
      if (!(tail in this.files)) throw new Error('not found');
      return { encoding: 'base64', content: btoa(this.files[tail]) };
    }
    if (path.endsWith('/pulls?state=open&per_page=100')) return [];
    throw new Error(`unexpected ${path}`);
  }
};

const inventory = await listRepositoryWorkflowFiles(inventoryClient, 'acme/mature');
check(inventory.some(item => item.path === '.github/workflows/nested/runner.yml'), 'nested-workflow-listed', 'nested workflow path is inventoried');

const assessment = await analyzeRepositoryInstall(inventoryClient, 'acme/mature');
check(assessment.inventory.length === 3, 'inventory-count', `count=${assessment.inventory.length}`);
check(assessment.integrations.some(item => item.status === 'confirmed'), 'inventory-confirmed-integration', 'analysis surfaces confirmed integration');
check(!assessment.plan.allowed, 'analysis-blocks-existing-integration', assessment.plan.message || 'blocked');

function createMatureInstallClient({ refs = new Set() } = {}) {
  const client = { calls: [], refs: new Set(refs), lastPut: null, pullOpened: null };
  client.apiJson = async (path, init = {}) => {
    const method = init.method || 'GET';
    client.calls.push({ path, method, body: init.body });
    if (path.endsWith('/repos/acme/mature')) return { default_branch: 'main' };
    if (path.endsWith('/git/ref/heads/main')) return { object: { sha: 'c'.repeat(40) } };
    const refTail = decodeURIComponent(path.split('/git/ref/heads/')[1] || '');
    if (refTail && client.refs.has(refTail)) return { object: { sha: 'c'.repeat(40) } };
    if (refTail && path.includes('/git/ref/heads/')) throw new Error('not found');
    if (path.endsWith('/git/refs') && method === 'POST') {
      client.refs.add(JSON.parse(init.body).ref.replace('refs/heads/', ''));
      return {};
    }
    if (path.includes('/contents/.github/workflows/diffmagic.yml') && method === 'PUT') {
      client.lastPut = JSON.parse(init.body);
      return {};
    }
    throw new Error(`unexpected apiJson ${path}`);
  };
  client.api = async (path, init = {}) => {
    client.calls.push({ path, method: init.method || 'GET', body: init.body });
    if (path.endsWith('/git/refs') && init.method === 'POST') {
      const body = JSON.parse(init.body);
      client.refs.add(body.ref.replace('refs/heads/', ''));
      return { ok: true, status: 201, json: async () => ({}) };
    }
    if (path.endsWith('/pulls') && init.method === 'POST') {
      client.pullOpened = JSON.parse(init.body);
      return { ok: true, status: 201, json: async () => ({ number: 9, html_url: 'https://github.com/acme/mature/pull/9' }) };
    }
    throw new Error(`unexpected api ${path}`);
  };
  return client;
}

const installClient = createMatureInstallClient();

const matureInstallAssessment = {
  defaultBranch: 'main',
  initialized: true,
  existingPull: null,
  plan: missingPlan,
  rows: classifyInstallation({})
};
await executeRepositoryInstall(installClient, 'acme/mature', matureInstallAssessment);
check(installClient.lastPut?.branch?.startsWith('diffmagic/install-'), 'mature-install-branch-only', 'writes only on install branch');
check(!installClient.calls.some(call => call.method === 'PUT' && call.body?.includes('"branch":"main"')), 'mature-no-default-write', 'no default-branch Contents write');

const reuseAssessment = {
  defaultBranch: 'main',
  initialized: true,
  existingPull: { number: 3, html_url: 'https://github.com/acme/mature/pull/3', head: { ref: 'diffmagic/install-20261209' } },
  plan: missingPlan,
  rows: classifyInstallation({})
};
const installClientReuse = createMatureInstallClient({ refs: new Set(['diffmagic/install-20261209']) });
const reused = await executeRepositoryInstall(installClientReuse, 'acme/mature', reuseAssessment);
check(reused.reused === true, 'reuse-open-pr', 'reuses open install PR/branch');
check(!installClientReuse.pullOpened, 'reuse-no-second-pr', 'does not open duplicate PR');

try {
  await executeRepositoryInstall(installClient, 'acme/mature', {
    defaultBranch: 'main',
    initialized: true,
    existingPull: null,
    plan: {
      allowed: false,
      reason: 'already-integrated',
      message: 'An existing Diffmagic integration was detected at .github/workflows/company-diffmagic.yml.',
      files: [],
      conflicts: []
    },
    rows: classifyInstallation({})
  });
  check(false, 'execute-integrated-blocked', 'should reject existing integration install');
} catch (error) {
  check(/existing Diffmagic integration/i.test(error.message), 'execute-integrated-blocked', error.message);
}

const deniedClient = createMatureInstallClient();
const deniedAssessment = {
  defaultBranch: 'main',
  initialized: true,
  existingPull: null,
  plan: missingPlan,
  rows: classifyInstallation({})
};
deniedClient.api = async (path, init = {}) => {
  deniedClient.calls.push({ path, method: init.method || 'GET', body: init.body });
  if (path.endsWith('/git/refs') && init.method === 'POST') {
    const body = JSON.parse(init.body);
    deniedClient.refs.add(body.ref.replace('refs/heads/', ''));
    return { ok: true, status: 201, json: async () => ({}) };
  }
  if (path.endsWith('/pulls') && init.method === 'POST') {
    return { ok: false, status: 403, json: async () => ({ message: 'Resource not accessible by integration' }) };
  }
  throw new Error(`unexpected api ${path}`);
};
const deniedResult = await executeRepositoryInstall(deniedClient, 'acme/mature', deniedAssessment);
check(deniedResult.status === 'branch-only', 'permission-denied-pr', `status=${deniedResult.status}`);
check(/Pull request creation failed/i.test(deniedResult.message), 'permission-denied-message', deniedResult.message);

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;