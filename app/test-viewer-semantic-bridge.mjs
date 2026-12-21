import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { sha256Hex } from './sha256.mjs';
import { buildReportFromLocalZip } from './viewer-artifact.mjs';
import { getDiffFiles, projectComponents, verifyArtifactOffline } from './viewer-core.mjs';
import {
  DIAGNOSTIC,
  buildDiagnosticsIndex,
  buildOwnershipIndex,
  classifyDiffLine,
  diagnosticsFor,
  ownershipFor,
  projectSemanticLocations,
  rangeContainsLine
} from './viewer-semantics.mjs';

const encode = text => new TextEncoder().encode(text);

async function buildArtifact({ name, components, nodeGroups, diffs }) {
  const files = {
    'input-diff.patch': encode('diff --git a/src/main/java/demo/Alpha.java b/src/main/java/demo/Alpha.java\n'),
    'outputs/log.txt': encode('x\n'),
    'outputs/diff_components.json': encode(JSON.stringify({ diff_components: components })),
    'outputs/diff_nodes.json': encode(JSON.stringify({ diff_components: nodeGroups })),
    'outputs/precomputed_diffs.json': encode(JSON.stringify(diffs))
  };
  const sums = {};
  for (const [file, bytes] of Object.entries(files)) sums[file] = await sha256Hex(bytes);
  const manifest = {
    schema_version: 2,
    artifact_name: name,
    input_references: {
      source_repository: 'acme/demo',
      before_sha: 'a'.repeat(40),
      after_sha: 'b'.repeat(40),
      statistics: { changed_paths: Object.keys(diffs).length }
    },
    identity: {
      algorithm: 'sha256',
      full_hash: sums['input-diff.patch'],
      short_hash: sums['input-diff.patch'].slice(0, 16)
    },
    file_checksums_sha256: sums
  };
  const entries = new Map(Object.entries(files));
  entries.set('manifest.json', encode(JSON.stringify(manifest)));
  return { entries, zipBytes: new Uint8Array([1, 2, 3]) };
}

function groupNodes(nodeGroups, componentId) {
  const group = nodeGroups.find(item => item.component_id === componentId);
  return Array.isArray(group?.nodes) ? group.nodes : [];
}

async function assertBridgeInvariants(entries, zipBytes, label) {
  const manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(entries.get('manifest.json')));
  const repositoryFullName = manifest.input_references.source_repository;
  const report = await buildReportFromLocalZip({ zipBytes, entries, repositoryFullName });
  // The verified artifact is re-parsed from its bytes, so `raw` is never the
  // in-place-mutated report projection.
  const raw = await verifyArtifactOffline({ zipBytes, entries, repositoryFullName });
  const files = getDiffFiles(raw.precomputedDiffs);
  const legacy = projectComponents(raw.components, raw.nodeGroups, files);

  assert.equal('allComponentLines' in report, false, `${label}: report must not expose the pre-semantic line index`);
  assert.equal(report.components.length, legacy.length, `${label}: component count`);
  assert.ok(report.semantic && report.semantic.ownership instanceof Map, `${label}: ownership index`);
  assert.ok(report.semantic.diagnosticsIndex instanceof Map, `${label}: diagnostics index`);

  const expectedLocations = [];
  const expectedDiagnostics = [];
  for (let index = 0; index < report.components.length; index += 1) {
    const component = report.components[index];
    const rawComponent = raw.components[index];
    const rawNodes = groupNodes(raw.nodeGroups, rawComponent.component_id);
    const projection = projectSemanticLocations(
      Array.isArray(rawComponent.changes) ? rawComponent.changes.slice(0, 2000) : [],
      rawNodes.slice(0, 5000),
      files
    );
    expectedLocations.push(...projection.locations);
    expectedDiagnostics.push(...projection.diagnostics);

    assert.deepEqual(component.locations, projection.locations, `${label}: component ${index} semantic locations are the exact projection`);
    assert.deepEqual(component.diagnostics, projection.diagnostics, `${label}: component ${index} diagnostics are the exact projection`);
    assert.deepEqual(component.legacyLocations, legacy[index].locations, `${label}: component ${index} legacyLocations keep the raw projection`);
    assert.notEqual(component.locations, component.legacyLocations, `${label}: component ${index} locations and legacyLocations are distinct arrays`);

    const expectedTargets = legacy[index].nodes.map((node, nodeIndex) => ({
      ...node,
      ...projectSemanticLocations([], [rawNodes[nodeIndex]], files)
    }));
    assert.deepEqual(component.nodeTargets, expectedTargets, `${label}: component ${index} nodeTargets align with raw nodes`);
    assert.equal(component.nodeTargets.length, component.nodes.length, `${label}: component ${index} one target per projected node`);
  }

  assert.deepEqual(report.semantic.locations, expectedLocations, `${label}: aggregate locations match per-component projections`);
  assert.deepEqual(report.semantic.diagnostics, expectedDiagnostics, `${label}: aggregate diagnostics match per-component projections`);

  // Ownership index agrees with the semantic locations (including ranges that
  // the legacy projection never produced).
  const expectedOwnership = buildOwnershipIndex(report.semantic.locations);
  assert.deepEqual([...report.semantic.ownership], [...expectedOwnership], `${label}: ownership index matches semantic locations`);
  for (const component of report.components) {
    const own = ownershipFor(component);
    for (const location of component.locations) {
      const key = `${location.file}\0${location.side}`;
      assert.ok(rangeContainsLine(report.semantic.ownership.get(key), location.startLine), `${label}: ownership claims ${location.file}:${location.startLine}`);
      assert.ok(rangeContainsLine(report.semantic.ownership.get(key), location.endLine), `${label}: ownership claims ${location.file}:${location.endLine}`);
      assert.ok(rangeContainsLine(own.get(key), location.startLine), `${label}: ownershipFor(component) agrees with the aggregate index`);
    }
  }

  // Diagnostics index agrees with the semantic diagnostics.
  const expectedDiagnosticsIndex = buildDiagnosticsIndex(report.semantic.diagnostics);
  assert.deepEqual([...report.semantic.diagnosticsIndex.keys()].sort(), [...expectedDiagnosticsIndex.keys()].sort(), `${label}: diagnostics index keys`);
  for (const [key, list] of expectedDiagnosticsIndex) {
    assert.deepEqual(report.semantic.diagnosticsIndex.get(key), list, `${label}: diagnostics index entry ${JSON.stringify(key)}`);
  }
  return { report, raw, files, legacy };
}

