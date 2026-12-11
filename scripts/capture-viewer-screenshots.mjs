#!/usr/bin/env node
/**
 * Capture Diffmagic local viewer screenshots at 1280 and 1920.
 * Requires: playwright + chromium (`npx playwright install chromium`), running serve on baseUrl.
 *
 * Usage:
 *   node scripts/capture-viewer-screenshots.mjs --base http://127.0.0.1:18080 --run <id> --out /opt/cursor/artifacts
 */
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const out = { base: 'http://127.0.0.1:18080', run: '', outDir: '/opt/cursor/artifacts' };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--base') out.base = argv[++i];
    else if (argv[i] === '--run') out.run = argv[++i];
    else if (argv[i] === '--out') out.outDir = argv[++i];
  }
  return out;
}

const { chromium } = await import('playwright');
const opts = parseArgs(process.argv);
fs.mkdirSync(opts.outDir, { recursive: true });

const shots = [
  { name: 'home', path: '/viewer.html', setup: null },
  {
    name: 'report-split-panels',
    path: `/viewer.html?run=${encodeURIComponent(opts.run)}&view=split&panels=left,right`,
    setup: null
  },
  {
    name: 'report-focus',
    path: `/viewer.html?run=${encodeURIComponent(opts.run)}&view=split&panels=none`,
    setup: async page => {
      await page.evaluate(() => {
        const max = [...document.querySelectorAll('button')].find(b => b.title?.includes('Focus on diff'));
        max?.click();
      });
      await page.waitForTimeout(400);
    }
  },
  {
    name: 'report-component',
    path: `/viewer.html?run=${encodeURIComponent(opts.run)}&panels=left,right`,
    setup: async page => {
      await page.locator('.component-choice').nth(1).click();
      await page.waitForTimeout(400);
    }
  },
  {
    name: 'report-unified',
    path: `/viewer.html?run=${encodeURIComponent(opts.run)}&view=unified&panels=left,right`,
    setup: null
  },
  {
    name: 'report-scroll-horizontal',
    path: `/viewer.html?run=${encodeURIComponent(opts.run)}&view=split&panels=none`,
    setup: async page => {
      await page.evaluate(() => {
        const cell = document.querySelector('.diff-side-old');
        if (cell) cell.scrollLeft = cell.scrollWidth;
      });
      await page.waitForTimeout(200);
    }
  },
  {
    name: 'report-scroll-bottom',
    path: `/viewer.html?run=${encodeURIComponent(opts.run)}&panels=none`,
    setup: async page => {
      await page.evaluate(() => {
        const pane = document.querySelector('.diff-scrollport');
        if (pane) pane.scrollTop = pane.scrollHeight;
      });
      await page.waitForTimeout(200);
    }
  },
  {
    name: 'report-details-excerpt',
    path: `/viewer.html?run=${encodeURIComponent(opts.run)}&panels=left,right`,
    setup: async page => {
      await page.locator('.component-choice').nth(1).click();
      await page.waitForTimeout(600);
    }
  }
];

const browser = await chromium.launch({ headless: true });
for (const width of [1280, 1920]) {
  for (const shot of shots) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(`${opts.base}${shot.path}`, { waitUntil: 'networkidle', timeout: 120_000 });
    if (shot.setup) await shot.setup(page);
    const file = path.join(opts.outDir, `viewer-${width}-${shot.name}.png`);
    await page.screenshot({ path: file, fullPage: false });
    await page.close();
    console.log('wrote', file);
  }
}
await browser.close();
console.log('done');