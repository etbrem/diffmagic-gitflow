import {
  artifactPrefixForRequest,
  buildDispatchInputs,
  createRequestId,
  matchDispatchedRun
} from './viewer-run.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const requestId = createRequestId();
check(/^dm[0-9a-f]{16}$/.test(requestId), 'request-id-shape', 'createRequestId returns dm + 16 hex chars');
check(artifactPrefixForRequest(requestId).startsWith('req-'), 'artifact-prefix', 'artifact prefix encodes request id');

const inputs = buildDispatchInputs({ beforeSha: 'a'.repeat(40), afterSha: 'b'.repeat(40), requestId });
check(inputs.request_id === requestId, 'dispatch-inputs', 'dispatch carries request_id');

const runs = [
  { id: 1, event: 'push', inputs: { request_id: requestId } },
  { id: 2, event: 'workflow_dispatch', inputs: { request_id: 'other' } },
  { id: 3, event: 'workflow_dispatch', inputs: { request_id: requestId } },
  { id: 4, event: 'workflow_dispatch', inputs: { request_id: requestId } }
];
const match = matchDispatchedRun(runs, requestId);
check(match?.id === 4, 'correlate-run', 'matches newest workflow_dispatch run with same request_id');

check(matchDispatchedRun(runs, 'missing') == null, 'no-latest-fallback', 'does not return unrelated runs');

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;