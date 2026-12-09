import {
  ARTIFACT_PREFIX_RE,
  CENTRAL_SLUG,
  CENTRAL_WORKFLOW_SHA,
  CACHE_SESSION_STORAGE_KEY,
  CONSUMER_WORKFLOW_FILENAME,
  REQUEST_ID_RE,
  RUN_SESSION_STORAGE_KEY
} from './viewer-config.mjs?v=22d84a0417aa8adf1b68e976587194b430af2d80';
import { encodeRepoPath } from './viewer-github.mjs';

export const RUN_TITLE_PREFIX = 'diffmagic-req-';
export const DEFAULT_CORRELATION_TIMEOUT_MS = 15 * 60 * 1000;
export const DEFAULT_CORRELATION_POLL_INITIAL_MS = 1000;
export const DEFAULT_CORRELATION_POLL_MAX_MS = 10000;
export const DEFAULT_RUN_TRACKING_TIMEOUT_MS = 60 * 60 * 1000;
export const DEFAULT_RUN_STATUS_POLL_MS = 5000;

export function createRequestId() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const suffix = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
  return `dm${suffix}`;
}

export function artifactPrefixForRequest(requestId) {
  const normalized = `req-${requestId}`.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 32);
  if (!ARTIFACT_PREFIX_RE.test(normalized)) {
    throw new Error('Generated artifact prefix is invalid.');
  }
  return normalized;
}

export function buildDispatchInputs({ beforeSha, afterSha, requestId, mode = 'compare' }) {
  if (!REQUEST_ID_RE.test(requestId)) throw new Error('Invalid correlation request ID.');
  if (!['cache', 'compare'].includes(mode)) throw new Error('Invalid Diffmagic workflow mode.');
  const inputs = { mode, request_id: requestId };
  if (mode === 'compare') {
    if (!beforeSha || !afterSha) throw new Error('Compare mode requires before and after commit SHAs.');
    inputs.before = beforeSha;
    inputs.after = afterSha;
  }
  return inputs;
}

export function expectedRunTitle(requestId) {
  return `${RUN_TITLE_PREFIX}${requestId}`;
}

function runLabel(run) {
  return `${run.display_title || ''}\n${run.name || ''}`;
}

/**
 * Correlate a workflow_dispatch run without relying on workflow-runs list inputs (not returned by GitHub).
 */
export function persistedWorkflowRunUnavailableMessage(runId) {
  return `Persisted workflow run ${runId} is not available (missing or inaccessible). Cancel the run session and dispatch again; refresh will not search for a different run.`;
}

export function correlateDispatchedRun({
  runs,
  session,
  workflowId,
  dispatchRef,
  dispatchRefSha = '',
  nowMs = Date.now()
}) {
  const timeoutMs = session.correlationTimeoutMs || DEFAULT_CORRELATION_TIMEOUT_MS;
  const dispatchedAtMs = Date.parse(session.dispatchedAt);
  const correlationStartedAtMs = Date.parse(session.correlationStartedAt || session.dispatchedAt);
  if (Number.isFinite(correlationStartedAtMs) && nowMs - correlationStartedAtMs > timeoutMs) {
    const error = new Error(`Timed out waiting for workflow run (${Math.round(timeoutMs / 60000)} minutes). Refresh to retry discovery; the saved dispatch will not be repeated.`);
    error.code = 'RUN_DISCOVERY_TIMEOUT';
    throw error;
  }

  if (session.workflowRunId) {
    throw new Error('correlateDispatchedRun is fallback-only and must not run when workflowRunId is set.');
  }

  const marker = expectedRunTitle(session.requestId);
  const refSha = String(dispatchRefSha || session.dispatchRefSha || '').toLowerCase();
  const candidates = (runs || []).filter(run => {
    if (run.event !== 'workflow_dispatch') return false;
    if (workflowId && Number(run.workflow_id) !== Number(workflowId)) return false;
    if (dispatchRef) {
      if (!run.head_branch || run.head_branch !== dispatchRef) return false;
    }
    if (refSha) {
      const runHead = String(run.head_sha || '').toLowerCase();
      if (!runHead || runHead !== refSha) return false;
    }
    const createdMs = Date.parse(run.created_at);
    if (!Number.isFinite(dispatchedAtMs) || !Number.isFinite(createdMs) || createdMs < dispatchedAtMs - 10_000) {
      return false;
    }
    return runLabel(run).includes(marker);
  });

  if (candidates.length > 1) {
    throw new Error(`Multiple workflow runs matched request ${session.requestId}. Resolve the ambiguity before continuing.`);
  }
  if (candidates.length === 1) return { run: candidates[0], method: 'run-title-fallback' };
  return { run: null, method: 'pending' };
}

