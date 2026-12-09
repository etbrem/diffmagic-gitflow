import {
  TARGET_WORKFLOW_PATH,
  buildMatureInstallPlan,
  classifyInstallation,
  consumerWorkflowTemplate
} from './viewer-install.mjs';
import {
  analyzeRepositoryInstall,
  findOpenInstallPullRequest,
  isInstallPullCandidate,
  listRepositoryWorkflowFiles,
  selectReusableInstallPull
} from './viewer-install-inventory.mjs';
import { executeRepositoryInstall, planInstallBranchWrites } from './viewer-install-apply.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const template = consumerWorkflowTemplate();

function createInstallClient({ refs = new Set(), branchFiles = {} } = {}) {
  const client = { calls: [], refs: new Set(refs), branchFiles, lastPut: null, pullOpened: null };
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
    if (path.includes('/contents/.github/workflows/diffmagic.yml?ref=')) {
      const file = client.branchFiles['.github/workflows/diffmagic.yml'];
      if (!file) throw new Error('not found');
      return { encoding: 'base64', content: btoa(file.content), sha: file.sha };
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

const inventoryClient = {
  files: {
    '.github/workflows/ci.yml': 'name: CI\non: push\njobs:\n  test:\n    runs-on: ubuntu-latest\n',
    '.github/workflows/nested/runner.yml': 'name: Nested\non: push\njobs:\n  x:\n    runs-on: ubuntu-latest\n'
  },
  async apiJson(path) {
    if (path.endsWith('/repos/acme/mature')) return { default_branch: 'main', full_name: 'acme/mature' };
    if (path.endsWith('/git/ref/heads/main')) return { object: { sha: 'c'.repeat(40) } };
    if (path.endsWith('/contents/.github/workflows')) {
      return [
        { type: 'file', path: '.github/workflows/ci.yml', name: 'ci.yml', sha: '1' },
        { type: 'dir', path: '.github/workflows/nested', name: 'nested', sha: '2' }
      ];
    }
    if (path.endsWith('/contents/.github/workflows/nested')) {
      return [{ type: 'file', path: '.github/workflows/nested/runner.yml', name: 'runner.yml', sha: '3' }];
    }
    if (path.includes('/contents/.github/workflows/')) {
      const tail = decodeURIComponent(path.split('/contents/')[1].split('?')[0]);
      if (!(tail in this.files)) throw new Error('not found');
      return { encoding: 'base64', content: btoa(this.files[tail]) };
    }
    if (path.startsWith('/repos/acme/mature/pulls?')) return [];
    throw new Error(`unexpected ${path}`);
  }
};

const inventory = await listRepositoryWorkflowFiles(inventoryClient, 'acme/mature');
check(inventory.some(item => item.path === '.github/workflows/nested/runner.yml'), 'nested-workflow-listed', 'nested workflow path is inventoried');

const assessment = await analyzeRepositoryInstall(inventoryClient, 'acme/mature');
check(assessment.plan.action === 'install', 'analysis-missing-target', `plan=${assessment.plan.action}`);

const installClient = createInstallClient();
await executeRepositoryInstall(installClient, 'acme/mature', {
  defaultBranch: 'main',
  initialized: true,
  plan: assessment.plan,
  rows: assessment.rows
});
check(installClient.lastPut?.branch?.startsWith('diffmagic/install-'), 'install-branch-write', 'writes to install branch');
check(installClient.lastPut?.branch !== 'main', 'no-default-branch-write', 'does not write default branch');

const forkPull = {
  number: 2,
  head: { ref: 'diffmagic/install-20261209', repo: { full_name: 'fork/acme-mature' } },
  base: { ref: 'main' }
};
check(!isInstallPullCandidate(forkPull, 'acme/mature', 'main'), 'fork-pr-rejected', 'fork head is not reusable');
check(selectReusableInstallPull(forkPull, 'acme/mature') == null, 'fork-not-selected', 'fork PR is not selected');

const writes = planInstallBranchWrites({
  planFiles: [{ path: TARGET_WORKFLOW_PATH, content: template }],
  branchFilesByPath: {
    [TARGET_WORKFLOW_PATH]: { content: template, sha: 'sha-current' }
  },
  rows: classifyInstallation({ [TARGET_WORKFLOW_PATH]: template })
});
check(writes.length === 0, 'branch-current-noop', 'already-current install branch needs no write');

try {
  planInstallBranchWrites({
    planFiles: [{ path: TARGET_WORKFLOW_PATH, content: template }],
    branchFilesByPath: {
      [TARGET_WORKFLOW_PATH]: { content: 'different: true\n', sha: 'sha-conflict' }
    },
    rows: classifyInstallation({})
  });
  check(false, 'branch-conflict', 'should throw on branch conflict');
} catch (error) {
  check(/conflicting/i.test(error.message), 'branch-conflict', error.message);
}

const partialWrites = planInstallBranchWrites({
  planFiles: [{ path: TARGET_WORKFLOW_PATH, content: template }],
  branchFilesByPath: {},
  rows: classifyInstallation({})
});
check(partialWrites[0]?.mode === 'create', 'branch-missing-create', 'missing branch file is create');

const reuseClient = createInstallClient({ refs: new Set(['diffmagic/install-20261209']) });
const reused = await executeRepositoryInstall(reuseClient, 'acme/mature', {
  defaultBranch: 'main',
  initialized: true,
  reusablePull: {
    number: 3,
    html_url: 'https://github.com/acme/mature/pull/3',
    head: { ref: 'diffmagic/install-20261209', repo: { full_name: 'acme/mature' } }
  },
  plan: buildMatureInstallPlan({ rows: classifyInstallation({}) }),
  rows: classifyInstallation({})
});
check(reused.reused === true, 'reuse-same-repo-pr', 'reuses same-repo install PR');
check(reuseClient.lastPut && !reuseClient.lastPut.sha, 'reuse-create-on-empty-branch', 'missing branch file uses create PUT');

const pullPager = {
  pages: {
    1: Array.from({ length: 100 }, (_, i) => ({
      number: i + 1,
      head: { ref: `feature-${i}`, repo: { full_name: 'acme/mature' } },
      base: { ref: 'main' }
    })),
    2: [{
      number: 200,
      head: { ref: 'diffmagic/install-20261209', repo: { full_name: 'acme/mature' } },
      base: { ref: 'main' }
    }]
  },
  async apiJson(path) {
    if (!path.includes('/pulls?')) throw new Error(`unexpected pulls path ${path}`);
    if (path.includes('page=2')) return this.pages[2];
    return this.pages[1];
  }
};
const found = await findOpenInstallPullRequest(pullPager, 'acme/mature', 'main');
check(found?.head?.ref === 'diffmagic/install-20261209', 'pr-page-scan', 'finds install PR on second page');

const saturatedListingClient = {
  async apiJson(path) {
    if (path.endsWith('/repos/acme/mature')) return { default_branch: 'main', full_name: 'acme/mature' };
    if (path.endsWith('/git/ref/heads/main')) return { object: { sha: 'c'.repeat(40) } };
    if (path.includes('/pulls?')) {
      const filler = (_, i) => ({
        number: i + 1,
        head: { ref: `feature-${i}`, repo: { full_name: 'acme/mature' } },
        base: { ref: 'main' }
      });
      if (path.includes('page=2')) return Array.from({ length: 100 }, filler);
      return Array.from({ length: 100 }, filler);
    }
    if (path.endsWith('/contents/.github/workflows')) return [];
    throw new Error(`unexpected listing path ${path}`);
  }
};
const saturatedAnalysis = await analyzeRepositoryInstall(saturatedListingClient, 'acme/mature');
check(
  saturatedAnalysis.pullListingNote?.includes('200 results'),
  'analysis-pull-listing-note',
  'analyzeRepositoryInstall exposes pullListingNote when PR scan is incomplete'
);

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;