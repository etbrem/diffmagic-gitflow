import { classifyInstallation, installBranchName } from './viewer-install.mjs';
import { bootstrapEmptyRepository, executeRepositoryInstall } from './viewer-install-apply.mjs';

const preferredInstallBranch = installBranchName();

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

function mockClient(state) {
  const client = {
    calls: [],
    state,
    async apiJson(path, init = {}) {
      client.calls.push({ path, init });
      const method = init.method || 'GET';
      if (path.endsWith('/repos/acme/populated')) return { default_branch: 'main', full_name: 'acme/populated' };
      if (path.endsWith('/repos/acme/empty')) return { default_branch: 'main', full_name: 'acme/empty' };
      const refTail = decodeURIComponent(path.split('/git/ref/heads/')[1] || '');
      if (refTail === 'main' && state.hasHead) return { object: { sha: 'c'.repeat(40) } };
      if (refTail === 'main' && !state.hasHead) throw new Error('not found');
      if (refTail === preferredInstallBranch && state.branchCollision) {
        return { object: { sha: 'c'.repeat(40) } };
      }
      if (refTail === preferredInstallBranch && !state.branchCollision) throw new Error('not found');
      if (refTail.startsWith(`${preferredInstallBranch}-`) && state.branchCollision) throw new Error('not found');
      if (path.endsWith('/git/refs') && method === 'POST') {
        const body = JSON.parse(init.body);
        state.refsCreated = state.refsCreated || [];
        state.refsCreated.push(body);
        return {};
      }
      if (path.endsWith('/git/blobs') && method === 'POST') {
        const body = JSON.parse(init.body);
        const sha = `blob-${state.blobCount = (state.blobCount || 0) + 1}`.padEnd(40, '0').slice(0, 40);
        state.lastBlob = body;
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
      if (path.includes('/contents/.github/workflows/diffmagic.yml') && method === 'PUT') {
        state.files = state.files || [];
        state.files.push(JSON.parse(init.body).branch);
        return { content: { path: '.github/workflows/diffmagic.yml' } };
      }
      if (path.endsWith('/pulls') && method === 'POST') {
        return { number: 7, html_url: 'https://github.com/acme/populated/pull/7' };
      }
      throw new Error(`unexpected ${path} ${method}`);
    }
  };
  return client;
}

const rows = classifyInstallation({});
const populated = mockClient({ hasHead: true, branchCollision: false });
const populatedResult = await executeRepositoryInstall(populated, 'acme/populated', rows);
check(populatedResult.status === 'pull-request', 'populated-pr', `status=${populatedResult.status}`);
check(populated.calls.some(call => call.path.endsWith('/git/refs')), 'populated-branch', 'creates install branch');
check(populated.state?.files?.length === 1, 'populated-file-write', 'writes only missing workflow file');
check(!populated.calls.some(call => call.path.endsWith('/git/blobs')), 'populated-no-git-bootstrap', 'populated repo uses Contents API');

const collisionClient = mockClient({ hasHead: true, branchCollision: true });
const collisionResult = await executeRepositoryInstall(collisionClient, 'acme/populated', classifyInstallation({}));
check(
  collisionResult.branch !== preferredInstallBranch && collisionResult.branch?.startsWith(`${preferredInstallBranch}-`),
  'branch-collision-suffix',
  `branch=${collisionResult.branch}`
);

const empty = mockClient({ hasHead: false });
const emptyRows = classifyInstallation({});
const emptyResult = await executeRepositoryInstall(empty, 'acme/empty', emptyRows);
check(emptyResult.status === 'bootstrapped', 'empty-bootstrap', `status=${emptyResult.status}`);
check(emptyResult.commitSha === 'm'.repeat(40), 'empty-commit-sha', 'returns bootstrap commit');
const gitSequence = empty.calls.map(call => call.path.split('/').slice(-2).join('/'));
check(gitSequence.includes('git/blobs'), 'empty-git-blob', 'bootstrap creates blob');
check(gitSequence.includes('git/trees'), 'empty-git-tree', 'bootstrap creates tree');
check(gitSequence.includes('git/commits'), 'empty-git-commit', 'bootstrap creates commit');
check(empty.state?.refsCreated?.[0]?.ref === 'refs/heads/main', 'empty-git-ref', 'bootstrap creates default branch ref');
check(empty.state?.lastCommit?.parents?.length === 0, 'empty-initial-commit', 'initial commit has no parents');
check(!empty.calls.some(call => call.init?.method === 'PUT' && call.path.includes('/contents/')), 'empty-no-contents-put', 'empty repo avoids Contents PUT bootstrap');

const bootstrapOnly = mockClient({ hasHead: false });
const directBootstrap = await bootstrapEmptyRepository(bootstrapOnly, 'acme/empty', 'main', [{ path: '.github/workflows/diffmagic.yml', content: 'name: Diffmagic\n' }]);
check(directBootstrap.commitSha === 'm'.repeat(40), 'bootstrap-export', 'bootstrapEmptyRepository returns commit');

try {
  const conflictRows = classifyInstallation({ '.github/workflows/diffmagic.yml': 'stale: true\n' });
  await executeRepositoryInstall(populated, 'acme/populated', conflictRows);
  check(false, 'conflict-blocked', 'should reject conflicts');
} catch (error) {
  check(/blocked/i.test(error.message), 'conflict-blocked', error.message);
}

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;