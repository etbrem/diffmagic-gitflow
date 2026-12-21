import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  getDiffFiles,
  parsePosition,
  projectComponents,
  verifyArtifact,
  verifyArtifactOffline
} from './viewer-core.mjs';
import { buildOwnershipIndex, classifyDiffLine } from './viewer-semantics.mjs';

const dir = process.env.DIFFMAGIC_ARTIFACT_DIR;
if (!dir) {
  console.log('SKIP: set DIFFMAGIC_ARTIFACT_DIR to an extracted real workflow artifact.');
  process.exit(0);
}

const entries = new Map();
function walk(folder, prefix = '') {
  for (const item of fs.readdirSync(folder, { withFileTypes: true })) {
    const full = path.join(folder, item.name);
    const rel = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.isDirectory()) walk(full, rel);
    else entries.set(rel, new Uint8Array(fs.readFileSync(full)));
  }
}
walk(dir);

assert.deepEqual(parsePosition('12:19-26'), { startLine: 12, startColumn: 19, endLine: 12, endColumn: 26 });
assert.deepEqual(parsePosition('12:4-14:5'), { startLine: 12, startColumn: 4, endLine: 14, endColumn: 5 });
assert.equal(parsePosition('../12:4-14:5'), null);

if (process.env.DIFFMAGIC_ARTIFACT_ZIP) {
  const zipBytes = new Uint8Array(fs.readFileSync(process.env.DIFFMAGIC_ARTIFACT_ZIP));
  const repo = process.env.DIFFMAGIC_SOURCE_REPOSITORY;
  const verified = await verifyArtifactOffline({ zipBytes, entries, repositoryFullName: repo });
  assert.equal(verified.manifest.schema_version, 2);
  const checksums = verified.manifest.file_checksums_sha256;
  for (const name of [
    'input-diff.patch', 'provenance.txt', 'outputs/lhs.json', 'outputs/rhs.json',
    'outputs/result.txt', 'outputs/log.txt', 'outputs/diff_components.json',
    'outputs/diff_nodes.json', 'outputs/precomputed_diffs.json'
  ]) {
    assert.ok(checksums[name], `missing checksum for ${name}`);
  }
  assert.ok(getDiffFiles(verified.precomputedDiffs).length >= 1, 'expected at least one diff file');
  const brokenEntries = new Map(entries);
  brokenEntries.set('outputs/diff_components.json', new TextEncoder().encode('{}'));
  await assert.rejects(
    () => verifyArtifactOffline({ zipBytes, entries: brokenEntries, repositoryFullName: repo }),
  /SHA-256 checksum mismatch/
  );
  console.log('PASS: offline artifact verified (manifest schema 2, checksums, precomputed diffs).');
  process.exit(0);
}

const zipBytes = new Uint8Array(fs.readFileSync('/mnt/data/tmptest-report.zip'));
const artifact = {
  id: 16239748567,
  name: 'push-2-a1-1782716651030307',
  size_in_bytes: zipBytes.byteLength,
  digest: 'sha256:2fee9c0af0d178f3dad893d506cc2660463a219818450f56e6126b15fb665d38',
  expired: false,
  workflow_run: { id: 48210573726, repository_id: 1489256996, head_sha: '529bb25b10bc9ad2c5090512ceb777b35631f8fc' }
};
const repository = { id: 1489256996, full_name: 'etbrem/tmptest' };
const run = { id: 48210573726, head_sha: '529bb25b10bc9ad2c5090512ceb777b35631f8fc' };

const verified = await verifyArtifact({ zipBytes, entries, artifact, repository, run });
assert.equal(verified.manifest.schema_version, 2);
assert.equal(verified.manifest.input_references.before_sha, 'e9398875ce3f492e61ecbf79c02f479fe3fe932c');
assert.equal(verified.manifest.input_references.after_sha, run.head_sha);
assert.equal(Object.keys(verified.manifest.file_checksums_sha256).length, 9);

const files = getDiffFiles(verified.precomputedDiffs);
assert.equal(files.length, 1);
assert.equal(files[0].path, 'src/main/java/demo/Hello.java');
const components = projectComponents(verified.components, verified.nodeGroups, files);
assert.equal(components.length, 1);
assert.equal(components[0].kind, 'add');
assert.equal(components[0].name, 'Method isReady added in Hello');
assert.ok(components[0].locations.some(loc => loc.side === 'after' && loc.startLine === 12 && loc.endLine === 14));
assert.ok(components[0].nodes.some(node => node.type.startsWith('MethodDeclaration')));

const ownership = buildOwnershipIndex(components.flatMap(component => component.locations));
const hunkLines = files[0].diff.hunks.flatMap(hunk => hunk.lines);
const methodLine = hunkLines.find(line => line.type === 'Add' && line.newLineNumber === 12);
const versionLine = hunkLines.find(line => line.type === 'Add' && line.newLineNumber === 9);
assert.equal(classifyDiffLine(methodLine, components[0], ownership, files[0].path), 'selected');
assert.equal(classifyDiffLine(versionLine, 'misc', ownership, files[0].path), 'misc');

const brokenEntries = new Map(entries);
brokenEntries.set('outputs/diff_components.json', new TextEncoder().encode('{}'));
await assert.rejects(() => verifyArtifact({ zipBytes, entries: brokenEntries, artifact, repository, run }), /SHA-256 checksum mismatch/);
await assert.rejects(() => verifyArtifact({ zipBytes, entries, artifact, repository: { ...repository, full_name: 'someone/else' }, run }), /repository mismatch/);
await assert.rejects(() => verifyArtifact({ zipBytes, entries, artifact, repository, run: { ...run, head_sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' } }), /workflow run identity|head SHA mismatch/);

console.log('PASS: real tmptest artifact verified; 9 payload checksums, ZIP digest, manifest identity, semantic component mapping, node spans and miscellaneous-line classification.');
