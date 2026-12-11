import assert from 'node:assert/strict';
import { __testDisableSubtle, sha256Hex, sha256Pure, subtleDigestAvailable } from './sha256.mjs';
import { verifyArtifactOffline } from './viewer-core.mjs';

const EMPTY = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
// Matches hashlib / Web Crypto on standard toolchains (see sha256Pure vs subtle test below).
const ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

function bytesToHex(bytes) {
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

assert.equal(bytesToHex(sha256Pure(new Uint8Array(0))), EMPTY);
assert.equal(bytesToHex(sha256Pure(new TextEncoder().encode('abc'))), ABC);

{
  __testDisableSubtle(true);
  try {
    assert.equal(subtleDigestAvailable(), false);
    assert.equal(await sha256Hex(new TextEncoder().encode('abc')), ABC);
  } finally {
    __testDisableSubtle(false);
  }
  console.log('PASS sha256-fallback-without-subtle');
}

if (subtleDigestAvailable()) {
  const input = new TextEncoder().encode('abc');
  const subtleHex = bytesToHex(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', input)));
  assert.equal(subtleHex, ABC);
  assert.equal(await sha256Hex(input), ABC);
  console.log('PASS sha256-subtle-matches-pure');
}

async function minimalArtifactEntries() {
  const log = new TextEncoder().encode('x\n');
  const components = new TextEncoder().encode(JSON.stringify({ diff_components: [] }));
  const nodes = new TextEncoder().encode(JSON.stringify({ diff_components: [] }));
  const diffs = new TextEncoder().encode('{}');
  const patch = new TextEncoder().encode('diff --git a/x b/x\n');

  const files = {
    'input-diff.patch': patch,
    'outputs/log.txt': log,
    'outputs/diff_components.json': components,
    'outputs/diff_nodes.json': nodes,
    'outputs/precomputed_diffs.json': diffs
  };

  const sums = {};
  for (const [name, bytes] of Object.entries(files)) {
    sums[name] = await sha256Hex(bytes);
  }

  const manifest = {
    schema_version: 2,
    artifact_name: 'sha256-fallback-test',
    input_references: {
      source_repository: 'acme/demo',
      before_sha: 'a'.repeat(40),
      after_sha: 'b'.repeat(40),
      statistics: { changed_paths: 0 }
    },
    identity: {
      algorithm: 'sha256',
      full_hash: sums['input-diff.patch'],
      short_hash: sums['input-diff.patch'].slice(0, 16)
    },
    file_checksums_sha256: sums
  };

  const entries = new Map(Object.entries(files));
  entries.set('manifest.json', new TextEncoder().encode(JSON.stringify(manifest)));
  const zipBytes = new Uint8Array([1, 2, 3]);
  return { entries, zipBytes };
}

{
  const { entries, zipBytes } = await minimalArtifactEntries();
  __testDisableSubtle(true);
  try {
    const verified = await verifyArtifactOffline({
      zipBytes,
      entries,
      repositoryFullName: 'acme/demo'
    });
    assert.equal(verified.manifest.artifact_name, 'sha256-fallback-test');
  } finally {
    __testDisableSubtle(false);
  }
  console.log('PASS verify-artifact-offline-without-subtle');
}

console.log('PASS test-viewer-sha256.mjs');