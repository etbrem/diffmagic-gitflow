import { buildMatureInstallPlan, classifyInstallation, consumerWorkflowTemplate, installBranchName } from './viewer-install.mjs';
import {
  bootstrapEmptyRepository,
  executeRepositoryInstall,
  resolveInstallBranch
} from './viewer-install-apply.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const preferredInstallBranch = installBranchName();
const seed = 1_700_000_000_000;

function makeAssessment({ hasHead, existingPull = null, remoteFiles = {} }) {
  const rows = classifyInstallation(remoteFiles);
  const plan = buildMatureInstallPlan({ rows, integrations: [] });
  return {
    defaultBranch: 'main',
    initialized: hasHead,
    existingPull,
    plan,
    rows
  };
}

function mockClient(state) {
  const existingRefs = new Set(state.existingRefs || []);
  const client = {
    calls: [],
    state,
    async apiJson(path, init = {}) {
      const method = init.method || 'GET';
      client.calls.push({ kind: 'apiJson', path, init });
      const refTail = decodeURIComponent(path.split('/git/ref/heads/')[1] || '');
      if (path.endsWith('/repos/acme/populated')) return { default_branch: 'main', full_name: 'acme/populated' };
      if (path.endsWith('/repos/acme/empty')) return { default_branch: 'main', full_name: 'acme/empty' };
      if (refTail === 'main' && state.hasHead) return { object: { sha: 'c'.repeat(40) } };
      if (refTail === 'main' && !state.hasHead) throw new Error('not found');
      if (refTail && existingRefs.has(refTail)) return { object: { sha: 'c'.repeat(40) } };
      if (refTail && path.includes('/git/ref/heads/')) throw new Error('not found');
      if (path.endsWith('/git/blobs') && method === 'POST') {
        const body = JSON.parse(init.body);
        const sha = `b${String(state.blobCount = (state.blobCount || 0) + 1).padStart(39, '0')}`.slice(0, 40);
        state.lastBlob = { sha, body };
        return { sha };
      }
      if (path.endsWith('/git/trees') && method === 'POST') {
        state.lastTree = JSON.parse(init.body);
        return { sha: 't'.repeat(40) };
      }
      if (path.endsWith('/git/commits') && method === 'POST') {
        state.lastCommit = JSON.parse(init.body);
        return { sha: 'm'.repeat(40) };
      }
      if (path.endsWith('/git/refs') && method === 'POST') {
        const body = JSON.parse(init.body);
        state.refsCreated = state.refsCreated || [];
        state.refsCreated.push(body);
        return {};
      }
      if (path.includes('/contents/.github/workflows/diffmagic.yml')) {
        if (method === 'GET') {
          const refMatch = path.match(/ref=([^&]+)/);
          const ref = refMatch ? decodeURIComponent(refMatch[1]) : '';
          const branchMeta = state.branchFiles?.[ref];
          if (!branchMeta) throw new Error('not found');
          return branchMeta;
        }
        if (method === 'PUT') {
          if (state.failPut) throw new Error('simulated write failure');
          state.lastPut = JSON.parse(init.body);
          return { content: { path: '.github/workflows/diffmagic.yml' } };
        }
      }
      throw new Error(`unexpected apiJson ${path} ${method}`);
    },
    async api(path, init = {}) {
      client.calls.push({ kind: 'api', path, init });
      const method = init.method || 'GET';
      if (path.endsWith('/pulls') && method === 'POST') {
        state.pullOpened = JSON.parse(init.body);
        return { ok: true, status: 201, json: async () => ({ number: 7, html_url: 'https://github.com/acme/populated/pull/7' }) };
      }
      if (path.endsWith('/git/refs') && method === 'POST') {
        const body = JSON.parse(init.body);
        const branch = body.ref.replace('refs/heads/', '');
        if (existingRefs.has(branch) || state.raceOnCreate?.has(branch)) {
          return { ok: false, status: 422, json: async () => ({ message: 'Reference already exists' }) };
        }
        existingRefs.add(branch);
        state.refsCreated = state.refsCreated || [];
        state.refsCreated.push(body);
        return { ok: true, status: 201, json: async () => ({}) };
      }
      throw new Error(`unexpected api ${path} ${method}`);
    }
  };
  return client;
}

const populated = mockClient({ hasHead: true });
const populatedResult = await executeRepositoryInstall(populated, 'acme/populated', makeAssessment({ hasHead: true }));
check(populatedResult.status === 'pull-request', 'populated-pr', `status=${populatedResult.status}`);

const populatedGitCalls = populated.calls.filter(call => call.path.endsWith('/git/refs') && call.init?.method === 'POST');
check(populatedGitCalls.length === 1, 'populated-single-create-ref', 'creates one install branch ref');
check(JSON.parse(populatedGitCalls[0].init.body).sha === 'c'.repeat(40), 'populated-branch-base-sha', 'branch ref targets default-head SHA');

