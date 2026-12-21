import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DIAGNOSTIC,
  SIDE_AFTER,
  SIDE_BEFORE,
  buildDiagnosticsIndex,
  buildOwnershipIndex,
  classifyDiffLine,
  collectComponentLines,
  diagnosticsFor,
  lineNumberForSide,
  lineSide,
  normalizeRange,
  normalizeSide,
  ownershipFor,
  parsePosition,
  projectComponentSet,
  projectSemanticLocations,
  rangeContainsLine,
  resolveDiffFile,
  safeRelativePath
} from './viewer-semantics.mjs';

let failures = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}`);
    console.log(error?.stack || error);
  }
}

// ---------------------------------------------------------------- positions

test('parsePosition: single-line and multi-line spans', () => {
  assert.deepEqual(parsePosition('12:19-26'), { startLine: 12, startColumn: 19, endLine: 12, endColumn: 26 });
  assert.deepEqual(parsePosition('12:4-14:5'), { startLine: 12, startColumn: 4, endLine: 14, endColumn: 5 });
  // End line omitted: the last number is the end column of the start line.
  assert.deepEqual(parsePosition('12:4-14'), { startLine: 12, startColumn: 4, endLine: 12, endColumn: 14 });
});

test('parsePosition: malformed, reversed and non-positive input is rejected', () => {
  for (const value of [null, undefined, 12, '', '12:4', '12:4-', 'x:1-2', '12:-1-2', '12:4-12:4', '12:4-12:3', '14:5-12:4', '0:1-2', '-1:1-2', '1'.repeat(81)]) {
    assert.equal(parsePosition(value), null, `expected null for ${String(value)}`);
  }
});

test('safeRelativePath: accepts repository-relative paths and rejects unsafe ones', () => {
  assert.equal(safeRelativePath('src/main/java/demo/Alpha.java'), true);
  assert.equal(safeRelativePath('Alpha.java'), true);
  for (const value of ['', '/abs/Alpha.java', 'a\\b.java', 'a\0b.java', 'a/./b.java', 'a/../b.java', 'a//b.java', 'a/', '../x', null, 7]) {
    assert.equal(safeRelativePath(value), false, `expected false for ${String(value)}`);
  }
});

test('normalizeSide: canonical sides and aliases', () => {
  assert.equal(normalizeSide('before'), SIDE_BEFORE);
  assert.equal(normalizeSide('lhs'), SIDE_BEFORE);
  assert.equal(normalizeSide('old'), SIDE_BEFORE);
  assert.equal(normalizeSide('after'), SIDE_AFTER);
  assert.equal(normalizeSide('rhs'), SIDE_AFTER);
  assert.equal(normalizeSide('new'), SIDE_AFTER);
  assert.equal(normalizeSide('sideways'), null);
});

// ------------------------------------------------------------------ ranges

test('normalizeRange: keeps side, path, columns and multi-line bounds', () => {
  const { range, diagnostics } = normalizeRange({ side: 'after', file: 'src/A.java', position: '12:4-14:5' });
  assert.deepEqual(diagnostics, []);
  assert.deepEqual(range, { side: SIDE_AFTER, file: 'src/A.java', startLine: 12, startColumn: 4, endLine: 14, endColumn: 5 });
});

test('normalizeRange: malformed position yields a diagnostic, not a loss', () => {
  const { range, diagnostics } = normalizeRange({ side: 'after', file: 'src/A.java', position: '0:1-2' });
  assert.equal(range, null);
  assert.deepEqual(diagnostics, [{ reason: DIAGNOSTIC.MALFORMED_POSITION, file: 'src/A.java', position: '0:1-2', side: SIDE_AFTER }]);
});

test('normalizeRange: unsafe path and unknown side are diagnosable', () => {
  const unsafe = normalizeRange({ side: 'before', file: '../A.java', position: '1:1-2' });
  assert.equal(unsafe.range, null);
  assert.ok(unsafe.diagnostics.some(d => d.reason === DIAGNOSTIC.UNSAFE_PATH && d.side === SIDE_BEFORE));
  const unknown = normalizeRange({ side: 'sideways', file: 'src/A.java', position: '1:1-2' });
  assert.equal(unknown.range, null);
  assert.ok(unknown.diagnostics.some(d => d.reason === DIAGNOSTIC.UNKNOWN_SIDE));
});

test('normalizeRange: lhs/rhs aliases normalize to before/after', () => {
  assert.equal(normalizeRange({ side: 'lhs', file: 'src/A.java', position: '1:1-2' }).range.side, SIDE_BEFORE);
  assert.equal(normalizeRange({ side: 'rhs', file: 'src/A.java', position: '1:1-2' }).range.side, SIDE_AFTER);
});

test('normalizeRange: empty input reports every missing part', () => {
  const { range, diagnostics } = normalizeRange();
  assert.equal(range, null);
  assert.deepEqual(diagnostics.map(d => d.reason).sort(), [DIAGNOSTIC.MALFORMED_POSITION, DIAGNOSTIC.UNKNOWN_SIDE, DIAGNOSTIC.UNSAFE_PATH].sort());
});

// ------------------------------------------------------------- file matches

const fileTable = [
  { path: 'src/main/java/demo/Alpha.java' },
  { path: 'src/main/java/demo/Beta.java' },
  { path: 'src/test/java/demo/Alpha.java' },
  { path: 'docs/readme.md' }
];

test('resolveDiffFile: exact path, unique suffix, ambiguity and misses', () => {
  assert.deepEqual(resolveDiffFile('src/main/java/demo/Alpha.java', fileTable), { path: 'src/main/java/demo/Alpha.java', diagnostic: null });
  assert.deepEqual(resolveDiffFile('readme.md', fileTable), { path: 'docs/readme.md', diagnostic: null });
  const ambiguous = resolveDiffFile('Alpha.java', fileTable);
  assert.equal(ambiguous.path, null);
  assert.equal(ambiguous.diagnostic.reason, DIAGNOSTIC.AMBIGUOUS_FILE);
  const missing = resolveDiffFile('Missing.java', fileTable);
  assert.equal(missing.path, null);
  assert.equal(missing.diagnostic.reason, DIAGNOSTIC.UNRESOLVED_FILE);
  const unsafe = resolveDiffFile('../escape.java', fileTable);
  assert.equal(unsafe.path, null);
  assert.equal(unsafe.diagnostic.reason, DIAGNOSTIC.UNSAFE_PATH);
  const empty = resolveDiffFile('', fileTable);
  assert.equal(empty.path, null);
  assert.equal(empty.diagnostic.reason, DIAGNOSTIC.MISSING_FILE);
});

test('resolveDiffFile: rename old->new by exact old path (bare basename stays unresolved)', () => {
  const files = [{ path: 'src/main/java/demo/New.java' }];
  const renames = [{ from: 'src/main/java/demo/Old.java', to: 'src/main/java/demo/New.java' }];
  assert.deepEqual(resolveDiffFile('src/main/java/demo/Old.java', files, { renames }), { path: 'src/main/java/demo/New.java', diagnostic: null });
  // A bare basename never selects a rename.
  const bare = resolveDiffFile('Old.java', files, { renames });
  assert.equal(bare.path, null);
  assert.equal(bare.diagnostic.reason, DIAGNOSTIC.UNRESOLVED_FILE);
});

test('resolveDiffFile: rename resolved by unique path suffix', () => {
  const files = [{ path: 'src/main/java/demo/New.java' }];
  const renames = [{ from: 'src/main/java/demo/Old.java', to: 'src/main/java/demo/New.java' }];
  assert.deepEqual(resolveDiffFile('demo/Old.java', files, { renames }), { path: 'src/main/java/demo/New.java', diagnostic: null });
  // A bare basename never selects a rename, even when the pair is unique.
  assert.equal(resolveDiffFile('Old.java', files, { renames }).diagnostic.reason, DIAGNOSTIC.UNRESOLVED_FILE);
});

test('resolveDiffFile: rename target absent from the file table is unresolved', () => {
  const files = [{ path: 'src/New.java' }];
  const renames = [{ from: 'src/Old.java', to: 'src/Missing.java' }];
  const result = resolveDiffFile('src/Old.java', files, { renames });
  assert.equal(result.path, null);
  assert.equal(result.diagnostic.reason, DIAGNOSTIC.UNRESOLVED_FILE);
});

test('resolveDiffFile: ambiguous rename emits a diagnostic', () => {
  const files = [{ path: 'src/New.java' }, { path: 'src/Other.java' }];
  const renames = [{ from: 'src/Old.java', to: 'src/New.java' }, { from: 'src/Old.java', to: 'src/Other.java' }];
  const result = resolveDiffFile('src/Old.java', files, { renames });
  assert.equal(result.path, null);
  assert.equal(result.diagnostic.reason, DIAGNOSTIC.AMBIGUOUS_FILE);
});

// -------------------------------------------------------------- projection

const demoFiles = [{ path: 'src/main/java/demo/Alpha.java' }, { path: 'src/main/java/demo/Beta.java' }];

test('projectSemanticLocations: Addition and Removal map both endpoints to one side', () => {
  const addition = { kind: 'Addition', from: { file: 'Alpha.java', position: '10:2-8' }, to: { file: 'Alpha.java', position: '12:1-15:4' } };
  const removal = { kind: 'Removal', from: { file: 'Alpha.java', position: '3:1-4' }, to: { file: 'Alpha.java', position: '2:1-3' } };
  const { locations, diagnostics } = projectSemanticLocations([addition, removal], [], demoFiles);
  assert.deepEqual(diagnostics, []);
  assert.equal(locations.length, 4);
  assert.ok(locations.every(location => location.file === 'src/main/java/demo/Alpha.java'));
  assert.equal(locations.filter(location => location.side === SIDE_AFTER).length, 2);
  assert.equal(locations.filter(location => location.side === SIDE_BEFORE).length, 2);
});

test('projectSemanticLocations: Modification change maps from->before and to->after', () => {
  const modification = { kind: 'Modification', from: { file: 'Alpha.java', position: '5:1-6:2' }, to: { file: 'Alpha.java', position: '5:1-7:2' } };
  const { locations, diagnostics } = projectSemanticLocations([modification], [], demoFiles);
  assert.deepEqual(diagnostics, []);
  assert.deepEqual(locations, [
    { side: SIDE_BEFORE, file: 'src/main/java/demo/Alpha.java', startLine: 5, startColumn: 1, endLine: 6, endColumn: 2 },
    { side: SIDE_AFTER, file: 'src/main/java/demo/Alpha.java', startLine: 5, startColumn: 1, endLine: 7, endColumn: 2 }
  ]);
});

test('projectSemanticLocations: Modification node has no endpoint pair and is diagnosed, never guessed', () => {
  const node = { kind: 'Modification', file: 'Alpha.java', position: '5:1-5:9' };
  const { locations, diagnostics } = projectSemanticLocations([], [node], demoFiles);
  assert.deepEqual(locations, []);
  assert.deepEqual(diagnostics, [{ reason: DIAGNOSTIC.AMBIGUOUS_SIDE, file: 'src/main/java/demo/Alpha.java', position: '5:1-5:9', side: null }]);
});

test('projectSemanticLocations: unsafe path, malformed position and unknown kind are diagnosed', () => {
  const badPosition = { kind: 'Addition', from: { file: 'Alpha.java', position: '0:1-2' }, to: { file: 'Alpha.java', position: '1:1-2' } };
  const unsafe = { kind: 'Removal', from: { file: '../secret.java', position: '1:1-2' }, to: { file: 'Alpha.java', position: '1:1-2' } };
  const unknown = { kind: 'Move', from: { file: 'Alpha.java', position: '1:1-2' }, to: null };
  const { locations, diagnostics } = projectSemanticLocations([badPosition, unsafe, unknown], [], demoFiles);
  assert.equal(locations.length, 2);
  const reasons = diagnostics.map(d => d.reason);
  assert.ok(reasons.includes(DIAGNOSTIC.MALFORMED_POSITION));
  assert.ok(reasons.includes(DIAGNOSTIC.UNSAFE_PATH));
  assert.ok(reasons.includes(DIAGNOSTIC.UNKNOWN_CHANGE_KIND));
  const malformed = diagnostics.find(d => d.reason === DIAGNOSTIC.MALFORMED_POSITION);
  assert.deepEqual(malformed, { reason: DIAGNOSTIC.MALFORMED_POSITION, file: 'src/main/java/demo/Alpha.java', position: '0:1-2', side: SIDE_AFTER });
});

test('projectSemanticLocations: exact duplicate locations are deduped', () => {
  const addition = { kind: 'Addition', from: { file: 'Alpha.java', position: '10:2-8' }, to: { file: 'Alpha.java', position: '12:1-15:4' } };
  const once = projectSemanticLocations([addition], [], demoFiles);
  const twice = projectSemanticLocations([addition, { ...addition }], [], demoFiles);
  assert.deepEqual(twice, once);
  assert.equal(twice.locations.length, 2);
});

test('projectSemanticLocations: empty input is deterministic and empty', () => {
  assert.deepEqual(projectSemanticLocations([], [], []), { locations: [], diagnostics: [] });
  assert.deepEqual(projectSemanticLocations(undefined, undefined, undefined), { locations: [], diagnostics: [] });
});

test('projectComponentSet: per-component projections plus aggregate lists', () => {
  const components = [
    { component_id: 1, changes: [{ kind: 'Addition', from: { file: 'Alpha.java', position: '1:1-2' }, to: { file: 'Alpha.java', position: '1:1-2' } }] },
    { component_id: 2, changes: [{ kind: 'Modification', from: { file: 'Beta.java', position: '2:1-3' }, to: { file: 'Beta.java', position: '2:1-4' } }] }
  ];
  const nodeGroups = [
    { component_id: 1, nodes: [{ kind: 'Removal', file: 'Alpha.java', position: '3:1-2' }] },
    { component_id: 2, nodes: [{ kind: 'Modification', file: 'Beta.java', position: '4:1-4:3' }] }
  ];
  const { projections, locations, diagnostics } = projectComponentSet(components, nodeGroups, demoFiles);
  assert.equal(projections.length, 2);
  assert.equal(projections[0].locations.length, 2, 'identical change endpoints are deduped, plus the node');
  assert.equal(projections[1].locations.length, 2, 'Modification change maps both endpoints');
  assert.equal(projections[1].diagnostics.length, 1, 'Modification node is diagnosed, not guessed');
  assert.equal(diagnostics.length, 1);
  assert.equal(locations.length, 4);
  assert.equal(locations.every(location => location.file.startsWith('src/main/')), true);
});

// --------------------------------------------------------------- ownership

test('buildOwnershipIndex: merges overlapping/contiguous ranges per file and side', () => {
  const index = buildOwnershipIndex([
    { side: 'after', file: 'A.java', startLine: 5, endLine: 7 },
    { side: 'after', file: 'A.java', startLine: 8, endLine: 9 },
    { side: 'after', file: 'A.java', startLine: 12, endLine: 12 },
    { side: 'before', file: 'A.java', startLine: 5, endLine: 6 },
    { side: 'after', file: 'B.java', startLine: 1, endLine: 2 }
  ]);
  assert.deepEqual(index.get('A.java\0after'), [[5, 9], [12, 12]]);
  assert.deepEqual(index.get('A.java\0before'), [[5, 6]]);
  assert.deepEqual(index.get('B.java\0after'), [[1, 2]]);
});

test('buildOwnershipIndex: overlaps across locations merge to their union', () => {
  const index = buildOwnershipIndex([
    { side: 'after', file: 'A.java', startLine: 5, endLine: 7 },
    { side: 'after', file: 'A.java', startLine: 6, endLine: 9 }
  ]);
  assert.deepEqual(index.get('A.java\0after'), [[5, 9]]);
});

test('rangeContainsLine: binary search claims only merged intervals', () => {
  const intervals = [[5, 9], [12, 12]];
  for (const line of [5, 6, 9, 12]) assert.equal(rangeContainsLine(intervals, line), true, `line ${line}`);
  for (const line of [4, 10, 11, 13, 0, -1, null]) assert.equal(rangeContainsLine(intervals, line), false, `line ${line}`);
  assert.equal(rangeContainsLine([], 5), false);
});

// ------------------------------------------------------------ classification

test('classifyDiffLine: side-aware rows, selection and misc evidence', () => {
  const componentA = { locations: [{ side: 'after', file: 'A.java', startLine: 5, endLine: 7 }] };
  const componentB = { locations: [{ side: 'after', file: 'A.java', startLine: 9, endLine: 9 }] };
  const ownership = buildOwnershipIndex([...componentA.locations, ...componentB.locations]);
  const add6 = { type: 'Add', oldLineNumber: null, newLineNumber: 6 };
  const delete6 = { type: 'Delete', oldLineNumber: 6, newLineNumber: null };
  const context = { type: 'Context', oldLineNumber: 6, newLineNumber: 6 };
  assert.equal(classifyDiffLine(add6, componentA, ownership, 'A.java'), 'selected');
  assert.equal(classifyDiffLine(add6, componentB, ownership, 'A.java'), 'other-component');
  assert.equal(classifyDiffLine(add6, 'misc', ownership, 'A.java'), 'other-component');
  assert.equal(classifyDiffLine(add6, 'all', ownership, 'A.java'), 'all');
  assert.equal(classifyDiffLine({ type: 'Add', newLineNumber: 20 }, 'misc', ownership, 'A.java'), 'misc');
  assert.equal(classifyDiffLine(delete6, 'misc', ownership, 'A.java'), 'misc');
  assert.equal(classifyDiffLine(context, 'misc', ownership, 'A.java'), 'context');
  assert.equal(classifyDiffLine({ type: 'Add', oldLineNumber: null, newLineNumber: null }, 'misc', ownership, 'A.java'), 'unassigned');
});

test('classifyDiffLine: diagnostics turn an unclaimed row into unassigned, not misc', () => {
  const ownership = buildOwnershipIndex([{ side: 'after', file: 'A.java', startLine: 5, endLine: 7 }]);
  const add20 = { type: 'Add', oldLineNumber: null, newLineNumber: 20 };
  const delete20 = { type: 'Delete', oldLineNumber: 20, newLineNumber: null };
  const afterOnly = buildDiagnosticsIndex([{ reason: DIAGNOSTIC.MALFORMED_POSITION, file: 'A.java', side: SIDE_AFTER, position: '0:1-2' }]);
  assert.equal(classifyDiffLine(add20, 'misc', ownership, 'A.java', afterOnly), 'unassigned');
  assert.equal(classifyDiffLine(delete20, 'misc', ownership, 'A.java', afterOnly), 'misc');
  // A side-unknown diagnostic cannot prove either side unassigned.
  const sideUnknown = buildDiagnosticsIndex([{ reason: DIAGNOSTIC.AMBIGUOUS_SIDE, file: 'A.java', side: null, position: '1:1-2' }]);
  assert.equal(classifyDiffLine(add20, 'misc', ownership, 'A.java', sideUnknown), 'unassigned');
  assert.equal(classifyDiffLine(delete20, 'misc', ownership, 'A.java', sideUnknown), 'unassigned');
  assert.equal(diagnosticsFor(sideUnknown, 'A.java', 'after').length, 1);
  assert.equal(diagnosticsFor(sideUnknown, 'B.java', 'after').length, 0);
});

test('classifyDiffLine: ambiguous file diagnostics mark every candidate unassigned', () => {
  const files = [{ path: 'src/main/java/demo/Alpha.java' }, { path: 'src/test/java/demo/Alpha.java' }];
  const change = { kind: 'Addition', from: { file: 'Alpha.java', position: '1:1-2' }, to: { file: 'Alpha.java', position: '1:1-2' } };
  const { locations, diagnostics } = projectSemanticLocations([change], [], files);
  assert.deepEqual(locations, []);
  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].reason, DIAGNOSTIC.AMBIGUOUS_FILE);
  assert.deepEqual(diagnostics[0].candidates, ['src/main/java/demo/Alpha.java', 'src/test/java/demo/Alpha.java']);
  const index = buildDiagnosticsIndex(diagnostics);
  const ownership = buildOwnershipIndex([]);
  for (const file of files) {
    assert.equal(classifyDiffLine({ type: 'Add', newLineNumber: 1 }, 'misc', ownership, file.path, index), 'unassigned');
    assert.equal(classifyDiffLine({ type: 'Delete', oldLineNumber: 1 }, 'misc', ownership, file.path, index), 'unassigned');
  }
});

test('lineSide/lineNumberForSide: explicit line numbers per side', () => {
  const add = { type: 'Add', oldLineNumber: null, newLineNumber: 12 };
  const del = { type: 'Delete', oldLineNumber: 7, newLineNumber: null };
  assert.equal(lineSide(add), SIDE_AFTER);
  assert.equal(lineSide(del), SIDE_BEFORE);
  assert.equal(lineSide({ type: 'Context' }), null);
  assert.equal(lineNumberForSide(add, 'after'), 12);
  assert.equal(lineNumberForSide(add, 'before'), null);
  assert.equal(lineNumberForSide(add, 'sideways'), null);
});

test('ownershipFor/collectComponentLines: cached index and renderer-compatible line sets', () => {
  const component = {
    locations: [
      { side: 'after', file: 'A.java', startLine: 5, endLine: 7 },
      { side: 'after', file: 'A.java', startLine: 9, endLine: 9 },
      { side: 'rhs', file: 'A.java', startLine: 11, endLine: 11 }
    ]
  };
  assert.equal(ownershipFor(component), ownershipFor(component));
  assert.deepEqual(ownershipFor(component).get('A.java\0after'), [[5, 7], [9, 9], [11, 11]]);
  assert.equal(ownershipFor({}), null);
  const lines = collectComponentLines([component]);
  assert.deepEqual([...lines.get('A.java\0after')].sort((a, b) => a - b), [5, 6, 7, 9, 11]);
});

// ----------------------------------------------------------- real fixture

const fixtureDir = process.env.DIFFMAGIC_SEMANTICS_FIXTURE || '/tmp/dm_orig_f720d36ee196';
const fixtureOutputs = path.join(fixtureDir, 'outputs');
const fixtureAvailable = fs.existsSync(path.join(fixtureOutputs, 'diff_components.json'));
if (!fixtureAvailable) console.log(`SKIP fixture check: ${fixtureOutputs} is not available.`);

if (fixtureAvailable) {
  test('fixture: deterministic projection and classification on a real netty artifact', () => {
  const components = JSON.parse(fs.readFileSync(path.join(fixtureOutputs, 'diff_components.json'), 'utf8')).diff_components;
  const nodeGroups = JSON.parse(fs.readFileSync(path.join(fixtureOutputs, 'diff_nodes.json'), 'utf8')).diff_components;
  const diffs = JSON.parse(fs.readFileSync(path.join(fixtureOutputs, 'precomputed_diffs.json'), 'utf8'));
  const diffKeys = Object.keys(diffs);
  const files = diffKeys.map(key => ({ path: key.slice(key.indexOf('+') + 1) }));
  const groups = new Map(nodeGroups.map(group => [group.component_id, group]));
  // Note: this fixture has only Addition/Removal changes and nodes, so it cannot
  // verify the Modification from/to assumption; it verifies deterministic mapping.
  const projectAll = () => {
    const locations = [];
    const diagnostics = [];
    for (const component of components) {
      const projection = projectSemanticLocations(component.changes || [], groups.get(component.component_id)?.nodes || [], files);
      locations.push(...projection.locations);
      diagnostics.push(...projection.diagnostics);
    }
    return { locations, diagnostics };
  };
  const first = projectAll();
  const second = projectAll();
  assert.deepEqual(second, first, 'projection must be deterministic');
  const componentSet = projectComponentSet(components, nodeGroups, files);
  assert.deepEqual(componentSet.locations, first.locations, 'component-set projection matches per-component projection');
  assert.deepEqual(componentSet.diagnostics, first.diagnostics, 'component-set diagnostics match per-component diagnostics');
  assert.ok(first.locations.length > 0, 'expected mapped locations');
  assert.deepEqual(first.diagnostics, [], 'expected no mapping diagnostics for this artifact');
  const paths = new Set(files.map(file => file.path));
  for (const location of first.locations) {
    assert.ok(paths.has(location.file), `location file ${location.file} must be a diff-table path`);
    assert.ok(location.side === SIDE_BEFORE || location.side === SIDE_AFTER);
    assert.ok(location.startLine >= 1 && location.endLine >= location.startLine);
  }
  const ownership = buildOwnershipIndex(first.locations);
  const diagnosticsIndex = buildDiagnosticsIndex(first.diagnostics);
  let changedRows = 0;
  for (const file of files) {
    const diff = diffs[diffKeys.find(key => key.endsWith('+' + file.path))];
    for (const hunk of diff.hunks || []) {
      for (const line of hunk.lines || []) {
        if (line.type !== 'Add' && line.type !== 'Delete') continue;
        changedRows += 1;
        const classification = classifyDiffLine(line, 'misc', ownership, file.path, diagnosticsIndex);
        assert.ok(classification === 'misc' || classification === 'other-component', `unexpected ${classification} for ${file.path}:${line.oldLineNumber || line.newLineNumber}`);
      }
    }
  }
  assert.ok(changedRows > 0, 'expected changed rows in the fixture');
  console.log(`  fixture: ${components.length} components, ${first.locations.length} locations, ${changedRows} changed rows classified.`);
  });
}

if (failures) {
  console.log(`RESULT: FAIL (${failures} failing checks)`);
  process.exit(1);
}
console.log('PASS test-viewer-semantics.mjs');
