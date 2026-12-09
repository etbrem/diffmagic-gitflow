import {
  ARTIFACT_PREFIX_RE,
  CENTRAL_SLUG,
  CENTRAL_WORKFLOW_SHA,
  CONSUMER_WORKFLOW_FILENAME,
  REQUEST_ID_RE,
  RUN_SESSION_STORAGE_KEY
} from './viewer-config.mjs';
import { encodeRepoPath } from './viewer-github.mjs';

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

export function buildDispatchInputs({ beforeSha, afterSha, requestId }) {
  if (!REQUEST_ID_RE.test(requestId)) throw new Error('Invalid correlation request ID.');
  return {
    before: beforeSha,
    after: afterSha,
    request_id: requestId
  };
}

/**
 * Correlate a workflow_dispatch run by unique request_id input, never "latest on branch".
 */
export function matchDispatchedRun(runs, requestId) {
  const matches = [];
  for (const run of runs || []) {
    if (run.event !== 'workflow_dispatch') continue;
    const inputs = run.inputs || {};
    const value = inputs.request_id ?? inputs.requestId;
    if (value === requestId) matches.push(run);
  }
  if (matches.length > 1) {
    matches.sort((a, b) => Number(b.id) - Number(a.id));
  }
  return matches[0] || null;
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

export async function dispatchConsumerWorkflow(client, fullName, { beforeSha, afterSha, requestId }) {
  const workflow = await findWorkflowByFilename(client, fullName, CONSUMER_WORKFLOW_FILENAME);
  const inputs = buildDispatchInputs({ beforeSha, afterSha, requestId });
  const ref = afterSha;
  const response = await client.api(`/repos/${encodeRepoPath(fullName)}/actions/workflows/${workflow.id}/dispatches`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref, inputs })
  });
  if (response.status === 403) {
    throw new Error('GitHub refused workflow dispatch (403). The signed-in App token needs Actions write on this repository, or dispatch must be triggered another way.');
  }
  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      detail = body?.message ? `: ${body.message}` : '';
    } catch {
      // ignore
    }
    throw new Error(`Workflow dispatch failed (${response.status})${detail}`);
  }
  return { workflow, inputs, ref };
}

export async function listRecentDispatchRuns(client, fullName, createdAfterIso) {
  const slug = encodeRepoPath(fullName);
  const q = new URLSearchParams({ event: 'workflow_dispatch', per_page: '30' });
  if (createdAfterIso) q.set('created', `>=${createdAfterIso}`);
  const page = await client.apiJson(`/repos/${slug}/actions/runs?${q}`);
  return page.workflow_runs || [];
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