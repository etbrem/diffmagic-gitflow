import { SHA40 } from './viewer-config.mjs';

export function parseRepo(value) {
  const parts = String(value || '').trim().split('/');
  if (parts.length !== 2 || !parts.every(part => /^[A-Za-z0-9_.-]{1,100}$/.test(part))) {
    throw new Error('Enter a repository as OWNER/REPOSITORY.');
  }
  return parts[0] + '/' + parts[1];
}

export function normalizeSha(value) {
  const sha = String(value || '').trim().toLowerCase();
  if (!SHA40.test(sha)) throw new Error('Enter a full 40-character commit SHA.');
  return sha;
}

export function encodeRepoPath(fullName) {
  const [owner, repo] = fullName.split('/');
  return encodeURIComponent(owner) + '/' + encodeURIComponent(repo);
}

export function encodePath(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

function base64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function stableIdempotencyKey(method, url, body) {
  const text = method + '\n' + url + '\n' + (typeof body === 'string' ? body : '');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return base64Url(new Uint8Array(digest));
}

export function createGitHubClient(token, options = {}) {
  const apiBase = options.apiBase || (options.bff ? '/api/github' : 'https://api.github.com');
  const bff = options.bff === true;
  let activeToken = token || '';

  async function api(path, init = {}) {
    if (!bff && !activeToken) throw new Error('Your GitHub session has ended. Sign in again.');
    const method = String(init.method || 'GET').toUpperCase();
    const url = apiBase + path;
    const headers = new Headers({
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    });
    if (!bff) headers.set('Authorization', 'Bearer ' + activeToken);
    if (init.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));

    if (bff && method !== 'GET' && method !== 'HEAD') {
      headers.set('X-CSRF-Token', options.csrfToken || '');
      headers.set('Idempotency-Key', await stableIdempotencyKey(method, url, init.body));
    }

    const response = await fetch(url, {
      ...init,
      method,
      redirect: 'follow',
      credentials: bff ? 'same-origin' : 'omit',
      headers
    });
    if (response.status === 401) {
      if (!bff) activeToken = '';
      options.onUnauthorized?.();
      throw new Error('GitHub session is no longer valid (401). Sign in again.');
    }
    return response;
  }

  async function apiJson(path, init = {}) {
    const response = await api(path, init);
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error('GitHub returned an unreadable response (' + response.status + ').');
    }
    if (!response.ok) {
      if (typeof data?.error === 'string') {
        throw new Error('Viewer request failed (' + response.status + '): ' + data.error.replace(/_/g, ' ') + '.');
      }
      if (response.status === 403) {
        throw new Error('GitHub denied access. Confirm the App is installed on this repository and your account can use it.');
      }
      if (response.status === 404) {
        throw new Error('The requested GitHub resource was not found or is not accessible with this authorization.');
      }
      const detail = typeof data?.message === 'string' ? ': ' + data.message : '';
      throw new Error('GitHub API request failed (' + response.status + ')' + detail + '.');
    }
    return data;
  }

  return {
    api,
    apiJson,
    clearToken: () => { activeToken = ''; },
    hasToken: () => bff || Boolean(activeToken)
  };
}
