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
import {
  buildDiagnosticsIndex,
  buildOwnershipIndex,
  projectComponentSet,
  projectSemanticLocations
} from './viewer-semantics.mjs';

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

/**
 * Add the semantic projection to the validated report.
 *
 * The artifact schema is unchanged: this only enriches the in-memory report
 * with exact ranges, per-node targets, diagnostics and lookup indices. A
 * component keeps its legacy projection as `legacyLocations`; `locations`
 * becomes the semantic one so every existing consumer sees the exact ranges.
 */
function withSemantics(verified, files, components) {
  const nodeGroups = new Map();
  for (const group of verified.nodeGroups || []) {
    if (group?.component_id != null) nodeGroups.set(group.component_id, group);
  }
  const capped = (verified.components || []).slice(0, 20000);
  const componentSet = projectComponentSet(
    capped.map(component => ({
      ...component,
      changes: Array.isArray(component?.changes) ? component.changes.slice(0, 2000) : []
    })),
    [...nodeGroups.values()].map(group => ({
      ...group,
      nodes: Array.isArray(group.nodes) ? group.nodes.slice(0, 5000) : []
    })),
    files
  );
  components.forEach((component, index) => {
    const projection = componentSet.projections[index] || { locations: [], diagnostics: [] };
    component.legacyLocations = component.locations;
    component.locations = projection.locations;
    component.diagnostics = projection.diagnostics;
    const rawNodes = Array.isArray(nodeGroups.get(capped[index]?.component_id)?.nodes)
      ? nodeGroups.get(capped[index].component_id).nodes.slice(0, 5000)
      : [];
    component.nodeTargets = (component.nodes || []).map((node, nodeIndex) => {
      const rawNode = rawNodes[nodeIndex];
      const nodeProjection = rawNode
        ? projectSemanticLocations([], [rawNode], files)
        : { locations: [], diagnostics: [] };
      return { ...node, locations: nodeProjection.locations, diagnostics: nodeProjection.diagnostics };
    });
  });
  return {
    semantic: {
      locations: componentSet.locations,
      diagnostics: componentSet.diagnostics,
      ownership: buildOwnershipIndex(componentSet.locations),
      diagnosticsIndex: buildDiagnosticsIndex(componentSet.diagnostics)
    }
  };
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
    ...withSemantics(verified, files, components),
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
    ...withSemantics(verified, files, components),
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