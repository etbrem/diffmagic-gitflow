import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const viewerCss = fs.readFileSync(path.join(here, 'viewer.css'), 'utf8');

class FakeElement {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.className = '';
    this.children = [];
    this.listeners = {};
    this.scrollLeft = 0;
    this.attributes = {};
  }
  append(...children) { this.children.push(...children); }
  addEventListener(type, handler, _opts) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(handler);
  }
  querySelectorAll(selector) {
    const out = [];
    const walk = node => {
      if (selector === '.diff-side-old' && node.className?.includes('diff-side-old')) out.push(node);
      if (selector === '.diff-side-new' && node.className?.includes('diff-side-new')) out.push(node);
      for (const child of node.children || []) walk(child);
    };
    walk(this);
    return out;
  }
}

globalThis.document = {
  createDocumentFragment: () => new FakeElement('fragment'),
  createElement: tag => new FakeElement(tag),
  createTextNode: text => ({ nodeType: 3, textContent: text })
};

const { pairSideBySideLines, attachSplitScrollSync } = await import('./viewer-diff-render.mjs');

const paired = pairSideBySideLines([
  { type: 'Delete', text: 'old', oldLineNumber: 1 },
  { type: 'Add', text: 'new', newLineNumber: 1 },
  { type: 'Context', text: 'ctx', oldLineNumber: 2, newLineNumber: 2 }
]);
assert.equal(paired.length, 2);
assert.equal(paired[0].left.type, 'Delete');
assert.equal(paired[0].right.type, 'Add');

const root = new FakeElement('div');
const left = new FakeElement('div');
left.className = 'diff-side-cell diff-side-old';
const right = new FakeElement('div');
right.className = 'diff-side-cell diff-side-new';
root.append(left, right);
attachSplitScrollSync(root);
assert.equal(left.listeners.scroll?.length, 1);
assert.equal(right.listeners.scroll?.length, 1);

assert.match(viewerCss, /\.diff-side-row[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s*minmax\(0,\s*1fr\)/);
assert.match(viewerCss, /\.diff-side-cell[\s\S]*overflow-x:\s*auto/);
assert.match(viewerCss, /\.diff-scrollport/);
assert.match(viewerCss, /\.diff-number[\s\S]*position:\s*sticky/);

console.log('PASS test-viewer-diff-split.mjs');