// ------------------------------------------------- fixture: bridge invariants

const ALPHA = 'src/main/java/demo/Alpha.java';
const BETA = 'src/test/java/demo/BetaTest.java';

const bridgeDiffs = {
  [`Modified+${ALPHA}`]: {
    hunks: [{
      lines: [
        { type: 'Context', text: ' class Alpha {', oldLineNumber: 1, newLineNumber: 1 },
        { type: 'Delete', text: '-  int a = 1;', oldLineNumber: 2, newLineNumber: null },
        { type: 'Add', text: '+  int a = 2;', oldLineNumber: null, newLineNumber: 2 },
        { type: 'Add', text: '+  int b = 3;', oldLineNumber: null, newLineNumber: 3 }
      ]
    }]
  },
  [`Added+${BETA}`]: {
    hunks: [{
      lines: [
        { type: 'Add', text: '+  void beta() {}', oldLineNumber: null, newLineNumber: 5 },
        { type: 'Add', text: '+  void gamma() {}', oldLineNumber: null, newLineNumber: 6 }
      ]
    }]
  }
};

const bridgeArtifact = await buildArtifact({
  name: 'semantic-bridge-fixture',
  components: [
    {
      component_id: 1,
      component_kind: 'modify',
      component_name: 'Alpha field modified',
      changes: [
        { kind: 'Modification', from: { file: ALPHA, position: '2:3-12' }, to: { file: ALPHA, position: '2:3-12' } }
      ]
    },
    {
      component_id: 2,
      component_kind: 'add',
      component_name: 'Beta test methods added',
      changes: [
        { kind: 'Addition', to: { file: BETA, position: '5:3-20' } },
        { kind: 'Removal', from: { file: 'src/missing/Gamma.java', position: '1:1-2' } }
      ]
    }
  ],
  nodeGroups: [
    {
      component_id: 1,
      nodes: [{ kind: 'Modification', type: 'FieldDeclaration', file: ALPHA, position: '2:3-12' }]
    },
    {
      component_id: 2,
      nodes: [{ kind: 'Addition', type: 'MethodDeclaration', file: BETA, position: '4:3-8:5' }]
    }
  ],
  diffs: bridgeDiffs
});

