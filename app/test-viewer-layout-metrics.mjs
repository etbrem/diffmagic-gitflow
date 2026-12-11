import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const css = fs.readFileSync(path.join(here, 'viewer.css'), 'utf8');
const local = fs.readFileSync(path.join(here, 'viewer-local.mjs'), 'utf8');
const nav = fs.readFileSync(path.join(here, 'viewer-nav.mjs'), 'utf8');

assert.match(local, /createSiteNav/);
assert.match(nav, /viewer-site-nav/);
assert.match(css, /\.viewer-site-nav/);
assert.match(css, /--viewer-nav-height/);

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.log('PASS test-viewer-layout-metrics.mjs (static; Playwright not installed)');
  process.exit(0);
}

const longLine = 'x'.repeat(120);

function harness({ mobile, leftOpen = false, rightOpen = false }) {
  const ws = ['report-workspace', 'report-workspace-three'];
  if (mobile) ws.push('report-workspace-mobile');
  if (!leftOpen) ws.push('left-collapsed');
  else if (mobile) ws.push('mobile-drawer-left-open');
  if (!rightOpen) ws.push('right-collapsed');
  else if (mobile) ws.push('mobile-drawer-right-open');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="/viewer.css">
</head>
<body class="viewer-in-report">
  <div id="app" class="viewer-in-report">
    <div class="viewer-shell viewer-in-report viewer-shell-wide">
      <header class="viewer-site-nav" data-testid="site-nav">
        <div class="viewer-site-nav-inner">
          <div class="viewer-nav-trail">
            <a class="viewer-nav-brand" href="#">Diffmagic</a>
            <span class="viewer-nav-sep">/</span>
            <button type="button" class="viewer-nav-crumb">Local runs</button>
            <span class="viewer-nav-sep">/</span>
            <span class="viewer-nav-repo">org/demo</span>
          </div>
          <div class="viewer-nav-actions"><button type="button">Panels</button></div>
        </div>
      </header>
      <section class="report report-app${mobile ? ' report-app-mobile' : ''}">
        <div class="report-workspace-wrap">
          <section class="${ws.join(' ')}">
            <span class="report-panel-left-strip report-panel-strip-empty"></span>
            <aside data-testid="panel-left" class="component-sidebar report-panel-left">
              <p>Left panel content for height test</p>
            </aside>
            <div class="diff-center panel-column" data-testid="diff-center">
              <div class="diff-toolbar-sticky" data-testid="diff-toolbar"><button type="button">Unified</button></div>
              <div class="diff-scrollport" data-testid="diff-scrollport">
                <div class="diff-panel"><p>${longLine}</p></div>
              </div>
            </div>
            <aside data-testid="panel-right" class="node-detail-panel report-panel-right">
              <p>Right details panel content</p>
            </aside>
            <span class="report-panel-right-strip report-panel-strip-empty"></span>
          </section>
        </div>
        <details class="raw-details"><summary>Underlying details</summary></details>
      </section>
    </div>
  </div>
</body>
</html>`;
}

const scenarios = [
  { mobile: false, leftOpen: false, rightOpen: false, label: 'desktop-closed' },
  { mobile: false, leftOpen: true, rightOpen: false, label: 'desktop-left-open' },
  { mobile: true, leftOpen: false, rightOpen: false, label: 'mobile-closed' },
  { mobile: true, leftOpen: true, rightOpen: false, label: 'mobile-left-open' }
];

const server = createServer((req, res) => {
  if (req.url === '/viewer.css') {
    res.writeHead(200, { 'Content-Type': 'text/css' });
    res.end(css);
    return;
  }
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const scenario = scenarios.find(s => s.label === url.searchParams.get('s')) || scenarios[0];
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(harness(scenario));
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}/`;

const browser = await chromium.launch({ headless: true });
const allMetrics = {};

for (const scenario of scenarios) {
  const viewport = scenario.mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const page = await browser.newPage({ viewport });
  await page.goto(`${base}?s=${scenario.label}`, { waitUntil: 'load' });
  const metrics = await page.evaluate(vpH => {
    const rect = sel => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        top: Math.round(b.top),
        bottom: Math.round(b.bottom),
        left: Math.round(b.left),
        right: Math.round(b.right),
        width: Math.round(b.width),
        height: Math.round(b.height),
        display: style.display
      };
    };
    const nav = rect('[data-testid="site-nav"]');
    const diff = rect('[data-testid="diff-center"]');
    const scroll = rect('[data-testid="diff-scrollport"]');
    const left = rect('[data-testid="panel-left"]');
    const right = rect('[data-testid="panel-right"]');
    const toolbar = rect('[data-testid="diff-toolbar"]');
    const mobileWs = !!document.querySelector('.report-workspace-mobile');
    let stackedHiddenLeftGap = 0;
    if (mobileWs && left && diff && left.display === 'none') {
      stackedHiddenLeftGap = 0;
    } else if (mobileWs && left && diff && left.display !== 'none' && diff.top > left.bottom + 1) {
      stackedHiddenLeftGap = Math.round(diff.top - left.bottom);
    }
    return {
      viewportHeight: vpH,
      nav,
      toolbar,
      diff,
      scroll,
      left,
      right,
      gapNavToDiff: diff && nav ? diff.top - nav.bottom : null,
      gapToolbarToScroll: scroll && toolbar ? scroll.top - toolbar.bottom : null,
      diffHeightRatio: diff ? diff.height / vpH : 0,
      stackedHiddenLeftGap
    };
  }, viewport.height);
  allMetrics[scenario.label] = metrics;

  assert.ok(metrics.nav, `${scenario.label}: site nav present`);
  assert.ok(metrics.nav.top <= 2, `${scenario.label}: nav at top (${metrics.nav.top})`);
  assert.ok(metrics.nav.height >= 44 && metrics.nav.height <= 72, `${scenario.label}: nav height ${metrics.nav.height}`);
  assert.ok(metrics.gapNavToDiff != null && metrics.gapNavToDiff < 8, `${scenario.label}: diff under nav gap ${metrics.gapNavToDiff}px`);
  assert.ok(metrics.diffHeightRatio >= 0.7, `${scenario.label}: diff height ratio ${metrics.diffHeightRatio.toFixed(2)}`);
  if (!scenario.leftOpen) {
    assert.equal(metrics.stackedHiddenLeftGap, 0, `${scenario.label}: closed left must not stack above diff`);
  }

  if (scenario.leftOpen && metrics.left && metrics.left.display !== 'none') {
    assert.ok(metrics.left.height >= viewport.height * 0.55, `${scenario.label}: open left height`);
    if (!scenario.mobile) assert.ok(metrics.left.width >= 180, `${scenario.label}: desktop left width`);
    if (scenario.mobile) assert.ok(metrics.left.width >= 300, `${scenario.label}: mobile drawer width`);
  }
}

await browser.close();
server.close();

console.log('LAYOUT_METRICS', JSON.stringify(allMetrics, null, 2));
console.log('PASS test-viewer-layout-metrics.mjs');