const putCall = populated.calls.find(call => call.init?.method === 'PUT' && call.path.includes('/contents/'));
check(JSON.parse(putCall.init.body).branch === preferredInstallBranch, 'populated-put-branch', 'Contents PUT uses install branch');
check(populated.state.lastPut?.content?.length > 10, 'populated-put-content', 'Contents PUT carries base64 content');
check(populated.state.pullOpened?.head === preferredInstallBranch && populated.state.pullOpened?.base === 'main', 'populated-pr-head-base', 'PR uses install head and default base');

const noopClient = mockClient({ hasHead: true });
const noopResult = await executeRepositoryInstall(noopClient, 'acme/populated', makeAssessment({
  hasHead: true,
  remoteFiles: { '.github/workflows/diffmagic.yml': consumerWorkflowTemplate() }
}));
check(noopResult.status === 'noop', 'current-files-no-write', 'matching template performs no writes');
check(!noopClient.calls.some(call => call.init?.method === 'PUT'), 'current-files-no-put', 'no Contents PUT for current files');

const collisionClient = mockClient({
  hasHead: true,
  existingRefs: new Set([preferredInstallBranch, `${preferredInstallBranch}-000001`])
});
const collisionResult = await resolveInstallBranch(
  collisionClient,
  'acme/populated',
  preferredInstallBranch,
  'c'.repeat(40),
  { seed }
);
check(collisionResult.branch === `${preferredInstallBranch}-000002`, 'branch-collision-retries', `branch=${collisionResult.branch}`);

const raceClient = mockClient({ hasHead: true, raceOnCreate: new Set([preferredInstallBranch]) });
const raceResult = await resolveInstallBranch(raceClient, 'acme/populated', preferredInstallBranch, 'c'.repeat(40), { seed });
check(raceResult.branch === `${preferredInstallBranch}-000001`, 'branch-create-race', `branch=${raceResult.branch}`);

const partialClient = mockClient({ hasHead: true, failPut: true });
const partialResult = await executeRepositoryInstall(partialClient, 'acme/populated', makeAssessment({ hasHead: true }));
check(partialResult.status === 'partial', 'partial-write', `status=${partialResult.status}`);
check(!partialClient.state.pullOpened, 'partial-no-pr', 'partial failure does not open PR');

const empty = mockClient({ hasHead: false });
const emptyResult = await executeRepositoryInstall(empty, 'acme/empty', makeAssessment({ hasHead: false }));
check(emptyResult.status === 'bootstrapped', 'empty-bootstrap', `status=${emptyResult.status}`);
check(/directly on main/.test(emptyResult.message), 'empty-bootstrap-message', 'message explains default-branch commit');
check(/does not open a pull request/.test(emptyResult.message), 'empty-no-pr-message', 'message explains no PR path');

const gitWrites = empty.calls.filter(call => ['apiJson', 'api'].includes(call.kind));
const ordered = gitWrites.map(call => call.path.split('/').slice(-2).join('/'));
check(ordered.indexOf('git/blobs') < ordered.indexOf('git/trees'), 'empty-order-blob-before-tree', 'blob before tree');
check(ordered.indexOf('git/trees') < ordered.indexOf('git/commits'), 'empty-order-tree-before-commit', 'tree before commit');
check(ordered.indexOf('git/commits') < ordered.lastIndexOf('git/refs'), 'empty-order-commit-before-ref', 'commit before ref');

check(empty.state.lastTree.tree[0].sha === empty.state.lastBlob.sha, 'empty-tree-links-blob', 'tree entry uses blob sha');
check(empty.state.lastTree.tree[0].path === '.github/workflows/diffmagic.yml', 'empty-tree-path', 'tree carries workflow path');
check(empty.state.lastTree.tree[0].mode === '100644', 'empty-tree-mode', 'tree mode is 100644');
check(empty.state.lastCommit.tree === 't'.repeat(40), 'empty-commit-links-tree', 'commit references tree sha');
check(empty.state.lastCommit.parents.length === 0, 'empty-commit-parentless', 'initial commit has no parents');
check(empty.state.refsCreated[0].sha === 'm'.repeat(40), 'empty-ref-links-commit', 'default branch ref targets commit sha');
check(empty.state.refsCreated[0].ref === 'refs/heads/main', 'empty-ref-default-branch', 'creates refs/heads/main');

try {
  await executeRepositoryInstall(populated, 'acme/populated', makeAssessment({
    hasHead: true,
    remoteFiles: { '.github/workflows/diffmagic.yml': 'stale: true\n' }
  }));
  check(false, 'conflict-blocked', 'should reject conflicts');
} catch (error) {
  check(/blocked|differs from the recommended|Resolve it manually/i.test(error.message), 'conflict-blocked', error.message);
}

const bootstrapOnly = mockClient({ hasHead: false });
await bootstrapEmptyRepository(bootstrapOnly, 'acme/empty', 'main', [{ path: '.github/workflows/diffmagic.yml', content: consumerWorkflowTemplate() }]);
check(bootstrapOnly.state.lastBlob.body.content.includes('name: Diffmagic'), 'bootstrap-blob-content', 'blob carries workflow text');

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;