export function parseDispatchResponse(response, body) {
  if (response.status === 200 && body && body.workflow_run_id != null) {
    const workflowRunId = Number(body.workflow_run_id);
    if (!Number.isSafeInteger(workflowRunId) || workflowRunId <= 0) {
      throw new Error('Dispatch response contained an invalid workflow_run_id.');
    }
    return { workflowRunId, runUrl: body.run_url || null, htmlUrl: body.html_url || null };
  }
  if (response.status === 204) return { workflowRunId: null, runUrl: null, htmlUrl: null };
  return null;
}

export async function findWorkflowByFilename(client, fullName, filename) {
  const workflows = await client.apiJson(`/repos/${encodeRepoPath(fullName)}/actions/workflows?per_page=100`);
  const basename = filename.replace(/\.ya?ml$/i, '');
  const hit = (workflows.workflows || []).find(item => {
    const path = item.path || '';
    return path.endsWith(`/${filename}`) || path.endsWith(`/${basename}.yml`) || path.endsWith(`/${basename}.yaml`);
  });
  if (!hit) throw new Error(`Workflow ${filename} was not found in ${fullName}. Install it before dispatching.`);
  return hit;
}

export async function resolveDispatchRef(client, fullName, preferredRef = '') {
  const repository = await client.apiJson(`/repos/${encodeRepoPath(fullName)}`);
  const ref = String(preferredRef || repository.default_branch || '').trim();
  if (!ref) throw new Error('Could not determine a dispatch branch or tag for this repository.');
  if (/^[0-9a-f]{40}$/i.test(ref)) {
    throw new Error('Dispatch ref must be a branch or tag that contains the workflow file, not a commit SHA.');
  }
  if (!/^[A-Za-z0-9._/-]+$/.test(ref) || ref.startsWith('/') || ref.includes('..')) {
    throw new Error('Dispatch ref is not a valid branch or tag name.');
  }
  return { repository, ref };
}

export async function resolveDispatchRefHeadSha(client, fullName, ref) {
  const slug = encodeRepoPath(fullName);
  const commit = await client.apiJson(`/repos/${slug}/commits/${encodeURIComponent(ref)}`);
  const sha = String(commit.sha || '').toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('Could not resolve the dispatch ref to a commit SHA.');
  return sha;
}

export const DISPATCH_UNCERTAIN_RECOVERY_HINT =
  'Use Refresh / resume polling to correlate this request, or Cancel run session before dispatching again.';

export function isExplicitDispatchFailure(error) {
  const message = String(error?.message || '');
  return /Workflow dispatch failed|refused workflow dispatch|invalid workflow_run_id/i.test(message);
}

export function buildPendingDispatchSession({
  fullName,
  beforeSha,
  afterSha,
  requestId,
  workflowId,
  dispatchRef,
  dispatchRefSha,
  dispatchedAt = new Date().toISOString()
}) {
  return {
    fullName,
    beforeSha,
    afterSha,
    requestId,
    dispatched: true,
    dispatchPending: true,
    dispatchedAt,
    workflowRunId: null,
    workflowId,
    dispatchRef,
    dispatchRefSha,
    correlationStartedAt: dispatchedAt
  };
}

export function finalizeDispatchSession(pendingSession, postResult) {
  return {
    ...pendingSession,
    dispatchPending: false,
    workflowRunId: postResult.workflowRunId || null,
    workflowRunUrl: postResult.htmlUrl || null,
    workflowRunIdSource: postResult.workflowRunId ? 'dispatch-response' : null
  };
}

export async function prepareConsumerDispatch(client, fullName, { beforeSha, afterSha, requestId, mode = 'compare', dispatchRef = '' }) {
  const { repository, ref } = await resolveDispatchRef(client, fullName, dispatchRef);
  const dispatchRefSha = await resolveDispatchRefHeadSha(client, fullName, ref);
  const workflow = await findWorkflowByFilename(client, fullName, CONSUMER_WORKFLOW_FILENAME);
  const inputs = buildDispatchInputs({ beforeSha, afterSha, requestId, mode });
  return { repository, ref, dispatchRefSha, workflow, inputs };
}

export async function prepareConsumerCacheDispatch(client, fullName, { requestId, dispatchRef = '' }) {
  return prepareConsumerDispatch(client, fullName, { requestId, mode: 'cache', dispatchRef });
}

export function buildPendingCacheSession({ fullName, requestId, workflowId, dispatchRef, dispatchRefSha, dispatchedAt = new Date().toISOString() }) {
  return {
    fullName,
    requestId,
    mode: 'cache',
    dispatched: true,
    dispatchPending: true,
    dispatchedAt,
    workflowRunId: null,
    workflowId,
    dispatchRef,
    dispatchRefSha
  };
}

