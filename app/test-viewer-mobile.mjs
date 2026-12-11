import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import {
  MOBILE_LAYOUT_MAX_PX,
  applyMobileDrawerExclusivity,
  effectiveDiffViewMode,
  isNarrowViewport,
  narrowViewportDefaultPanels
} from './viewer-layout.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const css = fs.readFileSync(path.join(here, 'viewer.css'), 'utf8');
const report = fs.readFileSync(path.join(here, 'viewer-report.mjs'), 'utf8');
const local = fs.readFileSync(path.join(here, 'viewer-local.mjs'), 'utf8');

assert.equal(MOBILE_LAYOUT_MAX_PX, 768);
assert.equal(isNarrowViewport(390), true);
assert.equal(isNarrowViewport(768), false);
assert.equal(isNarrowViewport(1440), false);

assert.deepEqual(narrowViewportDefaultPanels(), { left: true, right: true });

assert.equal(
  effectiveDiffViewMode({
    viewMode: 'split',
    width: 1440,
    leftCollapsed: false,
    rightCollapsed: false
  }),
  'split'
);

assert.equal(
  effectiveDiffViewMode({
    viewMode: 'split',
    width: 1000,
    leftCollapsed: false,
    rightCollapsed: false
  }),
  'unified'
);

assert.equal(
  effectiveDiffViewMode({
    viewMode: 'split',
    width: 390,
    leftCollapsed: true,
    rightCollapsed: true
  }),
  'split'
);

assert.deepEqual(
  applyMobileDrawerExclusivity({ left: false, right: false }, 'left', true),
  { left: false, right: true }
);

assert.match(css, /@media \(max-width: 768px\)/);
assert.match(css, /\.report-workspace-mobile/);
assert.match(css, /\.mobile-drawer-left-open/);
assert.match(css, /\.report-drawer-backdrop/);
assert.match(css, /100dvh/);
assert.match(css, /runs-table td::before/);

assert.match(report, /report-workspace-mobile/);
assert.match(report, /closeMobileDrawers/);
assert.match(report, /isNarrowViewport/);

assert.match(local, /dataset\.label/);

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.log('PASS test-viewer-mobile.mjs (static checks; Playwright not installed)');
  process.exit(0);
}

const harnessBody = mobile =>
  `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/viewer.css">
<style>body{margin:0}</style>
</head><body class="viewer-in-report">
<section class="report-app${mobile ? ' report-app-mobile' : ''}">
<header class="report-app-bar"><h1 class="report-repo">org/long-repository-name-for-wrap-testing</h1></header>
<div class="report-workspace-wrap">
<section class="report-workspace report-workspace-three${mobile ? ' report-workspace-mobile left-collapsed right-collapsed' : ''}">
<aside class="report-panel-left component-sidebar"></aside>
<div class="diff-center panel-column">
<div class="diff-scrollport"><p>diff</p></div>
</div>
<aside class="report-panel-right node-detail-panel"></aside>
</section></div>
</section>
</body></html>`;

const server = createServer((req, res) => {
  if (req.url === '/viewer.css') {
    res.writeHead(200, { 'Content-Type': 'text/css' });
    res.end(css);
    return;
  }
  const mobile = req.url?.includes('mobile=1');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(harnessBody(mobile));
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}/`;

const browser = await chromium.launch({ headless: true });

for (const viewport of [
  { width: 390, height: 844, name: 'mobile', path: '/?mobile=1' },
  { width: 1440, height: 900, name: 'desktop', path: '/' }
]) {
  const page = await browser.newPage({ viewport });
  await page.goto(`${base}${viewport.path === '/?mobile=1' ? '?mobile=1' : ''}`, { waitUntil: 'load' });
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      doc: doc.scrollWidth - doc.clientWidth,
      body: document.body.scrollWidth - document.body.clientWidth
    };
  });
  assert.ok(overflow.doc <= 1, `${viewport.name} document has no horizontal overflow`);
  assert.ok(overflow.body <= 1, `${viewport.name} body has no horizontal overflow`);
}

await browser.close();
server.close();
console.log('PASS test-viewer-mobile.mjs');