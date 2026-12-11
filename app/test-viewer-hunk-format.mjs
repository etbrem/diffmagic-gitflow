import assert from 'node:assert/strict';
import {
  filterRenderableLines,
  formatHunkRange,
  pairSideBySideLines
} from './viewer-diff-render.mjs';

const hunk = {
  header: { oldStartLine: 1481, oldLineCount: 9, newStartLine: 1481, newLineCount: 20 },
  lines: [
    {
      type: 'Hunk',
      text: '@@ -1481,9 +1481,20 @@',
      oldLineNumber: null,
      newLineNumber: null
    },
    { type: 'Context', text: ' line', oldLineNumber: 1481, newLineNumber: 1481 }
  ]
};

const content = filterRenderableLines(hunk.lines);
assert.equal(content.length, 1, 'Hunk metadata line is not rendered as code');
assert.equal(formatHunkRange(hunk, content), '@@ -1481,9 +1481,20 @@', 'range uses precompute header');

const paired = pairSideBySideLines(content);
assert.equal(paired.length, 1);
assert.equal(paired[0].left.type, 'Context');
assert.equal(paired[0].right.type, 'Context');

console.log('PASS test-viewer-hunk-format.mjs');