import assert from 'node:assert/strict';

class FakeText {
  constructor(value) { this.nodeType = 3; this.textContent = value; }
}
class FakeElement {
  constructor(tag) {
    this.nodeType = 1;
    this.tagName = tag.toUpperCase();
    this.className = '';
    this.children = [];
    this.classList = { _tokens: new Set(), add: function (...t) { t.forEach(x => this._tokens.add(x)); }, remove: function (...t) { t.forEach(x => this._tokens.delete(x)); }, toggle: function (t, on) { on === false ? this.remove(t) : this.add(t); } };
    this.listeners = {};
  }
  append(...children) {
    for (const child of children) {
      this.children.push(typeof child === 'string' ? new FakeText(child) : child);
    }
  }
  replaceChildren() { this.children = []; }
  addEventListener(type, handler) { this.listeners[type] = handler; }
}

globalThis.document = {
  createElement: tag => new FakeElement(tag),
  createTextNode: value => new FakeText(value)
};

const { createReportRenderer } = await import('./viewer-report.mjs');

const reportEl = new FakeElement('section');
const repository = { full_name: 'acme/demo', owner: { login: 'acme' }, name: 'demo' };
const reportData = {
  manifest: {
    input_references: {
      source_repository: 'acme/demo',
      before_sha: 'a'.repeat(40),
      after_sha: 'b'.repeat(40),
      statistics: { changed_paths: 0 }
    },
    artifact_name: 'demo-artifact'
  },
  metadata: { name: 'demo-artifact' },
  components: [],
  files: [],
  allComponentLines: new Map(),
  provenance: '',
  patch: ''
};

const client = {
  async apiJson() {
    await new Promise(resolve => setTimeout(resolve, 5));
    return { content: Buffer.from('line').toString('base64'), encoding: 'base64' };
  }
};

const renderer = createReportRenderer({
  reportEl,
  getContext: () => ({
    current: {
      repository,
      run: null,
      report: reportData
    }
  }),
  sourceCache: new Map(),
  client
});

function collectText(node) {
  if (!node) return '';
  if (node.nodeType === 3) return node.textContent ?? '';
  return (node.children || []).map(collectText).join('');
}

renderer.renderReport();
assert.ok(reportEl.children.length > 0, 'report renders shell sections');
const rendered = collectText(reportEl);
assert.match(rendered, /no semantic components/i, 'zero-component report shows guidance');
assert.match(rendered, /No changed paths/i, 'zero-file report shows explicit empty diff state');

console.log('PASS test-viewer-report-render.mjs');