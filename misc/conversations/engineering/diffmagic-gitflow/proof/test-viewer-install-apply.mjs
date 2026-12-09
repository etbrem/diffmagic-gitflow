import { classifyInstallation, consumerWorkflowTemplate } from './viewer-install.mjs';
import { executeRepositoryInstall } from './viewer-install-apply.mjs';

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
      if (path.endsWith('/repos/acme/populated')) return { default_branch: 'main', full_name: 'acme/populated' };
      if (path.endsWith('/git/ref/heads/main') && state.hasHead) return { object: { sha: 'c'.repeat(40) } };
      if (path.endsWith('/git/ref/heads/main')) throw new Error('not found');
      if (path.endsWith('/git/refs') && init.method === 'POST') {
        state.branchCreated = JSON.parse(init.body).ref;
        return {};
      }
      if (path.includes('/contents/.github/workflows/diffmagic.yml') && init.method === 'PUT') {
        state.files = state.files || [];
        state.files.push(JSON.parse(init.body).branch);
        return { content: { path: '.github/workflows/diffmagic.yml' } };
      }
      if (path.endsWith('/pulls') && init.method === 'POST') {
        return { number: 7, html_url: 'https://github.com/acme/populated/pull/7' };
      }
      if (path.endsWith('/repos/acme/empty')) return { default_branch: 'main', full_name: 'acme/empty' };
      throw new Error(`unexpected ${path}`);
    }
  };
  return client;
}

const template = consumerWorkflowTemplate();
const rows = classifyInstallation({});
const populated = mockClient({ hasHead: true });
const populatedResult = await executeRepositoryInstall(populated, 'acme/populated', rows);
check(populatedResult.status === 'pull-request', 'populated-pr', `status=${populatedResult.status}`);
check(populated.calls.some(call => call.path.endsWith('/git/refs')), 'populated-branch', 'creates install branch');
check(populated.state?.files?.length === 1, 'populated-file-write', 'writes only missing workflow file');

const empty = mockClient({ hasHead: false });
const emptyRows = classifyInstallation({});
const emptyResult = await executeRepositoryInstall(empty, 'acme/empty', emptyRows);
check(emptyResult.status === 'bootstrapped', 'empty-bootstrap', `status=${emptyResult.status}`);

try {
  const conflictRows = classifyInstallation({ '.github/workflows/diffmagic.yml': 'stale: true\n' });
  await executeRepositoryInstall(populated, 'acme/populated', conflictRows);
  check(false, 'conflict-blocked', 'should reject conflicts');
} catch (error) {
  check(/blocked/i.test(error.message), 'conflict-blocked', error.message);
}

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;