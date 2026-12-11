import assert from 'node:assert/strict';
import { summarizeResultText } from './viewer-core.mjs';

const sample = 'line\nNovel node 1\ncontext\nUnchanged foo\nNovel node 2\n';
const summary = summarizeResultText(sample);
assert.equal(summary.novelCount, 2);
assert.equal(summary.unchangedCount, 1);
assert.ok(summary.preview.includes('Novel'));
console.log('PASS test-viewer-result-summary.mjs');