import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';

const here = path.dirname(fileURLToPath(import.meta.url));
const viewerCss = fs.readFileSync(path.join(here, 'viewer.css'), 'utf8');

assert.match(viewerCss, /\.diff-scrollport[\s\S]*?overflow:\s*auto/, 'diff scrollport scrolls');
assert.match(viewerCss, /\.source-code[\s\S]*?overflow:\s*auto/, 'source excerpts scroll');
assert.match(viewerCss, /\.diff-body-wrap[\s\S]*?overflow-x:\s*auto/, 'unified file body scrolls horizontally');
assert.match(viewerCss, /\.diff-split-scrollport[\s\S]*?overflow-x:\s*auto/, 'split hunk scrollport scrolls horizontally');
assert.match(
  viewerCss,
  /\.diff-body-wrap \.diff-hunk-block\.diff-split-hunk[\s\S]*?min-width:\s*0/,
  'split hunk does not widen the file card'
);

const longLine = 'x'.repeat(240);
const harness = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="/viewer.css">
  <style>
    body { margin: 0; height: 100vh; display: flex; flex-wrap: wrap; }
    .diff-center.panel-column { flex: 1; height: 100vh; }
  </style>
</head>
<body>
  <div class="diff-center panel-column">
    <div class="diff-scrollport" id="unified-scroll">
      <div class="diff-body">
        <div class="diff-line diff-context">
          <span class="diff-number">1</span>
          <span class="diff-number">1</span>
          <code class="diff-text"><span class="diff-text-inner">${longLine}</span></code>
        </div>
        ${Array.from({ length: 80 }, (_, i) => `<div class="diff-line diff-context">
          <span class="diff-number">${i + 2}</span>
          <span class="diff-number">${i + 2}</span>
          <code class="diff-text"><span class="diff-text-inner">line ${i + 2}</span></code>
        </div>`).join('')}
      </div>
    </div>
  </div>
  <div class="diff-body diff-side-by-side">
    <div class="diff-split-scrollport" id="split-scroll" style="width:100%;max-width:640px;height:320px">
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
  <pre class="source-code" id="source-scroll" style="width:320px;height:200px"><div class="source-line"><span class="source-line-number">1</span><code>${longLine}</code></div>
${Array.from({ length: 60 }, (_, i) => `<div class="source-line"><span class="source-line-number">${i + 2}</span><code>row ${i + 2}</code></div>`).join('')}
</pre>
  <div class="diff-file" id="real-file" style="width:100%;max-width:640px">
    <div class="diff-body-wrap" id="real-unified-wrap">
      <div class="diff-hunk-block">
        <div class="diff-body">
          <div class="diff-line diff-context">
            <span class="diff-number">1</span>
            <span class="diff-number">1</span>
            <code class="diff-text"><span class="diff-text-inner">${longLine}</span></code>
          </div>
        </div>
      </div>
    </div>
    <div class="diff-body-wrap" id="real-split-wrap">
      <div class="diff-hunk-block diff-split-hunk">
        <div class="diff-body diff-side-by-side">
          <div class="diff-split-scrollport" id="real-split">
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
  </div>
</body>
</html>`;

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.log('SKIP test-viewer-scroll.mjs Playwright probes (playwright package not installed)');
  console.log('PASS test-viewer-scroll.mjs (static scroll CSS checks only)');
  process.exit(0);
}

const server = createServer((req, res) => {
  if (req.url === '/viewer.css') {
    res.writeHead(200, { 'Content-Type': 'text/css' });
    res.end(viewerCss);
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(harness);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const url = `http://127.0.0.1:${port}/`;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
await page.goto(url, { waitUntil: 'load' });

async function assertScrollAxes(selector) {
  const metrics = await page.$eval(selector, el => ({
    sw: el.scrollWidth,
    cw: el.clientWidth,
    sh: el.scrollHeight,
    ch: el.clientHeight
  }));
  assert.ok(metrics.sw > metrics.cw, `${selector} can scroll horizontally`);
  assert.ok(metrics.sh > metrics.ch, `${selector} can scroll vertically`);
  await page.evaluate(sel => {
    const el = document.querySelector(sel);
    el.scrollLeft = el.scrollWidth;
    el.scrollTop = el.scrollHeight;
  }, selector);
  const after = await page.$eval(selector, el => ({
    left: el.scrollLeft,
    top: el.scrollTop
  }));
  assert.ok(after.left > 0, `${selector} scrollLeft moves`);
  assert.ok(after.top > 0, `${selector} scrollTop moves`);
}

await assertScrollAxes('#unified-scroll');
const splitMetrics = await page.$eval('#split-scroll', el => ({
  sw: el.scrollWidth,
  cw: el.clientWidth
}));
assert.ok(splitMetrics.sw > splitMetrics.cw, 'split hunk scrollport can scroll horizontally');

// Real structure: file card -> body wrap -> split hunk. The split scrollport
// must stay inside the card instead of widening it.
const realSplit = await page.$eval('#real-split', el => ({ sw: el.scrollWidth, cw: el.clientWidth }));
assert.ok(realSplit.sw > realSplit.cw, 'bounded split scrollport can scroll horizontally');
assert.ok(realSplit.cw <= 640, 'split scrollport stays inside the file card');
const realUnified = await page.$eval('#real-unified-wrap', el => ({ sw: el.scrollWidth, cw: el.clientWidth }));
assert.ok(realUnified.sw > realUnified.cw, 'unified file body can scroll horizontally');
assert.equal(
  await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  true,
  'page does not overflow horizontally at desktop width'
);

await page.setViewportSize({ width: 430, height: 800 });
assert.equal(
  await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  true,
  'page does not overflow horizontally at 430px'
);
const narrowSplit = await page.$eval('#real-split', el => ({ sw: el.scrollWidth, cw: el.clientWidth }));
assert.ok(narrowSplit.sw > narrowSplit.cw, 'split scrollport still scrolls at 430px');
assert.ok(narrowSplit.cw <= 430, 'split scrollport fits the 430px viewport');

await assertScrollAxes('#source-scroll');

await browser.close();
server.close();
console.log('PASS test-viewer-scroll.mjs');