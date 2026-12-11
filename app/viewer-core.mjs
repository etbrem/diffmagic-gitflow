const SHA = /^[0-9a-f]{40}$/;
const HASH = /^[0-9a-f]{64}$/;
const LABELS = { add: 'Addition', delete: 'Deletion', rename: 'Rename', modify: 'Modification' };
const assert = (ok, message) => { if (!ok) throw new Error(message); };

export function safeRelativePath(path) {
  if (typeof path !== 'string' || !path || path.length > 1024 || path.startsWith('/') || path.includes('\\') || path.includes('\0')) return false;
  return !path.split('/').some(part => !part || part === '.' || part === '..');
}

export function parsePosition(value) {
  const m = typeof value === 'string' && value.length <= 80 ? /^(\d+):(\d+)-(?:([0-9]+):)?(\d+)$/.exec(value) : null;
  if (!m) return null;
  const startLine = Number(m[1]), startColumn = Number(m[2]), endLine = m[3] ? Number(m[3]) : Number(m[1]), endColumn = Number(m[4]);
  if (![startLine, startColumn, endLine, endColumn].every(Number.isSafeInteger) || startLine < 1 || endLine < startLine || startColumn < 0 || endColumn < 0 || (endLine === startLine && endColumn <= startColumn)) return null;
  return { startLine, startColumn, endLine, endColumn };
}

