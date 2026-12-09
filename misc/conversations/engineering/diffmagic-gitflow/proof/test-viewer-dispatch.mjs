import {
  buildDispatchInputs,
  correlateDispatchedRun,
  createRequestId,
  expectedRunTitle,
  parseDispatchResponse,
  persistedWorkflowRunUnavailableMessage,
  resolveDispatchRef,
  resolveTrackedRun
} from './viewer-run.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const requestId = createRequestId();
const dispatchedAt = '2026-12-09T10:00:00.000Z';
const dispatchRefSha = 'd'.repeat(40);
const session = {
  requestId,
  dispatchedAt,
  workflowRunId: null,
  workflowId: 77,
  dispatchRef: 'main',
  dispatchRefSha
};

check(parseDispatchResponse({ status: 200 }, { workflow_run_id: 999 }).workflowRunId === 999, 'dispatch-200-run-id', 'captures workflow_run_id from dispatch body');
check(parseDispatchResponse({ status: 204 }, {}).workflowRunId == null, 'dispatch-204-fallback', '204 dispatch uses title correlation fallback');

const realisticRuns = [
  {
    id: 10,
    event: 'workflow_dispatch',
    workflow_id: 77,
    head_branch: 'main',
    head_sha: dispatchRefSha,
    created_at: '2026-12-09T10:00:03Z',
    display_title: 'Diffmagic manual run'
  },
  {
    id: 11,
    event: 'workflow_dispatch',
    workflow_id: 77,
    head_branch: 'main',
    head_sha: dispatchRefSha,
    created_at: '2026-12-09T10:00:05Z',
    name: expectedRunTitle(requestId)
  }
];

const correlated = correlateDispatchedRun({
  runs: realisticRuns,
  session,
  workflowId: 77,
  dispatchRef: 'main',
  dispatchRefSha,
  nowMs: Date.parse('2026-12-09T10:01:00Z')
});
check(correlated.run?.id === 11, 'title-fallback-correlation', 'correlates by run title without inputs.request_id');
check(!('inputs' in realisticRuns[1]), 'no-fabricated-inputs', 'fixtures omit workflow-runs inputs');

const persisted = correlateDispatchedRun({
  runs: realisticRuns,
  session: { ...session, workflowRunId: 10 },
  workflowId: 77,
  dispatchRef: 'main',
  dispatchRefSha,
  nowMs: Date.parse('2026-12-09T10:01:00Z')
});
check(persisted.run?.id === 10, 'persisted-run-id', 'prefers persisted workflowRunId in listed runs');

const noMissingBranch = correlateDispatchedRun({
  runs: [{
    id: 30,
    event: 'workflow_dispatch',
    workflow_id: 77,
    head_sha: dispatchRefSha,
    created_at: '2026-12-09T10:00:05Z',
    name: expectedRunTitle(requestId)
  }],
  session,
  workflowId: 77,
  dispatchRef: 'main',
  dispatchRefSha,
  nowMs: Date.parse('2026-12-09T10:01:00Z')
});
check(noMissingBranch.run == null, 'missing-head-branch', 'runs without head_branch do not match');

const wrongHeadSha = correlateDispatchedRun({
  runs: [{
    id: 31,
    event: 'workflow_dispatch',
    workflow_id: 77,
    head_branch: 'main',
    head_sha: 'e'.repeat(40),
    created_at: '2026-12-09T10:00:05Z',
    name: expectedRunTitle(requestId)
  }],
  session,
  workflowId: 77,
  dispatchRef: 'main',
  dispatchRefSha,
  nowMs: Date.parse('2026-12-09T10:01:00Z')
});
check(wrongHeadSha.run == null, 'head-sha-mismatch', 'dispatch ref SHA must match run.head_sha');

try {
  correlateDispatchedRun({
    runs: [
      {
        id: 20,
        event: 'workflow_dispatch',
        workflow_id: 77,
        head_branch: 'main',
        head_sha: dispatchRefSha,
        created_at: '2026-12-09T10:00:04Z',
        name: expectedRunTitle(requestId)
      },
      {
        id: 21,
        event: 'workflow_dispatch',
        workflow_id: 77,
        head_branch: 'main',
        head_sha: dispatchRefSha,
        created_at: '2026-12-09T10:00:06Z',
        display_title: expectedRunTitle(requestId)
      }
    ],
    session,
    workflowId: 77,
    dispatchRef: 'main',
    dispatchRefSha,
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
    dispatchRefSha,
    nowMs: Date.parse('2026-12-09T10:20:00Z')
  });
  check(false, 'timeout', 'should throw after timeout window');
} catch (error) {
  check(/Timed out waiting/.test(error.message), 'timeout', error.message);
}

const mockClient = {
  dispatchCalls: 0,
  async apiJson(path) {
    if (path.endsWith('/repos/acme/demo')) return { default_branch: 'main' };
    if (path.includes('/actions/runs/404404')) {
      throw new Error('The requested GitHub resource was not found or is not accessible with this authorization.');
    }
    if (path.includes('/actions/runs/55')) {
      return { id: 55, status: 'in_progress', event: 'workflow_dispatch' };
    }
    if (path.includes('/actions/runs?')) return { workflow_runs: realisticRuns };
    throw new Error(path);
  },
  async api() {
    this.dispatchCalls += 1;
    throw new Error('dispatch should not run on refresh');
  }
};

try {
  await resolveTrackedRun(mockClient, {
    fullName: 'acme/demo',
    workflowRunId: 404404,
    requestId,
    dispatchedAt
  });
  check(false, 'persisted-404-fail-closed', '404 must not fall back to correlation');
} catch (error) {
  check(error.message === persistedWorkflowRunUnavailableMessage(404404), 'persisted-404-fail-closed', error.message.slice(0, 80));
}

const resolved = await resolveTrackedRun(mockClient, {
  fullName: 'acme/demo',
  workflowRunId: 55,
  requestId,
  dispatchedAt
});
check(resolved.run?.id === 55, 'persisted-direct-fetch', 'refresh fetches persisted ID only');
check(mockClient.dispatchCalls === 0, 'refresh-no-dispatch', 'refresh never dispatches');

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