export function saveCacheSession(session) {
  sessionStorage.setItem(CACHE_SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function loadCacheSession() {
  try {
    const raw = sessionStorage.getItem(CACHE_SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearCacheSession() {
  sessionStorage.removeItem(CACHE_SESSION_STORAGE_KEY);
}

export function validateCacheSession(session) {
  if (!session || typeof session !== 'object') return null;
  if (session.mode !== 'cache' || !session.requestId || !REQUEST_ID_RE.test(session.requestId)) return null;
  if (!session.fullName || typeof session.fullName !== 'string' || !session.dispatchedAt) return null;
  return session;
}

export async function postConsumerDispatch(client, fullName, prepared) {
  const response = await client.api(
    `/repos/${encodeRepoPath(fullName)}/actions/workflows/${prepared.workflow.id}/dispatches`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref: prepared.ref, inputs: prepared.inputs })
    }
  );
  let body = {};
  try {
    body = await response.json();
  } catch (error) {
    if (response.status === 200 || response.status === 204) {
      const lost = new Error(`Workflow dispatch response could not be read: ${error.message}`);
      lost.dispatchAccepted = true;
      throw lost;
    }
    body = {};
  }
  if (response.status === 403) {
    throw new Error('GitHub refused workflow dispatch (403). The signed-in token needs Actions write on this repository.');
  }
  const parsed = parseDispatchResponse(response, body);
  if (!parsed) {
    const detail = body?.message ? `: ${body.message}` : '';
    throw new Error(`Workflow dispatch failed (${response.status})${detail}`);
  }
  return parsed;
}

export async function dispatchConsumerWorkflow(client, fullName, options) {
  const prepared = await prepareConsumerDispatch(client, fullName, options);
  const posted = await postConsumerDispatch(client, fullName, prepared);
  return { ...prepared, ...posted };
}

export async function fetchWorkflowRun(client, fullName, runId, { signal } = {}) {
  return client.apiJson(`/repos/${encodeRepoPath(fullName)}/actions/runs/${encodeURIComponent(String(runId))}`, { signal });
}

export async function listRecentDispatchRuns(client, fullName, createdAfterIso, workflowId, { signal } = {}) {
  const slug = encodeRepoPath(fullName);
  const q = new URLSearchParams({ event: 'workflow_dispatch', per_page: '100' });
  if (createdAfterIso) q.set('created', `>=${createdAfterIso}`);
  const endpoint = workflowId
    ? `/repos/${slug}/actions/workflows/${encodeURIComponent(String(workflowId))}/runs`
    : `/repos/${slug}/actions/runs`;
  const page = await client.apiJson(`${endpoint}?${q}`, { signal });
  return page.workflow_runs || [];
}

export async function resolveTrackedRun(client, session, { signal, nowMs = Date.now() } = {}) {
  if (session.workflowRunId) {
    try {
      const run = await fetchWorkflowRun(client, session.fullName, session.workflowRunId, { signal });
      return { run, method: 'persisted-run-id', runs: [run] };
    } catch (error) {
      if (String(error.message).includes('not found')) {
        if (session.workflowRunIdSource === 'dispatch-response') {
          error.runNotIndexed = true;
          error.retryAfterMs = error.retryAfterMs || 1000;
          throw error;
        }
        throw new Error(persistedWorkflowRunUnavailableMessage(session.workflowRunId));
      }
      throw error;
    }
  }
  const runs = await listRecentDispatchRuns(client, session.fullName, session.dispatchedAt, session.workflowId, { signal });
  const { run, method } = correlateDispatchedRun({
    runs,
    session,
    workflowId: session.workflowId,
    dispatchRef: session.dispatchRef,
    dispatchRefSha: session.dispatchRefSha,
    nowMs
  });
  return { run, method, runs };
}

function throwIfAborted(signal) {
  if (!signal?.aborted) return;
  const error = new Error('Run tracking was cancelled.');
  error.name = 'AbortError';
  throw error;
}

function waitForDelay(ms, signal) {
  throwIfAborted(signal);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(done, ms);
    function done() {
      signal?.removeEventListener('abort', abort);
      resolve();
    }
    function abort() {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      const error = new Error('Run tracking was cancelled.');
      error.name = 'AbortError';
      reject(error);
    }
    signal?.addEventListener('abort', abort, { once: true });
  });
}

export function isRetryableGithubError(error) {
  const status = Number(error?.status);
  return error?.rateLimited === true || error?.runNotIndexed === true || status === 429 || status >= 500 || error?.name === 'TypeError';
}

