import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PIPELINE_STEP_LABELS,
  formatDuration,
  pipelineLogTabs,
  pipelineRows,
  pipelineTotalMs
} from './viewer-pipeline.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const viewerCss = fs.readFileSync(path.join(here, 'viewer.css'), 'utf8');

// Duration formatting.
assert.equal(formatDuration(0), '0ms');
assert.equal(formatDuration(420), '420ms');
assert.equal(formatDuration(1500), '1.5s');
assert.equal(formatDuration(42_000), '42s');
assert.equal(formatDuration(125_000), '2m 05s');
assert.equal(formatDuration(3_600_000), '1h 00m');
assert.equal(formatDuration(null), '—');
assert.equal(formatDuration(-5), '—');
assert.equal(formatDuration(Number.NaN), '—');

// Step rows: labels, status, bar shares relative to the slowest step.
const rows = pipelineRows({
  total_ms: 12_000,
  steps: [
    { name: 'materialize', duration_ms: 2000, status: 'ok' },
    { name: 'java', duration_ms: 8000, status: 'ok' },
    { name: 'stage', duration_ms: 1000, status: 'failed' },
    { name: 'custom-step', duration_ms: 1000 }
  ]
});
assert.equal(rows.length, 4);
assert.equal(rows[0].label, PIPELINE_STEP_LABELS.materialize);
assert.equal(rows[1].durationLabel, '8.0s');
assert.equal(rows[2].status, 'failed');
assert.equal(rows[3].label, 'custom-step');
assert.equal(rows[1].share, 1);
assert.equal(rows[0].share, 0.25);
assert.ok(rows.every(row => row.share > 0 && row.share <= 1));

const emptyRows = pipelineRows({ steps: [] });
assert.deepEqual(emptyRows, []);
assert.deepEqual(pipelineRows(null), []);

const missingDuration = pipelineRows({ steps: [{ name: 'java' }] });
assert.equal(missingDuration[0].durationMs, null);
assert.equal(missingDuration[0].durationLabel, '—');
assert.equal(missingDuration[0].share, 0);

// Total falls back to the sum of steps when total_ms is absent.
assert.equal(pipelineTotalMs({ total_ms: 9000 }), 9000);
assert.equal(pipelineTotalMs({ steps: [{ duration_ms: 1500 }, { duration_ms: 500 }] }), 2000);
assert.equal(pipelineTotalMs({ steps: [] }), null);
assert.equal(pipelineTotalMs(null), null);

// Log tabs only expose logs that carry text.
const tabs = pipelineLogTabs({
  logs: {
    run: { text: 'hello', bytes: 5 },
    output: { text: '', bytes: 0 },
    bogus: { bytes: 3 }
  }
});
assert.deepEqual(tabs, [
  { key: 'run', label: 'Run log' },
  { key: 'output', label: 'Diffmagic log' }
]);
assert.deepEqual(pipelineLogTabs({}), []);
assert.deepEqual(pipelineLogTabs(null), []);

// Horizontal scrolling for unified diffs: the file body must scroll, since the
// file card clips long lines.
assert.match(
  viewerCss,
  /\.diff-body-wrap\s*{[^}]*overflow-x:\s*auto/,
  'unified diff body scrolls horizontally'
);
assert.match(
  viewerCss,
  /\.pipeline-drawer\s*{[^}]*flex-direction:\s*column/,
  'pipeline drawer styles exist'
);
assert.match(viewerCss, /\.pipeline-log\s*{[^}]*overflow:\s*auto/, 'pipeline log scrolls');

console.log('PASS test-viewer-pipeline.mjs', `${rows.length} steps, ${tabs.length} log tabs`);
