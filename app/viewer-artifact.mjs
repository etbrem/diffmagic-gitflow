import { LIMITS, readBodyBounded, unzip } from './zip-guard.mjs';
import {
  collectComponentLines,
  getDiffFiles,
  projectComponents,
  verifyArtifact,
  verifyArtifactOffline
} from './viewer-core.mjs';
import { encodePath } from './viewer-github.mjs';
import { MAX_SOURCE_BYTES } from './viewer-config.mjs';

export async function parseZipBytes(zipBytes) {
  const entriesList = await unzip(zipBytes, {
    inflateRawStream: bytes => new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')),
    limits: LIMITS
  });
  const entries = new Map(entriesList.map(entry => [entry.name, entry.bytes]));
  if (entries.size !== entriesList.length) throw new Error('Artifact contains duplicate file names.');
  return { entries, entriesList };
}

export async function downloadArtifactZip(client, owner, repoName, artifactId) {
  let zipResponse;
  try {
    zipResponse = await client.api(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/actions/artifacts/${artifactId}/zip`);
  } catch (error) {
    if (error instanceof TypeError || /failed to fetch|network error|load failed/i.test(String(error?.message || error))) {
      throw new Error('The workflow run completed, but this browser could not fetch the artifact ZIP from GitHub’s redirected artifact storage (a browser CORS/network restriction). Use the “Open run” button, download the artifact ZIP from the Actions run, then open Load report and select that ZIP.');
    }
    throw error;
  }
  if (!zipResponse.ok) throw new Error(`Artifact download failed (${zipResponse.status}).`);
  return readBodyBounded(zipResponse.body, zipResponse.headers.get('content-length'), LIMITS.maxDownloadBytes);
}

export async function buildReportFromGithubArtifact({ zipBytes, entries, metadata, repository, run }) {
  const verified = await verifyArtifact({ zipBytes, entries, artifact: metadata, repository, run });
  const files = getDiffFiles(verified.precomputedDiffs);
  const components = projectComponents(verified.components, verified.nodeGroups, files);
  return {
    ...verified,
    files,
    components,
    allComponentLines: collectComponentLines(components),
    metadata
  };
}

export async function buildReportFromLocalZip({ zipBytes, entries, repositoryFullName }) {
  const verified = await verifyArtifactOffline({ zipBytes, entries, repositoryFullName });
  const files = getDiffFiles(verified.precomputedDiffs);
  const components = projectComponents(verified.components, verified.nodeGroups, files);
  return {
    ...verified,
    files,
    components,
    allComponentLines: collectComponentLines(components),
    metadata: { name: verified.manifest.artifact_name, source: 'local-zip' }
  };
}

export function decodeBase64Utf8(value) {
  const binary = atob(value.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export async function fetchSourceFile(client, repository, path, sha, sourceCache, options = {}) {
  const key = `${path}@${sha}`;
  if (sourceCache.has(key)) return sourceCache.get(key);
  if (typeof client?.fetchLocalSource === 'function' && options.runId) {
    return client.fetchLocalSource(options.runId, path, sha, sourceCache);
  }
  const owner = repository.owner.login;
  const repoName = repository.name;
  const response = await client.api(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/contents/${encodePath(path)}?ref=${encodeURIComponent(sha)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Unable to retrieve source at immutable revision (${response.status}).`);
  const data = await response.json();
  if (data.encoding !== 'base64' || typeof data.content !== 'string' || data.size > MAX_SOURCE_BYTES) {
    throw new Error('GitHub returned an unsupported or oversized source file.');
  }
  const source = decodeBase64Utf8(data.content);
  sourceCache.set(key, source);
  return source;
}