{
  const { report, legacy } = await assertBridgeInvariants(bridgeArtifact.entries, bridgeArtifact.zipBytes, 'bridge-fixture');
  const alpha = report.components[0];
  const beta = report.components[1];

  // The modification component proves the bridge replaced the pre-semantic
  // projection: legacyLocations is empty while locations spans both sides.
  assert.deepEqual(alpha.legacyLocations, [], 'modification legacy projection is empty');
  assert.deepEqual(alpha.locations.map(location => location.side).sort(), ['after', 'before'], 'modification locations cover before and after');
  assert.ok(alpha.locations.some(location => location.side === 'before' && location.startLine === 2));
  assert.ok(alpha.locations.some(location => location.side === 'after' && location.startLine === 2));
  assert.ok(alpha.diagnostics.some(diagnostic => diagnostic.reason === DIAGNOSTIC.AMBIGUOUS_SIDE), 'Modification node yields ambiguous-side');
  assert.ok(beta.diagnostics.some(diagnostic => diagnostic.reason === DIAGNOSTIC.UNRESOLVED_FILE), 'missing file yields unresolved-file');
  // The legacy projection for the unresolved file keeps a null-file entry; the
  // semantic projection excludes it and records a diagnostic instead.
  assert.ok(legacy[1].locations.some(location => location.file === null), 'legacy projection retains unresolved reference');
  assert.ok(beta.locations.every(location => typeof location.file === 'string' && location.file.length), 'semantic locations are resolved paths');

  // Ownership/classification use the semantic index: the modification's before
  // line is claimed even though the legacy projection never contained it.
  const alphaOwnershipFromLegacy = buildOwnershipIndex(legacy[0].locations);
  assert.equal(alphaOwnershipFromLegacy.has(`${ALPHA}\0before`), false, 'legacy index lacks the modification before-side range');
  const deleteLine = { type: 'Delete', oldLineNumber: 2 };
  assert.equal(classifyDiffLine(deleteLine, alpha, report.semantic.ownership, ALPHA, report.semantic.diagnosticsIndex), 'selected');
  assert.equal(classifyDiffLine({ type: 'Add', newLineNumber: 2 }, alpha, report.semantic.ownership, ALPHA, report.semantic.diagnosticsIndex), 'selected');
  // Alpha has a side-unknown diagnostic, so an unclaimed Alpha row is unassigned, not misc.
  assert.equal(classifyDiffLine({ type: 'Add', newLineNumber: 99 }, 'misc', report.semantic.ownership, ALPHA, report.semantic.diagnosticsIndex), 'unassigned');
  // Diagnostics index agrees with the semantic diagnostics per file/side.
  assert.ok(diagnosticsFor(report.semantic.diagnosticsIndex, ALPHA, 'before').some(d => d.reason === DIAGNOSTIC.AMBIGUOUS_SIDE));
  assert.ok(diagnosticsFor(report.semantic.diagnosticsIndex, ALPHA, 'after').some(d => d.reason === DIAGNOSTIC.AMBIGUOUS_SIDE));
  assert.ok(diagnosticsFor(report.semantic.diagnosticsIndex, 'src/missing/Gamma.java', 'before').some(d => d.reason === DIAGNOSTIC.UNRESOLVED_FILE));
  assert.equal(diagnosticsFor(report.semantic.diagnosticsIndex, 'src/missing/Gamma.java', 'after').length, 0);
  assert.equal(diagnosticsFor(report.semantic.diagnosticsIndex, BETA, 'after').length, 0);
  // Beta lines 4-8 are claimed by the node span; line 9 is unclaimed and
  // diagnostic-free -> misc.
  assert.equal(classifyDiffLine({ type: 'Add', newLineNumber: 5 }, 'misc', report.semantic.ownership, BETA, report.semantic.diagnosticsIndex), 'other-component');
  assert.equal(classifyDiffLine({ type: 'Add', newLineNumber: 8 }, 'misc', report.semantic.ownership, BETA, report.semantic.diagnosticsIndex), 'other-component');
  assert.equal(classifyDiffLine({ type: 'Add', newLineNumber: 9 }, 'misc', report.semantic.ownership, BETA, report.semantic.diagnosticsIndex), 'misc');
  console.log('PASS semantic-bridge-locations-legacy-and-nodeTargets');
  console.log('PASS semantic-bridge-ownership-and-diagnostics-index');
}

// ------------------------------------------------------------- fixture: caps

const capDiffs = {
  'Added+src/A.java': {
    hunks: [{ lines: [{ type: 'Add', text: '+x', oldLineNumber: null, newLineNumber: 1 }] }]
  }
};
const capArtifact = await buildArtifact({
  name: 'semantic-bridge-caps',
  components: [
    {
      component_id: 1,
      component_kind: 'add',
      component_name: 'changes-cap',
      changes: Array.from({ length: 2001 }, (_, index) => ({
        kind: 'Addition',
        to: { file: 'src/A.java', position: `${index + 1}:1-2` }
      }))
    },
    { component_id: 2, component_kind: 'add', component_name: 'nodes-cap', changes: [] }
  ],
  nodeGroups: [
    { component_id: 1, nodes: [] },
    {
      component_id: 2,
      nodes: Array.from({ length: 5001 }, (_, index) => ({
        kind: 'Addition',
        type: 'MethodDeclaration',
        file: 'src/A.java',
        position: `${index + 1}:1-2`
      }))
    }
  ],
  diffs: capDiffs
});

