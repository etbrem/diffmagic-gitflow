import assert from 'node:assert/strict';
import { pairSideBySideLines, sideLineNumber } from './viewer-diff-render.mjs';

const hunk = [
  { type: 'Context', text: ' ctx', oldLineNumber: 1481, newLineNumber: 1481 },
  { type: 'Context', text: ' a', oldLineNumber: 1482, newLineNumber: 1482 },
  { type: 'Context', text: ' b', oldLineNumber: 1483, newLineNumber: 1483 },
  { type: 'Context', text: ' c', oldLineNumber: 1484, newLineNumber: 1484 },
  { type: 'Delete', text: '-del', oldLineNumber: 1485, newLineNumber: null },
  { type: 'Add', text: '+add', oldLineNumber: null, newLineNumber: 1486 },
  { type: 'Context', text: ' tail', oldLineNumber: 1486, newLineNumber: 1496 }
];

const paired = pairSideBySideLines(hunk);
const last = paired[paired.length - 1];
assert.equal(sideLineNumber(last.left, 'left'), 1486, 'left context after delete uses old line number');
assert.equal(sideLineNumber(last.right, 'right'), 1496, 'right context uses new line number');
assert.equal(sideLineNumber(paired[4].left, 'left'), 1485);
assert.equal(sideLineNumber(paired[4].right, 'right'), 1486);

console.log('PASS test-viewer-diff-line-numbers.mjs');