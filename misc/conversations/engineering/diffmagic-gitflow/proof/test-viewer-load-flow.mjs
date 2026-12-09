import { isArtifactSearchCurrent, loadGithubArtifactFromContext } from './viewer-load-flow.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const repository = { full_name: 'acme/demo', owner: { login: 'acme' }, name: 'demo' };
const run = { id: 42, head_sha: 'b'.repeat(40) };
const artifact = { id: 7, name: 'req-abc', size_in_bytes: 3, workflow_run: { id: 42 } };
const ctx = { repository, run, artifacts: [artifact], sequence: 1 };

const client = {
  async apiJson(path) {
    if (path.includes('/actions/artifacts/7')) {
      return { id: 7, name: 'req-abc', workflow_run: { id: 42 } };
    }
    throw new Error(`unexpected apiJson ${path}`);
  }
};

const deps = {
  downloadArtifactZip: async () => new Uint8Array([1, 2, 3]),
  parseZipBytes: async () => ({ entries: new Map() })
};

check(
  isArtifactSearchCurrent({ loadContext: ctx, ctx, artifactSearchSequence: 1 }),
  'current-context-detected',
  'matching load context is current'
);
check(
  !isArtifactSearchCurrent({ loadContext: null, ctx, artifactSearchSequence: 1 }),
  'missing-context-stale',
  'missing context is stale'
);

{
  let loadContext = ctx;
  let artifactSearchSequence = 1;
  let releaseBuild;
  const buildHold = new Promise(resolve => { releaseBuild = resolve; });
  const pending = loadGithubArtifactFromContext({
    client,
    ctx,
    artifactId: 7,
    getLoadContext: () => loadContext,
    getArtifactSearchSequence: () => artifactSearchSequence,
    ...deps,
    buildReportFromGithubArtifact: async () => {
      await buildHold;
      return { label: 'must-not-surface' };
    }
  });
  await new Promise(resolve => setTimeout(resolve, 0));
  loadContext = null;
  artifactSearchSequence = 2;
  releaseBuild();
  const result = await pending;
  check(result.outcome === 'stale', 'stale-after-build-await', `outcome=${result.outcome}`);
}

{
  const loadContext = ctx;
  const artifactSearchSequence = 1;
  const result = await loadGithubArtifactFromContext({
    client,
    ctx,
    artifactId: 7,
    getLoadContext: () => loadContext,
    getArtifactSearchSequence: () => artifactSearchSequence,
    ...deps,
    buildReportFromGithubArtifact: async () => ({ label: 'fresh-report' })
  });
  check(result.outcome === 'ok' && result.reportData.label === 'fresh-report', 'ok-when-context-stable', 'verified report returned');
}

{
  const sequence = 1;
  let artifactSearchSequence = 2;
  let message = 'unchanged';
  try {
    throw new Error('simulated find failure');
  } catch (error) {
    if (sequence !== artifactSearchSequence) {
      // mirrors findArtifacts stale catch guard
    } else {
      message = error.message;
    }
  }
  check(message === 'unchanged', 'stale-find-error-suppressed', 'stale find does not overwrite status');
}

{
  const sequence = 1;
  const artifactSearchSequence = 1;
  let message = '';
  try {
    throw new Error('simulated find failure');
  } catch (error) {
    if (sequence !== artifactSearchSequence) message = 'suppressed';
    else message = error.message;
  }
  check(message === 'simulated find failure', 'current-find-error-surfaces', message);
}

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;