import {
  buildDispatchInputs,
  buildPendingDispatchSession,
  buildPendingCacheSession,
  correlateDispatchedRun,
  createRequestId,
  expectedRunTitle,
  finalizeDispatchSession,
  parseDispatchResponse,
  persistedWorkflowRunUnavailableMessage,
  postConsumerDispatch,
  prepareConsumerDispatch,
  prepareConsumerCacheDispatch,
  resolveDispatchRef,
  resolveTrackedRun,
  validateCacheSession
} from './viewer-run.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const requestId = createRequestId();
const cacheInputs = buildDispatchInputs({ requestId, mode: 'cache' });
check(JSON.stringify(cacheInputs) === JSON.stringify({ mode: 'cache', request_id: requestId }), 'cache-only-inputs', 'cache mode dispatches without before/after SHAs');
const compareInputs = buildDispatchInputs({ beforeSha: 'a'.repeat(40), afterSha: 'b'.repeat(40), requestId });
check(compareInputs.mode === 'compare' && compareInputs.before === 'a'.repeat(40) && compareInputs.after === 'b'.repeat(40), 'compare-inputs', 'compare mode retains explicit before/after SHAs');

const cacheDispatchClient = {
  async apiJson(path) {
    if (path.endsWith('/repos/acme/demo')) return { default_branch: 'main' };
    if (path.endsWith('/commits/main')) return { sha: 'e'.repeat(40) };
    if (path.includes('/actions/workflows?')) return { workflows: [{ id: 77, path: '.github/workflows/diffmagic.yml' }] };
    throw new Error(path);
  }
};
const preparedCache = await prepareConsumerCacheDispatch(cacheDispatchClient, 'acme/demo', { requestId });
check(preparedCache.inputs.mode === 'cache' && !('before' in preparedCache.inputs) && !('after' in preparedCache.inputs), 'prepare-cache-only-dispatch', 'cache action prepares a cache-only dispatch for consumer workflow');

const cacheSession = buildPendingCacheSession({
  fullName: 'acme/demo',
  requestId,
  workflowId: 77,
  dispatchRef: 'main',
  dispatchRefSha: 'd'.repeat(40)
});
check(validateCacheSession(cacheSession)?.mode === 'cache', 'cache-session-valid', 'cache run has an independent resumable session');
check(validateCacheSession({ ...cacheSession, mode: 'compare' }) === null, 'cache-session-mode-guard', 'cache session rejects a comparison session');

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

try {
  correlateDispatchedRun({
    runs: realisticRuns,
    session: { ...session, workflowRunId: 10 },
    workflowId: 77,
    dispatchRef: 'main',
    dispatchRefSha,
    nowMs: Date.parse('2026-12-09T10:01:00Z')
  });
  check(false, 'correlate-no-persisted-id', 'fallback helper must not run with workflowRunId');
} catch (error) {
  check(/fallback-only/.test(error.message), 'correlate-no-persisted-id', error.message);
}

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

const trackingClient = {
  dispatchPosts: 0,
  listRunsCalls: 0,
  async apiJson(path) {
    if (path.includes('/actions/runs/404404')) {
      throw new Error('The requested GitHub resource was not found or is not accessible with this authorization.');
    }
    if (path.includes('/actions/runs/55')) {
      return { id: 55, status: 'in_progress', event: 'workflow_dispatch' };
    }
    if (path.includes('/actions/runs?')) {
      this.listRunsCalls += 1;
      return { workflow_runs: realisticRuns };
    }
    throw new Error(path);
  },
  async api(path, init = {}) {
    if (path.includes('/dispatches') && init.method === 'POST') {
      this.dispatchPosts += 1;
      throw new Error('dispatch should not run on refresh');
    }
    throw new Error(path);
  }
};

try {
  await resolveTrackedRun(trackingClient, {
    fullName: 'acme/demo',
    workflowRunId: 404404,
    requestId,
    dispatchedAt
  });
  check(false, 'persisted-404-fail-closed', '404 must not fall back to correlation');
} catch (error) {
  check(error.message === persistedWorkflowRunUnavailableMessage(404404), 'persisted-404-fail-closed', 'clear persisted 404 error');
}
check(trackingClient.listRunsCalls === 0, 'persisted-404-no-list', 'no workflow-runs list on persisted 404');

await resolveTrackedRun(trackingClient, {
  fullName: 'acme/demo',
  workflowRunId: 55,
  requestId,
  dispatchedAt
});
check(trackingClient.listRunsCalls === 0, 'persisted-fetch-no-list', 'direct persisted fetch does not list runs');
check(trackingClient.dispatchPosts === 0, 'refresh-no-dispatch', 'refresh never dispatches');

const dispatchFlowClient = {
  dispatchPosts: 0,
  savedSessions: [],
  prepared: {
    workflow: { id: 77 },
    ref: 'main',
    inputs: buildDispatchInputs({ beforeSha: 'a'.repeat(40), afterSha: 'b'.repeat(40), requestId })
  },
  async api(path, init = {}) {
    if (path.includes('/dispatches') && init.method === 'POST') {
      this.dispatchPosts += 1;
      return {
        status: 204,
        json: async () => {
          throw new Error('response body lost');
        }
      };
    }
    throw new Error(path);
  }
};

const pending = buildPendingDispatchSession({
  fullName: 'acme/demo',
  beforeSha: 'a'.repeat(40),
  afterSha: 'b'.repeat(40),
  requestId,
  workflowId: 77,
  dispatchRef: 'main',
  dispatchRefSha
});
dispatchFlowClient.savedSessions.push(pending);
let lostResponseError = null;
try {
  await postConsumerDispatch(dispatchFlowClient, 'acme/demo', dispatchFlowClient.prepared);
} catch (error) {
  lostResponseError = error;
}
check(dispatchFlowClient.dispatchPosts === 1, 'lost-response-single-post', 'dispatch POST happened once before lost response');
check(Boolean(lostResponseError?.dispatchAccepted), 'lost-response-accepted-flag', 'lost 204 response marks dispatchAccepted');

const reloadClient = {
  dispatchPosts: 0,
  listRunsCalls: 0,
  async apiJson(path) {
    if (path.includes('/actions/runs?')) {
      reloadClient.listRunsCalls += 1;
      return { workflow_runs: realisticRuns };
    }
    throw new Error(path);
  },
  async api(path) {
    if (path.includes('/dispatches')) reloadClient.dispatchPosts += 1;
    throw new Error('no second dispatch');
  }
};
await resolveTrackedRun(reloadClient, pending);
check(reloadClient.dispatchPosts === 0, 'reload-no-second-dispatch', 'reload/refresh path does not POST again');
check(reloadClient.listRunsCalls === 1, 'reload-correlates-pending', 'pending session refresh lists runs for correlation');

const refOk = await resolveDispatchRef({
  async apiJson(path) {
    if (path.endsWith('/repos/acme/demo')) return { default_branch: 'main' };
    throw new Error(path);
  }
}, 'acme/demo');
check(refOk.ref === 'main', 'dispatch-ref-default-branch', 'uses default branch ref');

const finalized = finalizeDispatchSession(pending, { workflowRunId: 909 });
check(finalized.workflowRunId === 909 && finalized.dispatchPending === false, 'finalize-session', 'clears dispatchPending after response');

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;