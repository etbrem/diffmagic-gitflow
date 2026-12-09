import { SHA40 } from './viewer-config.mjs';

export function parseRepo(value) {
  const parts = String(value || '').trim().split('/');
  if (parts.length !== 2 || !parts.every(part => /^[A-Za-z0-9_.-]{1,100}$/.test(part))) {
    throw new Error('Enter a repository as OWNER/REPOSITORY.');
  }
  return `${parts[0]}/${parts[1]}`;
}

export function normalizeSha(value) {
  const sha = String(value || '').trim().toLowerCase();
  if (!SHA40.test(sha)) throw new Error('Enter a full 40-character commit SHA.');
  return sha;
}

export function encodeRepoPath(fullName) {
  const [owner, repo] = fullName.split('/');
  return `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
}

export function encodePath(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

export function createGitHubClient(token, options = {}) {
  const apiBase = options.apiBase || 'https://api.github.com';
  let activeToken = token;

  async function api(path, init = {}) {
    if (!activeToken) throw new Error('Your GitHub session has ended. Sign in again.');
    const response = await fetch(`${apiBase}${path}`, {
      ...init,
      redirect: 'follow',
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        Authorization: `Bearer ${activeToken}`,
        ...(init.headers || {})
      }
    });
    if (response.status === 401) {
      activeToken = '';
      options.onUnauthorized?.();
      throw new Error('GitHub rejected the session (401). Sign in again.');
    }
    return response;
  }

  async function apiJson(path, init = {}) {
    const response = await api(path, init);
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error(`GitHub returned an unreadable response (${response.status}).`);
    }
    if (!response.ok) {
      let message;
      if (response.status === 403) {
        message = 'GitHub denied access. Confirm the App is installed on this repository and your account can use it.';
      } else if (response.status === 404) {
        message = 'The requested GitHub resource was not found or is not accessible with this authorization.';
      } else {
        message = `GitHub API request failed (${response.status}).`;
      }
      const retryAfterSeconds = Number(response.headers.get('retry-after'));
      const resetSeconds = Number(response.headers.get('x-ratelimit-reset'));
      const remaining = response.headers.get('x-ratelimit-remaining');
      const rateLimited = response.status === 429 ||
        (response.status === 403 && (remaining === '0' || Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0));
      const error = new Error(message);
      error.status = response.status;
      error.rateLimited = rateLimited;
      if (Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0) {
        error.retryAfterMs = retryAfterSeconds * 1000;
      } else if (rateLimited && Number.isFinite(resetSeconds) && resetSeconds > 0) {
        error.retryAfterMs = Math.max(1000, resetSeconds * 1000 - Date.now() * 1);
      }
      throw error;
    }
    return data;
  }

  return {
    api,
    apiJson,
    clearToken: () => { activeToken = ''; },
    hasToken: () => Boolean(activeToken)
  };
}