/**
 * Poll only for run discovery. A successful dispatch is never repeated here.
 * The request marker, workflow, event, ref, SHA and dispatch timestamp remain
 * the correlation constraints on every attempt.
 */
export async function waitForTrackedRun(client, session, options = {}) {
  const signal = options.signal;
  const now = options.now || Date.now;
  const sleep = options.sleep || waitForDelay;
  const timeoutMs = options.timeoutMs ?? session.correlationTimeoutMs ?? DEFAULT_CORRELATION_TIMEOUT_MS;
  const startedAtMs = Date.parse(session.correlationStartedAt || session.dispatchedAt);
  if (!Number.isFinite(startedAtMs)) throw new Error('The saved dispatch timestamp is invalid.');
  let retryStartedAtMs = now();
  let intervalMs = options.initialIntervalMs ?? DEFAULT_CORRELATION_POLL_INITIAL_MS;
  const maxIntervalMs = options.maxIntervalMs ?? DEFAULT_CORRELATION_POLL_MAX_MS;
  let lastRetryableError = null;
  while (true) {
    throwIfAborted(signal);
    const remainingMs = session.workflowRunId
      ? timeoutMs - (now() - retryStartedAtMs)
      : startedAtMs + timeoutMs - now();
    if (remainingMs <= 0) {
      const error = session.workflowRunId
        ? new Error(`Timed out retrieving saved workflow run ${session.workflowRunId}${lastRetryableError ? `; last GitHub error: ${lastRetryableError.message}` : ''}. The run ID remains saved; refresh to retry.`)
        : new Error(`Timed out waiting for workflow run (${Math.round(timeoutMs / 60000)} minutes)${lastRetryableError ? `; last GitHub error: ${lastRetryableError.message}` : ''}. Refresh to retry discovery; the saved dispatch will not be repeated.`);
      error.code = session.workflowRunId ? 'RUN_LOOKUP_TIMEOUT' : 'RUN_DISCOVERY_TIMEOUT';
      throw error;
    }
    try {
      const result = await resolveTrackedRun(client, session, { signal, nowMs: now() });
      if (result.run) return result;
    } catch (error) {
      if (!isRetryableGithubError(error)) throw error;
      lastRetryableError = error;
    }
    const delayMs = Math.min(lastRetryableError?.retryAfterMs || intervalMs, remainingMs);
    await sleep(delayMs, signal);
    intervalMs = Math.min(maxIntervalMs, Math.max(intervalMs + 1, Math.ceil(intervalMs * 1.7)));
  }
}

/** Continue polling an already-discovered run independently until it completes. */
export async function waitForRunCompletion(client, session, initialRun, options = {}) {
  const signal = options.signal;
  const now = options.now || Date.now;
  const sleep = options.sleep || waitForDelay;
  const timeoutMs = options.timeoutMs ?? DEFAULT_RUN_TRACKING_TIMEOUT_MS;
  const startedAtMs = now();
  const pollIntervalMs = options.pollIntervalMs ?? DEFAULT_RUN_STATUS_POLL_MS;
  let run = initialRun;
  let lastRetryableError = null;
  while (run.status !== 'completed') {
    throwIfAborted(signal);
    if (now() - startedAtMs >= timeoutMs) {
      throw new Error(`Stopped automatic status tracking after ${Math.round(timeoutMs / 60000)} minutes. Run ${run.id} remains saved; use Refresh to resume.`);
    }
    await sleep(lastRetryableError?.retryAfterMs || pollIntervalMs, signal);
    try {
      run = await fetchWorkflowRun(client, session.fullName, session.workflowRunId, { signal });
      lastRetryableError = null;
      options.onUpdate?.(run);
    } catch (error) {
      if (!isRetryableGithubError(error)) throw error;
      lastRetryableError = error;
    }
  }
  return run;
}

export function saveRunSession(session) {
  sessionStorage.setItem(RUN_SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function loadRunSession() {
  try {
    const raw = sessionStorage.getItem(RUN_SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearRunSession() {
  sessionStorage.removeItem(RUN_SESSION_STORAGE_KEY);
}

export function validateRunSession(session) {
  if (!session || typeof session !== 'object') return null;
  if (!session.requestId || !REQUEST_ID_RE.test(session.requestId)) return null;
  if (!session.fullName || typeof session.fullName !== 'string') return null;
  if (!session.beforeSha || !session.afterSha) return null;
  if (session.dispatched && !session.dispatchedAt) return null;
  return session;
}

export const CENTRAL_PIN_DISPLAY = `${CENTRAL_SLUG}/.github/workflows/run-diffmagic.yml@${CENTRAL_WORKFLOW_SHA}`;