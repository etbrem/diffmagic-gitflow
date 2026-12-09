import {
  buildDispatchInputs,
  correlateDispatchedRun,
  createRequestId,
  expectedRunTitle,
  parseDispatchResponse,
  resolveDispatchRef
} from './viewer-run.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const requestId = createRequestId();
const dispatchedAt = '2026-12-09T10:00:00.000Z';
const session = { requestId, dispatchedAt, workflowRunId: null, workflowId: 77, dispatchRef: 'main' };

check(parseDispatchResponse({ status: 200 }, { workflow_run_id: 999 }).workflowRunId === 999, 'dispatch-200-run-id', 'captures workflow_run_id from dispatch body');
check(parseDispatchResponse({ status: 204 }, {}).workflowRunId == null, 'dispatch-204-fallback', '204 dispatch uses title correlation fallback');

const realisticRuns = [
  {
    id: 10,
    event: 'workflow_dispatch',
    workflow_id: 77,
    head_branch: 'main',
    created_at: '2026-12-09T10:00:03Z',
    display_title: 'Diffmagic manual run'
  },
  {
    id: 11,
    event: 'workflow_dispatch',
    workflow_id: 77,
    head_branch: 'main',
    created_at: '2026-12-09T10:00:05Z',
    name: expectedRunTitle(requestId)
  }
];

const correlated = correlateDispatchedRun({ runs: realisticRuns, session, workflowId: 77, dispatchRef: 'main', nowMs: Date.parse('2026-12-09T10:01:00Z') });
check(correlated.run?.id === 11, 'title-fallback-correlation', 'correlates by run title without inputs.request_id');
check(!('inputs' in realisticRuns[1]), 'no-fabricated-inputs', 'fixtures omit workflow-runs inputs');

const persisted = correlateDispatchedRun({
  runs: realisticRuns,
  session: { ...session, workflowRunId: 10 },
  workflowId: 77,
  dispatchRef: 'main',
  nowMs: Date.parse('2026-12-09T10:01:00Z')
});
check(persisted.run?.id === 10, 'persisted-run-id', 'prefers persisted workflowRunId');

try {
  correlateDispatchedRun({
    runs: [
      { id: 20, event: 'workflow_dispatch', workflow_id: 77, head_branch: 'main', created_at: '2026-12-09T10:00:04Z', name: expectedRunTitle(requestId) },
      { id: 21, event: 'workflow_dispatch', workflow_id: 77, head_branch: 'main', created_at: '2026-12-09T10:00:06Z', display_title: expectedRunTitle(requestId) }
    ],
    session,
    workflowId: 77,
    dispatchRef: 'main',
    nowMs: Date.parse('2026-12-09T10:01:00Z')
  });
  check(false, 'duplicate-match', 'should throw on duplicates');
} catch (error) {
  check(/Multiple workflow runs matched/.test(error.message), 'duplicate-match', error.message);
}

try {
  correlateDispatchedRun({
    runs: [],
    session,
    workflowId: 77,
    dispatchRef: 'main',
    nowMs: Date.parse('2026-12-09T10:20:00Z')
  });
  check(false, 'timeout', 'should throw after timeout window');
} catch (error) {
  check(/Timed out waiting/.test(error.message), 'timeout', error.message);
}

const mockClient = {
  async apiJson(path) {
    if (path.endsWith('/repos/acme/demo')) return { default_branch: 'main' };
    throw new Error(path);
  }
};
const refOk = await resolveDispatchRef(mockClient, 'acme/demo');
check(refOk.ref === 'main', 'dispatch-ref-default-branch', 'uses default branch ref');
try {
  await resolveDispatchRef(mockClient, 'acme/demo', 'a'.repeat(40));
  check(false, 'dispatch-ref-rejects-sha', 'commit SHA must be rejected');
} catch (error) {
  check(/branch or tag/.test(error.message), 'dispatch-ref-rejects-sha', error.message);
}

check(buildDispatchInputs({ beforeSha: 'a'.repeat(40), afterSha: 'b'.repeat(40), requestId }).request_id === requestId, 'dispatch-inputs', 'passes exact SHAs and request id');

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;