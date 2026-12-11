import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { panelsFromUrlParam } from './viewer-report.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const css = fs.readFileSync(path.join(here, 'viewer.css'), 'utf8');
const report = fs.readFileSync(path.join(here, 'viewer-report.mjs'), 'utf8');

assert.deepEqual(panelsFromUrlParam('none'), { left: true, right: true });
assert.deepEqual(panelsFromUrlParam('left'), { left: false, right: true });
assert.deepEqual(panelsFromUrlParam('right'), { left: true, right: false });
assert.deepEqual(panelsFromUrlParam('left,right'), { left: false, right: false });
assert.equal(panelsFromUrlParam(''), null);

assert.match(css, /\.panel-expand-strip/);
assert.match(css, /\.report-panel-left-strip/);
assert.match(css, /\.diff-toolbar-sticky/);
assert.match(css, /\.diff-scrollport/);
assert.match(report, /toggleFocusOnDiff/);
assert.match(report, /panelSnapshot/);
assert.match(report, /makeExpandStrip/);
assert.match(css, /\.report-drawer-backdrop/);
assert.match(report, /closeMobileDrawers/);

console.log('PASS test-viewer-panels.mjs');