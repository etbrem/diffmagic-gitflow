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
  querySelector(selector) {
    if (selector === '.diff-split-scrollport') {
      let match = null;
      const walk = node => {
        if (node.className?.includes('diff-split-scrollport')) match = node;
        for (const child of node.children || []) walk(child);
      };
      walk(this);
      return match;
    }
    return null;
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

const scrollport = new FakeElement('div');
scrollport.className = 'diff-split-scrollport';
const panes = new FakeElement('div');
panes.className = 'diff-split-panes';
const left = new FakeElement('div');
left.className = 'diff-side-pane diff-side-old';
const right = new FakeElement('div');
right.className = 'diff-side-pane diff-side-new';
panes.append(left, right);
scrollport.append(panes);
const root = new FakeElement('div');
root.append(scrollport);
assert.equal(attachSplitScrollSync(root), scrollport);

assert.match(viewerCss, /\.diff-split-panes[\s\S]*display:\s*flex/);
assert.match(viewerCss, /\.diff-split-scrollport[\s\S]*overflow-x:\s*auto/);
assert.match(viewerCss, /\.diff-scrollport/);
assert.match(viewerCss, /\.diff-number[\s\S]*position:\s*sticky/);

console.log('PASS test-viewer-diff-split.mjs');