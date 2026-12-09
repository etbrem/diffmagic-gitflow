import { normalizeSha } from './viewer-github.mjs';

const BRANCH_RE = /^[A-Za-z0-9._/-]{1,255}$/;

/**
 * Resolve a branch name or commit SHA to an exact commit object.
 * @param {{ apiJson: (path: string) => Promise<object> }} client
 */
export async function resolveRevisionSelector(client, fullName, selector, label) {
  const raw = String(selector || '').trim();
  if (!raw) throw new Error(`Enter a ${label} branch name or commit SHA.`);
  if (/^[0-9a-fA-F]{40}$/.test(raw)) {
    const sha = normalizeSha(raw);
    const commit = await client.apiJson(`/repos/${encodeRepo(fullName)}/commits/${sha}`);
    return summarizeCommit(commit, sha, 'commit');
  }
  if (!BRANCH_RE.test(raw) || raw.startsWith('/') || raw.includes('..')) {
    throw new Error(`${label} selector is not a valid branch name or commit SHA.`);
  }
  const ref = encodeURIComponent(raw);
  const commit = await client.apiJson(`/repos/${encodeRepo(fullName)}/commits/${ref}`);
  const sha = normalizeSha(commit.sha);
  return summarizeCommit(commit, sha, 'branch', raw);
}

function encodeRepo(fullName) {
  const [owner, repo] = fullName.split('/');
  return `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
}

function summarizeCommit(commit, sha, kind, refName = '') {
  const message = commit?.commit?.message?.split('\n')[0] || '(no message)';
  return {
    sha,
    kind,
    refName: refName || sha,
    message,
    author: commit?.commit?.author?.date || commit?.author?.date || null
  };
}

export function assertDistinctRevisions(base, head) {
  if (base.sha === head.sha) {
    throw new Error('Before and after resolve to the same commit. Choose two different revisions.');
  }
}