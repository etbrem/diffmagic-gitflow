import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const css = fs.readFileSync(path.join(here, 'viewer.css'), 'utf8');
const report = fs.readFileSync(path.join(here, 'viewer-report.mjs'), 'utf8');
const diff = fs.readFileSync(path.join(here, 'viewer-diff-render.mjs'), 'utf8');

assert.match(report, /pendingJumpScroll/);
assert.match(report, /scrollToPendingJumpTarget/);
assert.doesNotMatch(report, /target\?\.scrollIntoView\?\(\{ block: 'center' \}\);\s*\n\s*\};\s*\n\s*if \(typeof requestAnimationFrame/);
assert.match(diff, /diff-split-scrollport/);
assert.match(diff, /diff-side-pane/);
assert.doesNotMatch(css, /\.diff-side-cell[\s\S]*overflow-x:\s*auto/);
assert.match(css, /\.diff-split-scrollport[\s\S]*overflow-x:\s*auto/);
assert.match(css, /#app\.viewer-in-report[\s\S]*100dvh/);

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.log('PASS test-viewer-ui-regression.mjs (static; Playwright not installed)');
  process.exit(0);
}

const longLine = 'x'.repeat(280);
const harness = (mobile = false) => `<!doctype html>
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
          <a class="viewer-nav-brand" href="#">Diffmagic</a>
        </div>
      </header>
      <section class="report report-app${mobile ? ' report-app-mobile' : ''}">
      <div class="report-workspace-wrap">
        <section class="report-workspace report-workspace-three${mobile ? ' report-workspace-mobile' : ''} left-collapsed right-collapsed">
          <div class="diff-center panel-column">
            <div class="diff-toolbar-sticky"><button type="button">Unified</button></div>
            <div class="diff-scrollport">
              <div class="diff-panel">
                <section class="diff-file">
                  <div class="diff-body-wrap">
                    <div class="diff-split-hunk">
                      <div class="diff-body diff-side-by-side">
                        <div class="diff-split-scrollport" id="split">
                          <div class="diff-split-panes">
                            <div class="diff-side-pane diff-side-old">
                              <div class="diff-line diff-context">
                                <span class="diff-number">1</span>
                                <code class="diff-text"><span class="diff-text-inner">${longLine}</span></code>
                              </div>
                            </div>
                            <div class="diff-side-pane diff-side-new">
                              <div class="diff-line diff-context">
                                <span class="diff-number">1</span>
                                <code class="diff-text"><span class="diff-text-inner">${longLine}</span></code>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </section>
      </div>
    </section>
    </div>
  </div>
</body>
</html>`;

const server = createServer((req, res) => {
  if (req.url === '/viewer.css') {
    res.writeHead(200, { 'Content-Type': 'text/css' });
    res.end(css);
    return;
  }
  const mobile = req.url?.includes('mobile=1');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(harness(mobile));
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}/`;

const browser = await chromium.launch({ headless: true });

for (const { width, height, mobile } of [
  { width: 390, height: 844, mobile: true },
  { width: 1440, height: 900, mobile: false }
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${base}${mobile ? '?mobile=1' : ''}`, { waitUntil: 'load' });
  const metrics = await page.evaluate(() => {
    const nav = document.querySelector('[data-testid="site-nav"]');
    const diffCenter = document.querySelector('.diff-center');
    const toolbar = document.querySelector('.diff-toolbar-sticky');
    const scroll = document.querySelector('.diff-scrollport');
    const navBottom = nav?.getBoundingClientRect().bottom ?? 0;
    const diffTop = diffCenter?.getBoundingClientRect().top ?? 0;
    const scrollTop = scroll?.getBoundingClientRect().top ?? 0;
    const doc = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    const lines = [...document.querySelectorAll('.diff-side-pane .diff-line')];
    const lineOverflows = lines.map(line => line.scrollWidth > line.clientWidth + 1);
    const split = document.querySelector('#split');
    return {
      gapNavToDiff: diffTop - navBottom,
      gapToolbarToScroll: scrollTop - (toolbar?.getBoundingClientRect().bottom ?? 0),
      docOverflow: doc,
      perLineOverflow: lineOverflows.some(Boolean),
      splitCanScroll: split ? split.scrollWidth > split.clientWidth : false
    };
  });
  assert.ok(metrics.gapNavToDiff < 8, `site nav → diff column gap (${metrics.gapNavToDiff}px)`);
  assert.ok(metrics.gapToolbarToScroll < 8, `toolbar → scrollport gap (${metrics.gapToolbarToScroll}px)`);
  assert.ok(metrics.docOverflow <= 1, 'no page horizontal overflow');
  assert.equal(metrics.perLineOverflow, false, 'split lines do not scroll individually');
  assert.equal(metrics.splitCanScroll, true, 'split hunk scrollport scrolls horizontally');
}

await browser.close();
server.close();
console.log('PASS test-viewer-ui-regression.mjs');