export async function sha256Hex(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function json(entries, name) {
  const bytes = entries.get(name);
  assert(bytes instanceof Uint8Array, `Missing required file: ${name}`);
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { throw new Error(`Invalid UTF-8 JSON: ${name}`); }
}

export async function verifyArtifact({ zipBytes, entries, artifact, repository, run }) {
  assert(artifact && Number.isSafeInteger(Number(artifact.id)), 'Artifact metadata has no valid ID.');
  assert(artifact.expired !== true, 'Artifact has expired.');
  assert(Number(artifact.workflow_run?.id) === Number(run.id), 'Artifact does not belong to this workflow run.');
  assert(Number(artifact.workflow_run?.repository_id) === Number(repository.id), 'Artifact repository identity mismatch.');
  if (artifact.workflow_run.head_sha) assert(artifact.workflow_run.head_sha === run.head_sha, 'Artifact workflow head SHA mismatch.');
  assert(run && Number(run.id) > 0 && SHA.test(run.head_sha || ''), 'Workflow run metadata is invalid.');
  assert(Number(artifact.size_in_bytes) === zipBytes.byteLength, 'ZIP size does not match GitHub artifact metadata.');
  if (typeof artifact.digest === 'string' && artifact.digest.startsWith('sha256:'))
    assert(await sha256Hex(zipBytes) === artifact.digest.slice(7), 'ZIP digest does not match GitHub artifact metadata.');

  const manifest = json(entries, 'manifest.json');
  assert(manifest?.schema_version === 2, 'Unsupported or malformed manifest schema version.');
  assert(manifest.artifact_name === artifact.name, 'Manifest artifact name mismatch.');
  const refs = manifest.input_references;
  assert(refs?.source_repository?.toLowerCase() === repository.full_name?.toLowerCase(), 'Manifest repository mismatch.');
  assert(SHA.test(refs.before_sha || '') && SHA.test(refs.after_sha || ''), 'Manifest comparison revisions are invalid.');
  if (run && SHA.test(run.head_sha || '')) {
    const after = refs.after_sha.toLowerCase();
    const head = run.head_sha.toLowerCase();
    if (run.event === 'workflow_dispatch') {
      // Dispatch head_sha is the ref tip; compared revisions are carried in the manifest.
      const gitflow = String(manifest.source_revisions?.gitflow_commit || '').toLowerCase();
      assert(gitflow === after || gitflow === head, 'Manifest source revision identity mismatch.');
    } else {
      assert(head === after, 'Manifest after revision does not match the workflow run head SHA.');
      const gitflow = String(manifest.source_revisions?.gitflow_commit || '').toLowerCase();
      assert(gitflow === after || gitflow === head, 'Manifest source revision identity mismatch.');
    }
  }
  assert(manifest.identity?.algorithm === 'sha256', 'Unsupported input identity algorithm.');
  assert(Number.isSafeInteger(refs.statistics?.changed_paths) && refs.statistics.changed_paths >= 0 && refs.statistics.changed_paths <= 5000, 'Manifest changed-path count is invalid.');

  const sums = manifest.file_checksums_sha256;
  assert(sums && typeof sums === 'object' && !Array.isArray(sums), 'Manifest checksum map is missing.');
  const names = Object.keys(sums).sort();
  const actual = [...entries.keys()].filter(name => name !== 'manifest.json').sort();
  assert(names.length > 0 && names.length === actual.length && names.every((name, i) => name === actual[i]), 'Artifact files do not match manifest checksum list.');
  for (const name of names) {
    assert(safeRelativePath(name), `Unsafe artifact path: ${name}`);
    assert(HASH.test(sums[name] || ''), `Invalid SHA-256 checksum: ${name}`);
    assert(await sha256Hex(entries.get(name)) === sums[name], `SHA-256 checksum mismatch: ${name}`);
  }
  const patchHash = sums['input-diff.patch'];
  assert(patchHash && manifest.identity.full_hash === patchHash && manifest.identity.short_hash === patchHash.slice(0, 16), 'Input diff identity does not match its checksum.');
  return parseVerifiedOutputs(entries, manifest);
}

export async function verifyArtifactOffline({ zipBytes, entries, repositoryFullName }) {
  assert(zipBytes && zipBytes.byteLength > 0, 'ZIP payload is empty.');
  const manifest = json(entries, 'manifest.json');
  assert(manifest?.schema_version === 2, 'Unsupported or malformed manifest schema version.');
  if (repositoryFullName) {
    const refs = manifest.input_references;
    assert(refs?.source_repository?.toLowerCase() === repositoryFullName.toLowerCase(), 'Manifest repository mismatch.');
  }
  const sums = manifest.file_checksums_sha256;
  assert(sums && typeof sums === 'object' && !Array.isArray(sums), 'Manifest checksum map is missing.');
  const names = Object.keys(sums).sort();
  const actual = [...entries.keys()].filter(name => name !== 'manifest.json').sort();
  assert(names.length > 0 && names.length === actual.length && names.every((name, i) => name === actual[i]), 'Artifact files do not match manifest checksum list.');
  for (const name of names) {
    assert(safeRelativePath(name), `Unsafe artifact path: ${name}`);
    assert(HASH.test(sums[name] || ''), `Invalid SHA-256 checksum: ${name}`);
    assert(await sha256Hex(entries.get(name)) === sums[name], `SHA-256 checksum mismatch: ${name}`);
  }
  return parseVerifiedOutputs(entries, manifest);
}

function readOptionalText(entries, name) {
  if (!entries.has(name)) return '';
  return new TextDecoder('utf-8', { fatal: true }).decode(entries.get(name));
}

export function summarizeResultText(resultText) {
  const text = typeof resultText === 'string' ? resultText : '';
  let novelCount = 0;
  let unchangedCount = 0;
  for (const line of text.split(/\r?\n/)) {
    if (/\bNovel\b/.test(line)) novelCount += 1;
    if (/\bUnchanged\b/.test(line)) unchangedCount += 1;
  }
  return {
    novelCount,
    unchangedCount,
    lineCount: text ? text.split(/\r?\n/).length : 0,
    preview: text.slice(0, 4000)
  };
}

function parseVerifiedOutputs(entries, manifest) {
  const components = json(entries, 'outputs/diff_components.json');
  const nodes = json(entries, 'outputs/diff_nodes.json');
  const diffs = json(entries, 'outputs/precomputed_diffs.json');
  assert(Array.isArray(components?.diff_components) && components.diff_components.length <= 20000, 'Invalid semantic component output.');
  assert(Array.isArray(nodes?.diff_components), 'Invalid semantic node output.');
  assert(diffs && typeof diffs === 'object' && !Array.isArray(diffs), 'Invalid precomputed diff output.');
  const resultText = readOptionalText(entries, 'outputs/result.txt');
  return {
    manifest, components: components.diff_components, nodeGroups: nodes.diff_components, precomputedDiffs: diffs,
    resultText,
    resultSummary: summarizeResultText(resultText),
    provenance: entries.has('provenance.txt') ? new TextDecoder().decode(entries.get('provenance.txt')) : '',
    patch: entries.has('input-diff.patch') ? new TextDecoder().decode(entries.get('input-diff.patch')) : ''
  };
}

export function getDiffFiles(diffs) {
  return Object.entries(diffs || {}).flatMap(([key, diff]) => {
    const i = key.indexOf('+'), path = key.slice(i + 1);
    return i > 0 && safeRelativePath(path) && Array.isArray(diff?.hunks) ? [{ id: key, path, status: key.slice(0, i), diff }] : [];
  });
}

function filePath(name, files) {
  if (typeof name !== 'string') return null;
  const found = files.filter(file => file.path === name || file.path.endsWith('/' + name));
  return found.length === 1 ? found[0].path : null;
}

function loc(side, file, position) {
  const parsed = parsePosition(position);
  return parsed ? { side, file, ...parsed } : null;
}

export function projectComponents(raw, rawNodes, files) {
  const groups = new Map((rawNodes || []).map(group => [group.component_id, group]));
  return (raw || []).slice(0, 20000).map((item, i) => {
    const kind = ['add', 'delete', 'rename', 'modify'].includes(item.component_kind) ? item.component_kind : 'other';
    const changes = Array.isArray(item.changes) ? item.changes.slice(0, 2000) : [];
    const locations = [], nodes = Array.isArray(groups.get(item.component_id)?.nodes) ? groups.get(item.component_id).nodes.slice(0, 5000) : [];
    for (const change of changes) {
      const side = change.kind === 'Removal' ? 'before' : change.kind === 'Addition' ? 'after' : null;
      if (!side) continue;
      for (const endpoint of [change.from, change.to]) {
        if (typeof endpoint?.file !== 'string') continue;
        const range = loc(side, filePath(endpoint.file, files), endpoint.position);
        if (range) locations.push(range);
      }
    }
    for (const node of nodes) {
      const side = node.kind === 'Removal' ? 'before' : node.kind === 'Addition' ? 'after' : null;
      if (!side || typeof node.file !== 'string') continue;
      const range = loc(side, filePath(node.file, files), node.position);
      if (range) locations.push(range);
    }
    return {
      ref: `cmp-${String(i + 1).padStart(6, '0')}`, kind, changeLabel: LABELS[kind] || 'Other change',
      name: typeof item.component_name === 'string' ? item.component_name.slice(0, 300) : `Component ${i + 1}`,
      changeCount: changes.length, locations,
      nodes: nodes.map(node => ({ type: String(node.type || 'Program element').slice(0, 120), file: String(node.file || '').slice(0, 1024), position: String(node.position || '').slice(0, 80), kind: String(node.kind || 'Unknown') }))
    };
  });
}

export function collectComponentLines(components) {
  const map = new Map();
  for (const component of components || []) for (const loc of component.locations || []) {
    if (!loc.file) continue;
    const key = `${loc.file}\0${loc.side}`;
    if (!map.has(key)) map.set(key, new Set());
    for (let n = loc.startLine; n <= Math.min(loc.endLine, loc.startLine + 2000); n++) map.get(key).add(n);
  }
  return map;
}

export function classifyDiffLine(line, selected, allLines, file) {
  if (line.type !== 'Add' && line.type !== 'Delete') return 'context';
  const side = line.type === 'Delete' ? 'before' : 'after';
  const number = side === 'before' ? line.oldLineNumber : line.newLineNumber;
  if (!Number.isSafeInteger(number)) return 'unassigned';
  const key = `${file}\0${side}`;
  if (selected === 'all') return 'all';
  if (selected === 'misc') return allLines.get(key)?.has(number) ? 'other-component' : 'misc';
  return (selected.locations || []).some(loc => loc.file === file && loc.side === side && number >= loc.startLine && number <= loc.endLine) ? 'selected' : 'other-component';
}