{
  const { report } = await assertBridgeInvariants(capArtifact.entries, capArtifact.zipBytes, 'caps-fixture');
  const changesCap = report.components[0];
  const nodesCap = report.components[1];
  assert.equal(changesCap.locations.length, 2000, 'component changes are capped at 2000');
  assert.equal(changesCap.locations.at(-1).startLine, 2000, 'only the first 2000 changes map');
  assert.equal(changesCap.legacyLocations.length, 2000, 'legacy projection uses the same change cap');
  assert.equal(nodesCap.nodes.length, 5000, 'component nodes are capped at 5000');
  assert.equal(nodesCap.nodeTargets.length, 5000, 'nodeTargets are capped at 5000');
  assert.equal(nodesCap.locations.length, 5000, 'only the first 5000 nodes map');
  assert.equal(nodesCap.locations.at(-1).startLine, 5000, 'the 5001st node is outside the cap');
  assert.equal(report.semantic.locations.length, 7000, 'aggregate locations cover both capped components');
  console.log('PASS semantic-bridge-caps-changes-nodes');
}

// The artifact verifier already rejects more than 20000 components; a full
// 20000-component artifact still loads and keeps every index aligned.
{
  const manyComponents = Array.from({ length: 20000 }, (_, index) => ({
    component_id: index + 1,
    component_kind: 'add',
    component_name: `Component ${index + 1}`,
    changes: []
  }));
  const many = await buildArtifact({ name: 'semantic-bridge-components-cap', components: manyComponents, nodeGroups: [], diffs: {} });
  const report = await buildReportFromLocalZip({ zipBytes: many.zipBytes, entries: many.entries, repositoryFullName: 'acme/demo' });
  assert.equal(report.components.length, 20000, 'all 20000 components are preserved');
  assert.equal(report.semantic.locations.length, 0);
  assert.equal(report.semantic.ownership.size, 0);
  assert.equal(report.semantic.diagnosticsIndex.size, 0);
  assert.ok(report.components.every(component => component.locations.length === 0 && component.legacyLocations.length === 0 && component.nodeTargets.length === 0));

  const overflow = await buildArtifact({
    name: 'semantic-bridge-components-overflow',
    components: [...manyComponents, { component_id: 20001, component_kind: 'add', component_name: 'Overflow', changes: [] }],
    nodeGroups: [],
    diffs: {}
  });
  await assert.rejects(
    () => buildReportFromLocalZip({ zipBytes: overflow.zipBytes, entries: overflow.entries, repositoryFullName: 'acme/demo' }),
    /Invalid semantic component output/,
    'more than 20000 components are rejected by artifact validation'
  );
  console.log('PASS semantic-bridge-caps-components');
}

// ------------------------------------- optional: extracted real netty fixture

const fixtureDir = process.env.DIFFMAGIC_SEMANTICS_FIXTURE || '/tmp/dm_orig_f720d36ee196';
const fixtureOutputs = path.join(fixtureDir, 'outputs');
const fixtureAvailable = fs.existsSync(path.join(fixtureOutputs, 'diff_components.json')) && fs.existsSync(path.join(fixtureDir, 'manifest.json'));
if (!fixtureAvailable) {
  console.log(`SKIP real fixture check: ${fixtureDir} is not available.`);
} else {
  const entries = new Map();
  const walk = (folder, prefix = '') => {
    for (const item of fs.readdirSync(folder, { withFileTypes: true })) {
      const full = path.join(folder, item.name);
      const rel = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.isDirectory()) walk(full, rel);
      else entries.set(rel, new Uint8Array(fs.readFileSync(full)));
    }
  };
  walk(fixtureDir);
  const { report } = await assertBridgeInvariants(entries, new Uint8Array([1, 2, 3]), 'real-netty-fixture');
  assert.ok(report.components.length > 0 && report.semantic.locations.length > 0, 'real fixture maps semantic locations');
  console.log(`PASS semantic-bridge-real-artifact (${report.components.length} components, ${report.semantic.locations.length} semantic locations, ${report.semantic.diagnostics.length} diagnostics)`);
}

console.log('PASS test-viewer-semantic-bridge.mjs');
