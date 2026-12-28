/** HTTP client for Diffmagic Docker `serve` (no GitHub token). */
export async function probeLocalServer(apiBase = '') {
  const base = apiBase.replace(/\/$/, '');
  try {
    const response = await fetch(`${base}/api/config`, { credentials: 'same-origin' });
    if (!response.ok) return null;
    const payload = await response.json();
    return payload?.mode === 'local' ? { base, config: payload } : null;
  } catch {
    return null;
  }
}

export function createLocalServerClient(apiBase = '') {
  const base = apiBase.replace(/\/$/, '');
  return {
    isLocal: true,
    apiBase: base,
    clearToken() {},
    async localJson(path) {
      const response = await fetch(`${base}${path}`, { credentials: 'same-origin' });
      if (!response.ok) {
        throw new Error(`Local API failed (${response.status}) for ${path}`);
      }
      return response.json();
    },
    async localRunsPage(path) {
      const response = await fetch(`${base}${path}`, { credentials: 'same-origin' });
      if (!response.ok) {
        throw new Error(`Local API failed (${response.status}) for ${path}`);
      }
      const runs = await response.json();
      const total = Number.parseInt(response.headers.get('X-Total-Count') || '', 10);
      return {
        runs: Array.isArray(runs) ? runs : [],
        total: Number.isFinite(total) ? total : runs.length
      };
    },
    async localBytes(path) {
      const response = await fetch(`${base}${path}`, { credentials: 'same-origin' });
      if (!response.ok) {
        throw new Error(`Local download failed (${response.status}) for ${path}`);
      }
      return new Uint8Array(await response.arrayBuffer());
    },
    async postRun(body) {
      const response = await fetch(`${base}/api/runs`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || `POST /api/runs failed (${response.status})`);
      }
      return payload;
    },
    async deleteRun(runId) {
      const response = await fetch(`${base}/api/runs/${encodeURIComponent(runId)}`, {
        method: 'DELETE',
        credentials: 'same-origin'
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || `Delete run failed (${response.status})`);
      }
      return payload;
    },
    async fetchRunStatus(runId) {
      const response = await fetch(`${base}/api/runs/${encodeURIComponent(runId)}`, {
        credentials: 'same-origin'
      });
      if (!response.ok) {
        throw new Error(`Run status failed (${response.status})`);
      }
      return response.json();
    },
    async fetchLocalSource(runId, path, sha, sourceCache) {
      const key = `${runId}:${path}@${sha}`;
      if (sourceCache.has(key)) return sourceCache.get(key);
      const encodedPath = path.split('/').map(encodeURIComponent).join('/');
      const response = await fetch(
        `${base}/api/runs/${encodeURIComponent(runId)}/files/${encodedPath}?ref=${encodeURIComponent(sha)}`,
        { credentials: 'same-origin' }
      );
      if (response.status === 404) return null;
      if (!response.ok) {
        throw new Error(`Local source fetch failed (${response.status}).`);
      }
      const source = await response.text();
      sourceCache.set(key, source);
      return source;
    }
  };
}